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

function normalizeCode(raw: string): string {
  const clean = raw.trim() || 'main';
  return clean.toLowerCase() === 'main' ? 'main' : clean;
}

export function useRepairSocket(options: UseRepairSocketOptions) {
  const { branchCode } = options;
  const initialNormalized = normalizeCode(branchCode);

  const [repairs, setRepairs] = useState<RepairTicket[]>([]);
  const [shopInfo, setShopInfo] = useState<PublicShopInfo>({
    branchCode: initialNormalized,
    branchName: initialNormalized === 'main' ? 'สาขาหลัก' : 'กำลังตรวจสอบสาขา...',
    technicianName: 'สมชาย',
    technicianPhone: '080-000-0000',
    technicianAvatar: '',
    heroTitle: '',
    heroCoverImage: '',
    voiceRepairButtonPrompt: '',
    voiceSelectItemPrompt: '',
    isExpired: false,
    isNotFound: false,
    expiresAt: null,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [isServerMode, setIsServerMode] = useState<boolean | null>(true);

  const knownRepairIdsRef = useRef<Set<string>>(new Set());
  const initialLoadedRef = useRef(false);
  const globalRepairsMapRef = useRef<Map<string, RepairTicket>>(new Map());
  const branchRepairsMapRef = useRef<Map<string, RepairTicket>>(new Map());

  const onCreatedRef = useRef(options.onRepairCreated);
  const onUpdatedRef = useRef(options.onRepairUpdated);
  const onBranchUpdatedRef = useRef(options.onBranchUpdated);
  const onBranchDeletedRef = useRef(options.onBranchDeleted);

  onCreatedRef.current = options.onRepairCreated;
  onUpdatedRef.current = options.onRepairUpdated;
  onBranchUpdatedRef.current = options.onBranchUpdated;
  onBranchDeletedRef.current = options.onBranchDeleted;

  const effectiveBranchCode =
    !shopInfo.isNotFound && shopInfo.branchCode
      ? normalizeCode(shopInfo.branchCode)
      : initialNormalized;

  const emitMergedRepairs = useCallback(() => {
    const combined = new Map<string, RepairTicket>(globalRepairsMapRef.current);
    for (const [id, item] of branchRepairsMapRef.current) {
      combined.set(id, item);
    }
    const sorted = Array.from(combined.values()).sort((a, b) =>
      String(b.createdAt || '').localeCompare(String(a.createdAt || '')),
    );
    setRepairs(sorted);
  }, []);

  const upsertRepair = useCallback(
    (incoming: RepairTicket) => {
      globalRepairsMapRef.current.set(incoming.id, incoming);
      if (effectiveBranchCode !== 'main' && incoming.branchCode === effectiveBranchCode) {
        branchRepairsMapRef.current.set(incoming.id, incoming);
      }
      emitMergedRepairs();
    },
    [effectiveBranchCode, emitMergedRepairs],
  );

  const fetchShopInfo = useCallback(async () => {
    const info = await apiGetShopInfo(branchCode);
    setShopInfo(info);
  }, [branchCode]);

  const fetchRepairs = useCallback(async (): Promise<{ total: number; recovered: number }> => {
    try {
      const { repairs: list, recoveredCount } = await apiSyncAndFetchRepairs(effectiveBranchCode);
      const nextGlobal = new Map<string, RepairTicket>();
      const nextBranch = new Map<string, RepairTicket>();
      for (const item of list) {
        nextGlobal.set(item.id, item);
        if (effectiveBranchCode !== 'main' && item.branchCode === effectiveBranchCode) {
          nextBranch.set(item.id, item);
        }
      }
      globalRepairsMapRef.current = nextGlobal;
      branchRepairsMapRef.current = nextBranch;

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
      const scopedTotal =
        effectiveBranchCode !== 'main'
          ? list.filter(
              (r) => (r.branchCode || 'main').toLowerCase() === effectiveBranchCode.toLowerCase(),
            ).length
          : list.length;
      return { total: scopedTotal, recovered: recoveredCount };
    } finally {
      setIsLoading(false);
    }
  }, [effectiveBranchCode]);

  // Global stream + branch info fetch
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
        const nextMap = new Map<string, RepairTicket>();
        for (const d of snapshot.docs) {
          const ticket = d.data() as RepairTicket;
          nextMap.set(ticket.id, ticket);
        }
        globalRepairsMapRef.current = nextMap;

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
              branchRepairsMapRef.current.delete(ticket.id);
            }
          }
        } else {
          for (const ticket of nextMap.values()) {
            knownRepairIdsRef.current.add(ticket.id);
          }
          initialLoadedRef.current = true;
        }

        emitMergedRepairs();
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

    return () => {
      unsubscribeRepairs();
    };
  }, [emitMergedRepairs, fetchShopInfo]);

  // Branch-scoped listeners (repairs for this branch + shop_settings + branch status)
  useEffect(() => {
    const cleanCode = effectiveBranchCode;
    if (!VALID_ID_REGEX.test(cleanCode)) {
      return;
    }

    let unsubscribeBranchRepairs: (() => void) | undefined;
    if (cleanCode !== 'main') {
      const branchRepairsQuery = query(
        collection(db, 'repairs'),
        where('branchCode', '==', cleanCode),
        limit(150),
      );
      unsubscribeBranchRepairs = onSnapshot(
        branchRepairsQuery,
        (snapshot) => {
          const nextMap = new Map<string, RepairTicket>();
          for (const d of snapshot.docs) {
            const ticket = d.data() as RepairTicket;
            nextMap.set(ticket.id, ticket);
          }
          branchRepairsMapRef.current = nextMap;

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
                globalRepairsMapRef.current.delete(ticket.id);
              }
            }
          } else {
            for (const ticket of nextMap.values()) {
              knownRepairIdsRef.current.add(ticket.id);
            }
          }

          emitMergedRepairs();
          setIsLoading(false);
          setIsConnected(true);
          setIsServerMode(true);
        },
        (error) => {
          handleFirestoreError(error, OperationType.LIST, 'repairs');
        },
      );
    } else {
      branchRepairsMapRef.current.clear();
    }

    const unsubscribeSettings = onSnapshot(
      doc(db, 'shop_settings', cleanCode),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as {
            branchName?: string;
            technicianName?: string;
            technicianPhone?: string;
            technicianAvatar?: string;
            heroTitle?: string;
            heroCoverImage?: string;
            voiceRepairButtonPrompt?: string;
            voiceSelectItemPrompt?: string;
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
            heroTitle: typeof data.heroTitle === 'string' ? data.heroTitle : prev.heroTitle,
            heroCoverImage:
              typeof data.heroCoverImage === 'string'
                ? data.heroCoverImage
                : prev.heroCoverImage,
            voiceRepairButtonPrompt:
              typeof data.voiceRepairButtonPrompt === 'string'
                ? data.voiceRepairButtonPrompt
                : prev.voiceRepairButtonPrompt,
            voiceSelectItemPrompt:
              typeof data.voiceSelectItemPrompt === 'string'
                ? data.voiceSelectItemPrompt
                : prev.voiceSelectItemPrompt,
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

    let unsubscribeBranch: (() => void) | undefined;
    if (cleanCode !== 'main') {
      unsubscribeBranch = onSnapshot(
        query(collection(db, 'branches'), where('code', '==', cleanCode), limit(1)),
        (snap) => {
          if (snap.empty) {
            if (cleanCode === cleanCode.toUpperCase()) {
              setShopInfo((prev) => ({
                ...prev,
                branchName: 'ไม่พบสาขา',
                isExpired: true,
                isNotFound: true,
              }));
              onBranchDeletedRef.current?.(cleanCode);
            }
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

    return () => {
      unsubscribeBranchRepairs?.();
      unsubscribeSettings();
      unsubscribeBranch?.();
    };
  }, [effectiveBranchCode, emitMergedRepairs]);

  const createRepair = useCallback(
    async (payload: CreateRepairPayload): Promise<RepairTicket> => {
      const created = await apiCreateRepair(payload, effectiveBranchCode);
      knownRepairIdsRef.current.add(created.id);
      upsertRepair(created);
      return created;
    },
    [effectiveBranchCode, upsertRepair],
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
      globalRepairsMapRef.current.delete(id);
      branchRepairsMapRef.current.delete(id);
      emitMergedRepairs();
    },
    [emitMergedRepairs],
  );

  const clearRepairs = useCallback(
    async (ids: string[]): Promise<number> => {
      const count = await apiClearRepairs(ids);
      for (const id of ids) {
        knownRepairIdsRef.current.delete(id);
        globalRepairsMapRef.current.delete(id);
        branchRepairsMapRef.current.delete(id);
      }
      emitMergedRepairs();
      return count;
    },
    [emitMergedRepairs],
  );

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
