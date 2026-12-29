import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getDocsFromServer,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  REPAIR_STATUS_STEPS,
  VEHICLE_LABELS,
  type BranchLink,
  type CreateBranchPayload,
  type CreateRepairPayload,
  type PublicShopInfo,
  type RepairTicket,
  type ServiceTypeItem,
  type ShopNotificationConfig,
  type StatusHistoryEntry,
  type TechnicianSettingsPayload,
  type UpdateBranchPayload,
  type UpdateRepairPayload,
} from '../types/repair';

const ADMIN_PASSCODE = '0992256601';
const DEFAULT_TECH_PASSCODE = '1234';
const DEFAULT_TECH_NAME = 'สมชาย';
const DEFAULT_TECH_PHONE = '080-000-0000';
const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;
const LEGACY_LS_REPAIRS_KEY = 'ev_care_fallback_repairs_v1';

let serverAvailableCache: boolean | null = null;
let serverProbePromise: Promise<boolean> | null = null;

export async function isExpressServerAvailable(): Promise<boolean> {
  if (serverAvailableCache !== null) return serverAvailableCache;
  if (serverProbePromise) return serverProbePromise;

  serverProbePromise = (async () => {
    try {
      const res = await fetch('/api/health', { cache: 'no-store' });
      const ct = res.headers.get('content-type') || '';
      if (!res.ok || !ct.includes('application/json')) {
        serverAvailableCache = false;
        return false;
      }
      const data = (await res.json()) as { ok?: boolean; engine?: string };
      serverAvailableCache = Boolean(data.ok && data.engine === 'express');
      return serverAvailableCache;
    } catch {
      serverAvailableCache = false;
      return false;
    } finally {
      serverProbePromise = null;
    }
  })();

  return serverProbePromise;
}

async function safeJson<T>(res: Response): Promise<T | null> {
  const ct = res.headers.get('content-type') || '';
  if (!ct.includes('application/json')) {
    return null;
  }
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function sanitizeBranchCode(branchCode?: string): string {
  const clean = (branchCode || 'main').trim();
  return clean || 'main';
}

function sanitizeServiceTypesList(raw: unknown): ServiceTypeItem[] | undefined {
  if (!Array.isArray(raw) || raw.length === 0) return undefined;
  const cleaned: ServiceTypeItem[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Partial<ServiceTypeItem>;
    const id = String(obj.id || '')
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 64);
    const label = String(obj.label || '').trim().slice(0, 60);
    if (!id || !label || seen.has(id)) continue;
    seen.add(id);
    const entry: ServiceTypeItem = {
      id,
      label,
      shortLabel: String(obj.shortLabel || label).trim().slice(0, 40) || label.slice(0, 40),
      iconKey: String(obj.iconKey || 'other')
        .trim()
        .replace(/[^a-zA-Z0-9_-]/g, '')
        .slice(0, 40) || 'other',
      accentColor: String(obj.accentColor || '#0284c7').trim().slice(0, 20) || '#0284c7',
      enabled: obj.enabled !== false,
    };
    if (typeof obj.imageUrl === 'string' && obj.imageUrl.trim()) {
      entry.imageUrl = obj.imageUrl.trim().slice(0, 240);
    }
    cleaned.push(entry);
    if (cleaned.length >= 40) break;
  }
  return cleaned.length > 0 ? cleaned : undefined;
}

function normalizeBranchInput(branchCode?: string): string {
  const clean = sanitizeBranchCode(branchCode);
  return clean.toLowerCase() === 'main' ? 'main' : clean;
}

async function findBranchDoc(rawCode: string): Promise<{ id: string; data: BranchLink } | null> {
  const clean = normalizeBranchInput(rawCode);
  if (!clean || clean === 'main' || !VALID_ID_REGEX.test(clean)) return null;

  const candidates = clean.toUpperCase() !== clean ? [clean, clean.toUpperCase()] : [clean];
  for (const candidate of candidates) {
    const q = query(collection(db, 'branches'), where('code', '==', candidate), limit(1));
    try {
      const serverSnap = await getDocsFromServer(q);
      if (!serverSnap.empty) {
        return { id: serverSnap.docs[0].id, data: serverSnap.docs[0].data() as BranchLink };
      }
    } catch {
      const cacheSnap = await getDocs(q);
      if (!cacheSnap.empty) {
        return { id: cacheSnap.docs[0].id, data: cacheSnap.docs[0].data() as BranchLink };
      }
    }
  }
  return null;
}

export async function apiGetShopInfo(branchCode: string): Promise<PublicShopInfo> {
  const code = normalizeBranchInput(branchCode);

  if (!VALID_ID_REGEX.test(code)) {
    return {
      branchCode: code,
      branchName: 'ไม่พบสาขา',
      technicianName: DEFAULT_TECH_NAME,
      technicianPhone: DEFAULT_TECH_PHONE,
      technicianAvatar: '',
      heroTitle: '',
      heroCoverImage: '',
      voiceRepairButtonPrompt: '',
      voiceSelectItemPrompt: '',
      isExpired: true,
      isNotFound: true,
      expiresAt: null,
    };
  }

  if (code === 'main') {
    const path = 'shop_settings/main';
    try {
      const snap = await getDoc(doc(db, 'shop_settings', 'main'));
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
          serviceTypes?: unknown;
        };
        return {
          branchCode: 'main',
          branchName: data.branchName || 'สาขาหลัก',
          technicianName: data.technicianName || DEFAULT_TECH_NAME,
          technicianPhone: data.technicianPhone ?? DEFAULT_TECH_PHONE,
          technicianAvatar: typeof data.technicianAvatar === 'string' ? data.technicianAvatar : '',
          heroTitle: typeof data.heroTitle === 'string' ? data.heroTitle : '',
          heroCoverImage: typeof data.heroCoverImage === 'string' ? data.heroCoverImage : '',
          voiceRepairButtonPrompt:
            typeof data.voiceRepairButtonPrompt === 'string' ? data.voiceRepairButtonPrompt : '',
          voiceSelectItemPrompt:
            typeof data.voiceSelectItemPrompt === 'string' ? data.voiceSelectItemPrompt : '',
          serviceTypes: sanitizeServiceTypesList(data.serviceTypes),
          isExpired: false,
          isNotFound: false,
          expiresAt: null,
        };
      }
      return {
        branchCode: 'main',
        branchName: 'สาขาหลัก',
        technicianName: DEFAULT_TECH_NAME,
        technicianPhone: DEFAULT_TECH_PHONE,
        technicianAvatar: '',
        heroTitle: '',
        heroCoverImage: '',
        voiceRepairButtonPrompt: '',
        voiceSelectItemPrompt: '',
        isExpired: false,
        isNotFound: false,
        expiresAt: null,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  }

  try {
    const foundBranch = await findBranchDoc(code);
    if (!foundBranch) {
      return {
        branchCode: code,
        branchName: 'ไม่พบสาขา',
        technicianName: DEFAULT_TECH_NAME,
        technicianPhone: DEFAULT_TECH_PHONE,
        technicianAvatar: '',
        heroTitle: '',
        heroCoverImage: '',
        voiceRepairButtonPrompt: '',
        voiceSelectItemPrompt: '',
        isExpired: true,
        isNotFound: true,
        expiresAt: null,
      };
    }

    const branch = foundBranch.data;
    const resolvedCode = branch.code || code;
    const exp = Date.parse(branch.expiresAt);
    const expired = !branch.isActive || Number.isNaN(exp) || Date.now() > exp;

    let settingsData: {
      technicianName?: string;
      technicianPhone?: string;
      technicianAvatar?: string;
      heroTitle?: string;
      heroCoverImage?: string;
      voiceRepairButtonPrompt?: string;
      voiceSelectItemPrompt?: string;
      serviceTypes?: unknown;
    } | null = null;
    try {
      const sSnap = await getDoc(doc(db, 'shop_settings', resolvedCode));
      if (sSnap.exists()) {
        settingsData = sSnap.data() as {
          technicianName?: string;
          technicianPhone?: string;
          technicianAvatar?: string;
          heroTitle?: string;
          heroCoverImage?: string;
          voiceRepairButtonPrompt?: string;
          voiceSelectItemPrompt?: string;
          serviceTypes?: unknown;
        };
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `shop_settings/${resolvedCode}`);
    }

    return {
      branchCode: resolvedCode,
      branchName: branch.branchName,
      technicianName:
        settingsData?.technicianName || branch.technicianName || 'ช่างประจำสาขา',
      technicianPhone: settingsData?.technicianPhone ?? branch.technicianPhone ?? '',
      technicianAvatar:
        typeof settingsData?.technicianAvatar === 'string' ? settingsData.technicianAvatar : '',
      heroTitle: typeof settingsData?.heroTitle === 'string' ? settingsData.heroTitle : '',
      heroCoverImage:
        typeof settingsData?.heroCoverImage === 'string' ? settingsData.heroCoverImage : '',
      voiceRepairButtonPrompt:
        typeof settingsData?.voiceRepairButtonPrompt === 'string'
          ? settingsData.voiceRepairButtonPrompt
          : '',
      voiceSelectItemPrompt:
        typeof settingsData?.voiceSelectItemPrompt === 'string'
          ? settingsData.voiceSelectItemPrompt
          : '',
      serviceTypes: sanitizeServiceTypesList(settingsData?.serviceTypes),
      isExpired: expired,
      isNotFound: false,
      expiresAt: branch.expiresAt,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'branches');
  }
}

export async function apiListRepairs(): Promise<RepairTicket[]> {
  try {
    const q = query(
      collection(db, 'repairs'),
      orderBy('createdAt', 'desc'),
      limit(150),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as RepairTicket);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'repairs');
  }
}

export async function apiCreateRepair(
  payload: CreateRepairPayload,
  branchCode: string,
): Promise<RepairTicket> {
  const shop = await apiGetShopInfo(branchCode);
  if (shop.branchCode !== 'main' && (shop.isNotFound || shop.isExpired)) {
    throw new Error('ลิงก์สาขานี้หมดอายุหรือไม่พร้อมใช้งาน');
  }

  let nextSeq = Math.floor((Date.now() / 1000) % 900) + 100;
  try {
    const latestSnap = await getDocs(
      query(collection(db, 'repairs'), orderBy('createdAt', 'desc'), limit(1)),
    );
    if (!latestSnap.empty) {
      const latestCode = String(latestSnap.docs[0].data()?.code || '');
      const match = latestCode.match(/-(\d+)$/);
      if (match) {
        nextSeq = Number.parseInt(match[1], 10) + 1;
      }
    } else {
      nextSeq = 1;
    }
  } catch {
    // Non-fatal fallback sequence so customer repair submission never aborts
  }

  const now = new Date().toISOString();
  const datePart = now.slice(2, 7).replace('-', '');
  const id = `rep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const rawLat = Number(payload.location?.lat);
  const rawLng = Number(payload.location?.lng);
  const safeLat = Number.isFinite(rawLat) ? Math.max(-90, Math.min(90, rawLat)) : 16.5441;
  const safeLng = Number.isFinite(rawLng) ? Math.max(-180, Math.min(180, rawLng)) : 102.1;
  const safeAddressNote = String(payload.location?.addressNote || '')
    .trim()
    .slice(0, 240);
  const safeSource: 'gps' | 'manual' =
    payload.location?.source === 'gps' ? 'gps' : 'manual';

  const safeBranchCode = VALID_ID_REGEX.test(shop.branchCode) ? shop.branchCode : 'main';
  const safeBranchName = (shop.branchName || 'สาขาหลัก').trim().slice(0, 100) || 'สาขาหลัก';
  const safeVehicleType = VALID_ID_REGEX.test(String(payload.vehicleType || ''))
    ? String(payload.vehicleType).trim().slice(0, 64)
    : 'eother';
  const safeVehicleLabel =
    String(payload.vehicleLabel || '').trim().slice(0, 60) ||
    VEHICLE_LABELS[safeVehicleType] ||
    'งานบริการ';

  const newRepair: RepairTicket = {
    id,
    code: `EV-${datePart}-${String(nextSeq).padStart(3, '0')}`.slice(0, 40),
    branchCode: safeBranchCode,
    branchName: safeBranchName,
    vehicleType: safeVehicleType,
    vehicleLabel: safeVehicleLabel,
    customerName: payload.customerName.trim().slice(0, 100) || 'ลูกค้า',
    phone: payload.phone.trim().slice(0, 30) || '-',
    issue: payload.issue.trim().slice(0, 500) || 'แจ้งซ่อมรถไฟฟ้า',
    location: {
      lat: safeLat,
      lng: safeLng,
      addressNote: safeAddressNote,
      source: safeSource,
    },
    status: 'pending',
    technicianNote: '',
    estimatedCost: '',
    createdAt: now,
    updatedAt: now,
    statusHistory: [
      {
        status: 'pending',
        timestamp: now,
        note: 'ลูกค้าส่งคำขอแจ้งซ่อมเข้าระบบ',
      },
    ],
  };

  const docPath = `repairs/${id}`;
  try {
    await setDoc(doc(db, 'repairs', id), newRepair);
    void apiTriggerRepairLineNotify(safeBranchCode, id);
    return newRepair;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function apiUpdateRepair(
  id: string,
  payload: UpdateRepairPayload,
  _authHeaders: Record<string, string>,
): Promise<RepairTicket> {
  const docRef = doc(db, 'repairs', id);
  const docPath = `repairs/${id}`;

  let current: RepairTicket;
  try {
    const snap = await getDoc(docRef);
    if (!snap.exists()) {
      throw new Error('ไม่พบรายการแจ้งซ่อมที่ต้องการอัปเดต');
    }
    current = snap.data() as RepairTicket;
  } catch (error) {
    if (error instanceof Error && error.message.includes('ไม่พบรายการแจ้งซ่อม')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.GET, docPath);
  }

  const now = new Date().toISOString();
  let nextHistory: StatusHistoryEntry[] = Array.isArray(current.statusHistory)
    ? [...current.statusHistory]
    : [
        {
          status: current.status,
          timestamp: current.createdAt || now,
          note: 'ลูกค้าส่งคำขอแจ้งซ่อมเข้าระบบ',
        },
      ];

  let nextStatus = current.status;
  const nextNote =
    typeof payload.technicianNote === 'string'
      ? payload.technicianNote.trim().slice(0, 300)
      : current.technicianNote;
  const nextCost =
    typeof payload.estimatedCost === 'string'
      ? payload.estimatedCost.trim().slice(0, 40)
      : current.estimatedCost;

  if (payload.status && payload.status !== current.status) {
    nextStatus = payload.status;
    const stepMeta = REPAIR_STATUS_STEPS.find((s) => s.id === payload.status);
    const historyNote =
      typeof payload.technicianNote === 'string' && payload.technicianNote.trim()
        ? payload.technicianNote.trim().slice(0, 200)
        : stepMeta?.label || '';

    nextHistory.push({
      status: payload.status,
      timestamp: now,
      note: historyNote,
    });

    if (nextHistory.length > 30) {
      nextHistory = nextHistory.slice(-30);
    }
  }

  try {
    await updateDoc(docRef, {
      status: nextStatus,
      technicianNote: nextNote,
      estimatedCost: nextCost,
      updatedAt: now,
      statusHistory: nextHistory,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }

  return {
    ...current,
    status: nextStatus,
    technicianNote: nextNote,
    estimatedCost: nextCost,
    updatedAt: now,
    statusHistory: nextHistory,
  };
}

export async function apiDeleteRepair(
  id: string,
  _authHeaders: Record<string, string>,
): Promise<void> {
  const docPath = `repairs/${id}`;
  try {
    await deleteDoc(doc(db, 'repairs', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function apiClearRepairs(ids: string[]): Promise<number> {
  const uniqueIds = Array.from(
    new Set(ids.map((id) => id.trim()).filter((id) => /^[a-zA-Z0-9_-]{3,128}$/.test(id))),
  );
  if (uniqueIds.length === 0) return 0;

  let deletedCount = 0;
  for (let i = 0; i < uniqueIds.length; i += 400) {
    const chunk = uniqueIds.slice(i, i + 400);
    const batch = writeBatch(db);
    for (const id of chunk) {
      batch.delete(doc(db, 'repairs', id));
    }
    try {
      await batch.commit();
      deletedCount += chunk.length;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'repairs');
    }
  }

  try {
    window.localStorage.removeItem(LEGACY_LS_REPAIRS_KEY);
  } catch {
    // ignore storage errors
  }

  return deletedCount;
}

export async function migrateLegacyLocalRepairs(): Promise<number> {
  if (typeof window === 'undefined') return 0;

  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(LEGACY_LS_REPAIRS_KEY);
  } catch {
    return 0;
  }
  if (!raw) return 0;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return 0;
  }
  if (!Array.isArray(parsed) || parsed.length === 0) {
    try {
      window.localStorage.removeItem(LEGACY_LS_REPAIRS_KEY);
    } catch {
      // ignore
    }
    return 0;
  }

  let recovered = 0;
  for (const item of parsed) {
    if (!item || typeof item !== 'object') continue;
    const ticket = item as Partial<RepairTicket>;
    const rawId = String(ticket.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
    if (rawId.length < 3) continue;

    try {
      const existingSnap = await getDoc(doc(db, 'repairs', rawId));
      if (existingSnap.exists()) continue;

      const now = new Date().toISOString();
      const createdAt =
        typeof ticket.createdAt === 'string' && ticket.createdAt.length >= 10
          ? ticket.createdAt.slice(0, 40)
          : now;
      const updatedAt =
        typeof ticket.updatedAt === 'string' && ticket.updatedAt.length >= 10
          ? ticket.updatedAt.slice(0, 40)
          : createdAt;

      const vType =
        typeof ticket.vehicleType === 'string' && VALID_ID_REGEX.test(ticket.vehicleType)
          ? ticket.vehicleType.slice(0, 64)
          : 'eother';

      const bCode = VALID_ID_REGEX.test(String(ticket.branchCode || ''))
        ? String(ticket.branchCode)
        : 'main';

      const rawLat = Number(ticket.location?.lat);
      const rawLng = Number(ticket.location?.lng);
      const safeLat = Number.isFinite(rawLat) ? Math.max(-90, Math.min(90, rawLat)) : 16.5441;
      const safeLng = Number.isFinite(rawLng) ? Math.max(-180, Math.min(180, rawLng)) : 102.1;

      const initialDoc: RepairTicket = {
        id: rawId,
        code: String(ticket.code || `EV-OLD-${recovered + 1}`).slice(0, 40),
        branchCode: bCode,
        branchName: String(ticket.branchName || 'สาขาหลัก').trim().slice(0, 100) || 'สาขาหลัก',
        vehicleType: vType,
        vehicleLabel:
          String(ticket.vehicleLabel || VEHICLE_LABELS[vType]).trim().slice(0, 60) ||
          VEHICLE_LABELS[vType],
        customerName: String(ticket.customerName || 'ลูกค้า').trim().slice(0, 100) || 'ลูกค้า',
        phone: String(ticket.phone || '-').trim().slice(0, 30) || '-',
        issue: String(ticket.issue || 'แจ้งซ่อมรถไฟฟ้า').trim().slice(0, 500) || 'แจ้งซ่อมรถไฟฟ้า',
        location: {
          lat: safeLat,
          lng: safeLng,
          addressNote: String(ticket.location?.addressNote || '').trim().slice(0, 240),
          source: ticket.location?.source === 'gps' ? 'gps' : 'manual',
        },
        status: 'pending',
        technicianNote: '',
        estimatedCost: '',
        createdAt,
        updatedAt: createdAt,
        statusHistory: [
          {
            status: 'pending',
            timestamp: createdAt,
            note: 'ซิงก์ข้อมูลแจ้งซ่อมเดิมเข้าระบบคลาวด์',
          },
        ],
      };

      await setDoc(doc(db, 'repairs', rawId), initialDoc);

      const hasUpdates =
        (ticket.status && ticket.status !== 'pending') ||
        Boolean(ticket.technicianNote) ||
        Boolean(ticket.estimatedCost);

      if (hasUpdates) {
        const nextStatus =
          ticket.status && REPAIR_STATUS_STEPS.some((s) => s.id === ticket.status)
            ? ticket.status
            : 'pending';
        const historyList =
          Array.isArray(ticket.statusHistory) && ticket.statusHistory.length > 0
            ? ticket.statusHistory.slice(-30)
            : initialDoc.statusHistory;
        await updateDoc(doc(db, 'repairs', rawId), {
          status: nextStatus,
          technicianNote: String(ticket.technicianNote || '').trim().slice(0, 300),
          estimatedCost: String(ticket.estimatedCost || '').trim().slice(0, 40),
          updatedAt,
          statusHistory: historyList,
        });
      }

      recovered += 1;
    } catch {
      // Skip malformed legacy item without interrupting remaining items
    }
  }

  try {
    window.localStorage.removeItem(LEGACY_LS_REPAIRS_KEY);
  } catch {
    // ignore
  }

  return recovered;
}

export async function apiSyncAndFetchRepairs(branchCode = 'main'): Promise<{
  repairs: RepairTicket[];
  recoveredCount: number;
}> {
  const recoveredCount = await migrateLegacyLocalRepairs();
  const cleanCode = normalizeBranchInput(branchCode);
  const globalQuery = query(collection(db, 'repairs'), orderBy('createdAt', 'desc'), limit(150));

  const merged = new Map<string, RepairTicket>();

  try {
    const snap = await getDocsFromServer(globalQuery);
    for (const d of snap.docs) {
      const item = d.data() as RepairTicket;
      merged.set(item.id, item);
    }
  } catch {
    try {
      const snap = await getDocs(globalQuery);
      for (const d of snap.docs) {
        const item = d.data() as RepairTicket;
        merged.set(item.id, item);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'repairs');
    }
  }

  if (cleanCode !== 'main' && VALID_ID_REGEX.test(cleanCode)) {
    const branchCandidates =
      cleanCode.toUpperCase() !== cleanCode ? [cleanCode, cleanCode.toUpperCase()] : [cleanCode];
    for (const bCode of branchCandidates) {
      const branchQuery = query(
        collection(db, 'repairs'),
        where('branchCode', '==', bCode),
        limit(150),
      );
      try {
        const bSnap = await getDocsFromServer(branchQuery);
        for (const d of bSnap.docs) {
          const item = d.data() as RepairTicket;
          merged.set(item.id, item);
        }
      } catch {
        try {
          const bSnap = await getDocs(branchQuery);
          for (const d of bSnap.docs) {
            const item = d.data() as RepairTicket;
            merged.set(item.id, item);
          }
        } catch {
          // Global list already loaded; ignore secondary branch query fallback error
        }
      }
    }
  }

  const repairs = Array.from(merged.values()).sort((a, b) =>
    String(b.createdAt || '').localeCompare(String(a.createdAt || '')),
  );
  return { repairs, recoveredCount };
}

export async function apiAdminLogin(passcode: string): Promise<string> {
  if (passcode.trim() !== ADMIN_PASSCODE) {
    throw new Error('รหัสผ่าน Admin ไม่ถูกต้อง');
  }

  // If Express server is running (e.g., AI Studio or Node host), also request its token for Source ZIP export
  if (await isExpressServerAvailable()) {
    try {
      const res = await fetch('/api/auth/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcode.trim() }),
      });
      const data = await safeJson<{ ok?: boolean; token?: string }>(res);
      if (res.ok && data?.token) {
        return data.token;
      }
    } catch {
      // Fall back to Firebase session token on static hosting
    }
  }

  return `fb_admin_${Date.now()}`;
}

export async function apiTechnicianLogin(params: {
  branchCode: string;
  username?: string;
  passcode: string;
}): Promise<{ token: string; shop: PublicShopInfo }> {
  const code = normalizeBranchInput(params.branchCode);
  const enteredPass = params.passcode.trim();

  if (!VALID_ID_REGEX.test(code)) {
    throw new Error('ไม่พบข้อมูลสาขานี้');
  }

  if (code === 'main') {
    let expectedPass = DEFAULT_TECH_PASSCODE;
    try {
      const authSnap = await getDoc(doc(db, 'shop_auth', 'main'));
      if (authSnap.exists()) {
        expectedPass = String(authSnap.data()?.passcode || DEFAULT_TECH_PASSCODE);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, 'shop_auth/main');
    }

    if (enteredPass !== expectedPass) {
      throw new Error('รหัสผ่านช่างไม่ถูกต้อง');
    }

    const shop = await apiGetShopInfo('main');
    return { token: `fb_tech_main_${Date.now()}`, shop };
  }

  let branch: BranchLink | null = null;
  try {
    const found = await findBranchDoc(code);
    if (found) {
      branch = found.data;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'branches');
  }

  if (!branch) {
    throw new Error('ไม่พบข้อมูลสาขานี้');
  }
  if (!branch.isActive || Date.now() > Date.parse(branch.expiresAt)) {
    throw new Error('ลิงก์สาขานี้หมดอายุแล้ว กรุณาติดต่อ Admin');
  }

  const resolvedCode = branch.code || code;
  let expectedPass = branch.password;
  try {
    const authSnap = await getDoc(doc(db, 'shop_auth', resolvedCode));
    if (authSnap.exists()) {
      expectedPass = String(authSnap.data()?.passcode || branch.password);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `shop_auth/${resolvedCode}`);
  }

  if (
    !params.username ||
    params.username.trim() !== branch.username.trim() ||
    enteredPass !== expectedPass
  ) {
    throw new Error('ชื่อผู้ใช้หรือรหัสผ่านสาขาไม่ถูกต้อง');
  }

  const shop = await apiGetShopInfo(resolvedCode);
  return { token: `fb_tech_${resolvedCode}_${Date.now()}`, shop };
}

export async function apiUpdateTechSettings(
  payload: TechnicianSettingsPayload,
  _authHeaders: Record<string, string>,
): Promise<PublicShopInfo> {
  const code = normalizeBranchInput(payload.branchCode);
  if (!VALID_ID_REGEX.test(code)) {
    throw new Error('รหัสสาขาไม่ถูกต้อง');
  }

  const now = new Date().toISOString();
  const currentShop = await apiGetShopInfo(code);
  const resolvedCode = currentShop.isNotFound ? code : currentShop.branchCode;

  const safeTechName =
    (typeof payload.technicianName === 'string'
      ? payload.technicianName.trim()
      : currentShop.technicianName
    ).slice(0, 60) || DEFAULT_TECH_NAME;
  const safeTechPhone = (
    typeof payload.technicianPhone === 'string'
      ? payload.technicianPhone.trim()
      : currentShop.technicianPhone
  ).slice(0, 30);

  let branchDocId: string | null = null;
  let branchName = currentShop.branchName && !currentShop.isNotFound ? currentShop.branchName : 'สาขาหลัก';

  if (resolvedCode !== 'main') {
    try {
      const found = await findBranchDoc(resolvedCode);
      if (found) {
        branchDocId = found.id;
        branchName = (found.data.branchName || resolvedCode).slice(0, 100);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'branches');
    }
  }

  const settingsDoc: Record<string, unknown> = {
    branchCode: resolvedCode,
    branchName,
    technicianName: safeTechName,
    technicianPhone: safeTechPhone,
    updatedAt: now,
  };

  if (typeof payload.technicianAvatar === 'string') {
    settingsDoc.technicianAvatar = payload.technicianAvatar.trim().slice(0, 45000);
  } else if (currentShop.technicianAvatar) {
    settingsDoc.technicianAvatar = currentShop.technicianAvatar.trim().slice(0, 45000);
  }

  if (typeof payload.heroTitle === 'string') {
    settingsDoc.heroTitle = payload.heroTitle.trim().slice(0, 120);
  } else if (currentShop.heroTitle) {
    settingsDoc.heroTitle = currentShop.heroTitle.trim().slice(0, 120);
  }

  if (typeof payload.heroCoverImage === 'string') {
    settingsDoc.heroCoverImage = payload.heroCoverImage.trim().slice(0, 180000);
  } else if (currentShop.heroCoverImage) {
    settingsDoc.heroCoverImage = currentShop.heroCoverImage.trim().slice(0, 180000);
  }

  if (typeof payload.voiceRepairButtonPrompt === 'string') {
    settingsDoc.voiceRepairButtonPrompt = payload.voiceRepairButtonPrompt.trim().slice(0, 200);
  } else if (currentShop.voiceRepairButtonPrompt) {
    settingsDoc.voiceRepairButtonPrompt = currentShop.voiceRepairButtonPrompt.trim().slice(0, 200);
  }

  if (typeof payload.voiceSelectItemPrompt === 'string') {
    settingsDoc.voiceSelectItemPrompt = payload.voiceSelectItemPrompt.trim().slice(0, 200);
  } else if (currentShop.voiceSelectItemPrompt) {
    settingsDoc.voiceSelectItemPrompt = currentShop.voiceSelectItemPrompt.trim().slice(0, 200);
  }

  if (payload.serviceTypes !== undefined) {
    const cleaned = sanitizeServiceTypesList(payload.serviceTypes);
    if (!cleaned || cleaned.length === 0) {
      throw new Error('กรุณาเปิดใช้งานชนิดงานอย่างน้อย 1 รายการ');
    }
    settingsDoc.serviceTypes = cleaned;
  } else if (currentShop.serviceTypes && currentShop.serviceTypes.length > 0) {
    settingsDoc.serviceTypes = currentShop.serviceTypes;
  }

  try {
    await setDoc(doc(db, 'shop_settings', resolvedCode), settingsDoc, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `shop_settings/${resolvedCode}`);
  }

  const nextPass = payload.newPasscode?.trim().slice(0, 40);
  if (nextPass && nextPass.length >= 4) {
    try {
      await setDoc(doc(db, 'shop_auth', resolvedCode), {
        branchCode: resolvedCode,
        passcode: nextPass,
        updatedAt: now,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `shop_auth/${resolvedCode}`);
    }
  }

  if (branchDocId) {
    const branchPatch: Record<string, unknown> = {
      technicianName: safeTechName,
      technicianPhone: safeTechPhone,
      updatedAt: now,
    };
    if (nextPass && nextPass.length >= 1) {
      branchPatch.password = nextPass;
    }
    try {
      await updateDoc(doc(db, 'branches', branchDocId), branchPatch);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `branches/${branchDocId}`);
    }
  }

  return apiGetShopInfo(resolvedCode);
}

export async function apiListBranches(_adminToken: string): Promise<BranchLink[]> {
  try {
    const q = query(
      collection(db, 'branches'),
      orderBy('createdAt', 'desc'),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as BranchLink);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'branches');
  }
}

export async function apiCreateBranch(
  payload: CreateBranchPayload,
  adminToken: string,
): Promise<BranchLink> {
  const existing = await apiListBranches(adminToken);
  let code = '';
  do {
    code = `BR-${Math.floor(1000 + Math.random() * 9000)}`;
  } while (existing.some((b) => b.code === code));

  const now = new Date().toISOString();
  const id = `br_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const safeBranchName = payload.branchName.trim().slice(0, 80) || 'สาขาใหม่';
  const safeUsername = payload.username.trim().slice(0, 40) || 'branch';
  const safePassword = payload.password.trim().slice(0, 40) || '1234';
  const safeTechName = (payload.technicianName?.trim() || safeBranchName).slice(0, 60);
  const safeTechPhone = (payload.technicianPhone?.trim() || DEFAULT_TECH_PHONE).slice(0, 30);

  const branch: BranchLink = {
    id,
    code,
    branchName: safeBranchName,
    username: safeUsername,
    password: safePassword,
    technicianName: safeTechName,
    technicianPhone: safeTechPhone,
    expiresAt: new Date(payload.expiresAt).toISOString(),
    createdAt: now,
    updatedAt: now,
    isActive: true,
  };

  try {
    await setDoc(doc(db, 'branches', id), branch);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `branches/${id}`);
  }

  try {
    await setDoc(doc(db, 'shop_settings', code), {
      branchCode: code,
      branchName: safeBranchName,
      technicianName: safeTechName,
      technicianPhone: safeTechPhone,
      updatedAt: now,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `shop_settings/${code}`);
  }

  if (safePassword.length >= 4) {
    try {
      await setDoc(doc(db, 'shop_auth', code), {
        branchCode: code,
        passcode: safePassword,
        updatedAt: now,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `shop_auth/${code}`);
    }
  }

  return branch;
}

export async function apiUpdateBranch(
  id: string,
  payload: UpdateBranchPayload,
  _adminToken: string,
): Promise<BranchLink> {
  const docRef = doc(db, 'branches', id);
  const docPath = `branches/${id}`;

  let current: BranchLink;
  try {
    const snap = await getDoc(docRef);
    if (!snap.exists()) {
      throw new Error('ไม่พบข้อมูลสาขานี้');
    }
    current = snap.data() as BranchLink;
  } catch (error) {
    if (error instanceof Error && error.message.includes('ไม่พบข้อมูลสาขานี้')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.GET, docPath);
  }

  const now = new Date().toISOString();
  const updated: BranchLink = {
    ...current,
    branchName:
      typeof payload.branchName === 'string'
        ? payload.branchName.trim().slice(0, 80)
        : current.branchName,
    username:
      typeof payload.username === 'string'
        ? payload.username.trim().slice(0, 40)
        : current.username,
    password:
      typeof payload.password === 'string'
        ? payload.password.trim().slice(0, 40)
        : current.password,
    technicianName:
      typeof payload.technicianName === 'string'
        ? payload.technicianName.trim().slice(0, 60)
        : current.technicianName,
    technicianPhone:
      typeof payload.technicianPhone === 'string'
        ? payload.technicianPhone.trim().slice(0, 30)
        : current.technicianPhone,
    expiresAt:
      typeof payload.expiresAt === 'string'
        ? new Date(payload.expiresAt).toISOString()
        : current.expiresAt,
    isActive: typeof payload.isActive === 'boolean' ? payload.isActive : current.isActive,
    updatedAt: now,
  };

  try {
    await updateDoc(docRef, {
      branchName: updated.branchName,
      username: updated.username,
      password: updated.password,
      technicianName: updated.technicianName,
      technicianPhone: updated.technicianPhone,
      expiresAt: updated.expiresAt,
      isActive: updated.isActive,
      updatedAt: updated.updatedAt,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }

  try {
    await setDoc(
      doc(db, 'shop_settings', updated.code),
      {
        branchCode: updated.code,
        branchName: updated.branchName,
        technicianName: updated.technicianName,
        technicianPhone: updated.technicianPhone,
        updatedAt: now,
      },
      { merge: true },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `shop_settings/${updated.code}`);
  }

  if (updated.password.length >= 4) {
    try {
      await setDoc(doc(db, 'shop_auth', updated.code), {
        branchCode: updated.code,
        passcode: updated.password,
        updatedAt: now,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `shop_auth/${updated.code}`);
    }
  }

  return updated;
}

export async function apiDeleteBranch(id: string, _adminToken: string): Promise<void> {
  const docRef = doc(db, 'branches', id);
  const docPath = `branches/${id}`;

  let branchCode: string | null = null;
  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      branchCode = String(snap.data()?.code || '') || null;
    }
  } catch {
    // ignore read error before delete
  }

  try {
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }

  if (branchCode && VALID_ID_REGEX.test(branchCode)) {
    try {
      await deleteDoc(doc(db, 'shop_settings', branchCode));
      await deleteDoc(doc(db, 'shop_auth', branchCode));
      await deleteDoc(doc(db, 'shop_notifications', branchCode));
    } catch {
      // ignore cleanup errors
    }
  }
}

export async function apiGetNotificationConfig(
  branchCode: string,
): Promise<ShopNotificationConfig> {
  const code = sanitizeBranchCode(branchCode);
  const fallback: ShopNotificationConfig = {
    branchCode: code,
    enabled: false,
    channel: 'line_oa',
    lineChannelAccessToken: '',
    lineDestinationId: '',
    webhookUrl: '',
  };

  if (!VALID_ID_REGEX.test(code)) {
    return fallback;
  }

  const docPath = `shop_notifications/${code}`;
  try {
    const snap = await getDoc(doc(db, 'shop_notifications', code));
    if (!snap.exists()) {
      return fallback;
    }
    const data = snap.data() as Partial<ShopNotificationConfig>;
    return {
      branchCode: code,
      enabled: Boolean(data.enabled),
      channel: data.channel === 'webhook' ? 'webhook' : 'line_oa',
      lineChannelAccessToken: String(data.lineChannelAccessToken || ''),
      lineDestinationId: String(data.lineDestinationId || ''),
      webhookUrl: String(data.webhookUrl || ''),
      updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : undefined,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export async function apiSaveNotificationConfig(
  config: ShopNotificationConfig,
): Promise<ShopNotificationConfig> {
  const code = sanitizeBranchCode(config.branchCode);
  if (!VALID_ID_REGEX.test(code)) {
    throw new Error('รหัสสาขาไม่ถูกต้อง');
  }

  const now = new Date().toISOString();
  const payload: ShopNotificationConfig = {
    branchCode: code,
    enabled: Boolean(config.enabled),
    channel: config.channel === 'webhook' ? 'webhook' : 'line_oa',
    lineChannelAccessToken: config.lineChannelAccessToken.trim().slice(0, 500),
    lineDestinationId: config.lineDestinationId.trim().slice(0, 120),
    webhookUrl: config.webhookUrl.trim().slice(0, 500),
    updatedAt: now,
  };

  try {
    await setDoc(doc(db, 'shop_notifications', code), payload);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `shop_notifications/${code}`);
  }
}

export async function apiTestNotification(config: ShopNotificationConfig): Promise<void> {
  const res = await fetch('/api/line-notify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mode: 'test',
      branchCode: sanitizeBranchCode(config.branchCode),
      config: {
        channel: config.channel,
        lineChannelAccessToken: config.lineChannelAccessToken.trim(),
        lineDestinationId: config.lineDestinationId.trim(),
        webhookUrl: config.webhookUrl.trim(),
      },
    }),
  });

  const data = await safeJson<{ ok?: boolean; error?: string }>(res);
  if (!res.ok || !data?.ok) {
    throw new Error(
      data?.error ||
        'ไม่สามารถเชื่อมต่อระบบส่งแจ้งเตือน LINE ได้ (ตรวจสอบ Token / Destination ID หรือรันเซิร์ฟเวอร์ /api/line-notify)',
    );
  }
}

async function apiTriggerRepairLineNotify(branchCode: string, repairId: string): Promise<void> {
  try {
    await fetch('/api/line-notify', {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'repair',
        branchCode: sanitizeBranchCode(branchCode),
        repairId,
      }),
    });
  } catch {
    // Non-blocking: customer repair submission succeeds even if LINE relay fails
  }
}
