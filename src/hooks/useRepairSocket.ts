import { collection, doc, limit, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { useCallback, useEffect, useRef, useState } from 'react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  BranchLink,
  CreateRepairPayload,
  PublicShopInfo,
  RepairTicket,
  ServiceTypeItem,
  UpdateRepairPayload,
} from '../types/repair';
import {
  apiClearRepairs,
  apiCreateRepair,
  apiDeleteRepair,
  apiGetShopInfo,
  apiSyncAndFetchRepairs,
  apiUpdateRepair,
  migrateLegacyLocalRepairs,
} from '../utils/apiClient';

interface UseRepairSocketOptions {
  branchCode: string;
  onRepairCreated?: (repair: RepairTicket) => void;
  onRepairUpdated?: (repair: RepairTicket) => void;
  onBranchUpdated?: (branch: BranchLink) => void;
  onBranchDeleted?: (id: string) => void;
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;

export function useRepairSocket(options: UseRepairSocketOptions) {
  const { branchCode } = options;
  const [repairs, setRepairs] = useState<RepairTicket[]>([]);
  const [shopInfo, setShopInfo] = useState<PublicShopInfo>({
    branchCode,
    branchName: branchCode === 'main' ? 'สาขาหลัก' : 'กำลังตรวจสอบสาขา...',
    technicianName: 'สมชาย',
    technicianPhone: '080-000-0000',
    technicianAvatar: '',
    isExpired: false,
    isNotFound: false,
    expiresAt: null,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [isServerMode, setIsServerMode] = useState<boolean | null>(true);
  const knownRepairIdsRef = useRef<Set<string>>(new Set());
  const initialLoadedRef = useRef(false);

  const onCreatedRef = useRef(options.onRepairCreated);
  const onUpdatedRef = useRef(options.onRepairUpdated);
  const onBranchUpdatedRef = useRef(options.onBranchUpdated);
  const onBranchDeletedRef = useRef(options.onBranchDeleted);

  onCreatedRef.current = options.onRepairCreated;
  onUpdatedRef.current = options.onRepairUpdated;
  onBranchUpdatedRef.current = options.onBranchUpdated;
  onBranchDeletedRef.current = options.onBranchDeleted;

  const upsertRepair = useCallback((incoming: RepairTicket) => {
    setRepairs((prev) => {
      const idx = prev.findIndex((item) => item.id === incoming.id);
      if (idx === -1) {
        return [incoming, ...prev];
      }
      const next = [...prev];
      next[idx] = incoming;
      return next;
    });
  }, []);

  const fetchShopInfo = useCallback(async () => {
    const info = await apiGetShopInfo(branchCode);
    setShopInfo(info);
  }, [branchCode]);

  const fetchRepairs = useCallback(async (): Promise<{ total: number; recovered: number }> => {
    try {
      const { repairs: list, recoveredCount } = await apiSyncAndFetchRepairs();
      if (initialLoadedRef.current) {
        for (const item of list) {
          if (!knownRepairIdsRef.current.has(item.id)) {
            knownRepairIdsRef.current.add(item.id);
            onCreatedRef.current?.(item);
          }
        }
      } else {
        knownRepairIdsRef.current = new Set(list.map((r) => r.id));
        initialLoadedRef.current = true;
      }
      setRepairs(list);
      setIsConnected(true);
      setIsServerMode(true);
      return { total: list.length, recovered: recoveredCount };
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchShopInfo();
    void migrateLegacyLocalRepairs();

    const repairsQuery = query(
      collection(db, 'repairs'),
      orderBy('createdAt', 'desc'),
      limit(150),
    );

    const unsubscribeRepairs = onSnapshot(
      repairsQuery,
      (snapshot) => {
        const list = snapshot.docs.map((d) => d.data() as RepairTicket);

        if (initialLoadedRef.current) {
          for (const change of snapshot.docChanges()) {
            const ticket = change.doc.data() as RepairTicket;
            if (change.type === 'added' && !knownRepairIdsRef.current.has(ticket.id)) {
              knownRepairIdsRef.current.add(ticket.id);
              onCreatedRef.current?.(ticket);
            } else if (change.type === 'modified') {
              onUpdatedRef.current?.(ticket);
            } else if (change.type === 'removed') {
              knownRepairIdsRef.current.delete(ticket.id);
            }
          }
        } else {
          knownRepairIdsRef.current = new Set(list.map((r) => r.id));
          initialLoadedRef.current = true;
        }

        setRepairs(list);
        setIsLoading(false);
        setIsConnected(true);
        setIsServerMode(true);
      },
      (error) => {
        setIsConnected(false);
        setIsLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'repairs');
      },
    );

    const cleanCode = branchCode.trim() || 'main';
    let unsubscribeSettings: (() => void) | undefined;
    let unsubscribeBranch: (() => void) | undefined;

    if (VALID_ID_REGEX.test(cleanCode)) {
      unsubscribeSettings = onSnapshot(
        doc(db, 'shop_settings', cleanCode),
        (snap) => {
          if (snap.exists()) {
            const data = snap.data() as {
              branchName?: string;
              technicianName?: string;
              technicianPhone?: string;
              technicianAvatar?: string;
              serviceTypes?: ServiceTypeItem[];
            };
            setShopInfo((prev) => ({
              ...prev,
              branchName: data.branchName || prev.branchName,
              technicianName: data.technicianName || prev.technicianName,
              technicianPhone: data.technicianPhone ?? prev.technicianPhone,
              technicianAvatar:
                typeof data.technicianAvatar === 'string'
                  ? data.technicianAvatar
                  : prev.technicianAvatar,
              serviceTypes:
                Array.isArray(data.serviceTypes) && data.serviceTypes.length > 0
                  ? data.serviceTypes
                  : prev.serviceTypes,
            }));
          }
        },
        (error) => {
          handleFirestoreError(error, OperationType.GET, `shop_settings/${cleanCode}`);
        },
      );

      if (cleanCode !== 'main') {
        unsubscribeBranch = onSnapshot(
          query(collection(db, 'branches'), where('code', '==', cleanCode), limit(1)),
          (snap) => {
            if (snap.empty) {
              setShopInfo((prev) => ({
                ...prev,
                branchName: 'ไม่พบสาขา',
                isExpired: true,
                isNotFound: true,
              }));
              onBranchDeletedRef.current?.(cleanCode);
            } else {
              const branch = snap.docs[0].data() as BranchLink;
              const exp = Date.parse(branch.expiresAt);
              const expired = !branch.isActive || Number.isNaN(exp) || Date.now() > exp;
              setShopInfo((prev) => ({
                ...prev,
                branchCode: branch.code,
                branchName: branch.branchName,
                technicianName: branch.technicianName || prev.technicianName,
                technicianPhone: branch.technicianPhone ?? prev.technicianPhone,
                isExpired: expired,
                isNotFound: false,
                expiresAt: branch.expiresAt,
              }));
              onBranchUpdatedRef.current?.(branch);
            }
          },
          (error) => {
            handleFirestoreError(error, OperationType.LIST, 'branches');
          },
        );
      }
    }

    return () => {
      unsubscribeRepairs();
      unsubscribeSettings?.();
      unsubscribeBranch?.();
    };
  }, [branchCode, fetchShopInfo]);

  const createRepair = useCallback(
    async (payload: CreateRepairPayload): Promise<RepairTicket> => {
      const created = await apiCreateRepair(payload, branchCode);
      knownRepairIdsRef.current.add(created.id);
      upsertRepair(created);
      return created;
    },
    [branchCode, upsertRepair],
  );

  const updateRepair = useCallback(
    async (
      id: string,
      payload: UpdateRepairPayload,
      authHeaders: Record<string, string> = {},
    ): Promise<RepairTicket> => {
      const updated = await apiUpdateRepair(id, payload, authHeaders);
      upsertRepair(updated);
      return updated;
    },
    [upsertRepair],
  );

  const deleteRepair = useCallback(
    async (id: string, authHeaders: Record<string, string> = {}): Promise<void> => {
      await apiDeleteRepair(id, authHeaders);
      knownRepairIdsRef.current.delete(id);
      setRepairs((prev) => prev.filter((r) => r.id !== id));
    },
    [],
  );

  const clearRepairs = useCallback(async (ids: string[]): Promise<number> => {
    const count = await apiClearRepairs(ids);
    const idSet = new Set(ids);
    for (const id of ids) {
      knownRepairIdsRef.current.delete(id);
    }
    setRepairs((prev) => prev.filter((r) => !idSet.has(r.id)));
    return count;
  }, []);

  return {
    repairs,
    shopInfo,
    setShopInfo,
    isLoading,
    isConnected,
    isServerMode,
    createRepair,
    updateRepair,
    deleteRepair,
    clearRepairs,
    refresh: fetchRepairs,
    refreshShopInfo: fetchShopInfo,
  };
}
