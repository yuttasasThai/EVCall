import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  History,
  ShieldCheck,
  Volume2,
  VolumeX,
  Wrench,
  Zap,
} from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActiveTicketStatus } from './components/ActiveTicketStatus';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthGateModal } from './components/AuthGateModal';
import { BootScreen } from './components/BootScreen';
import { RippleButton, RippleLayer, useInkRipple } from './components/InkRipple';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RepairDetailsModal } from './components/RepairDetailsModal';
import { ServiceIconThumb } from './components/ServiceIcon';
import { VehicleSelectorModal } from './components/VehicleSelectorModal';
import {
  getActiveCustomerServiceTypes,
  resolveServiceOption,
  type VehicleOption,
} from './constants/vehicles';
import {
  APP_NAME,
  APP_VERSION,
  DEFAULT_COVER_IMAGE_URL,
  DEFAULT_VOICE_REPAIR_BUTTON_PROMPT,
  DEFAULT_VOICE_SELECT_ITEM_PROMPT,
} from './constants/version';
import { useRepairSocket } from './hooks/useRepairSocket';
import {
  REPAIR_STATUS_STEPS,
  type CreateRepairPayload,
  type RepairTicket,
} from './types/repair';
import { syncBranchPwaMetadata } from './utils/pwaManifest';
import {
  formatThaiDateTime,
  playAlertChime,
  triggerChromeNotification,
} from './utils/notifications';
import {
  preloadVoices,
  setVoiceEnabled,
  speakThai,
  stopSpeaking,
  unlockSpeechAudio,
} from './utils/voice';

const ACTIVE_TICKET_STORAGE_KEY = 'ev_care_active_ticket_id';
const HISTORY_TICKETS_STORAGE_KEY = 'ev_care_ticket_history_ids';

function loadStoredTicketHistoryIds(branchCode: string): string[] {
  if (typeof window === 'undefined') return [];
  const ids: string[] = [];
  try {
    const raw = window.localStorage.getItem(`${HISTORY_TICKETS_STORAGE_KEY}_${branchCode}`);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (typeof item === 'string' && item && !ids.includes(item)) {
            ids.push(item);
          }
        }
      }
    }
  } catch {
    // Ignore malformed localStorage history
  }
  const activeId = window.localStorage.getItem(`${ACTIVE_TICKET_STORAGE_KEY}_${branchCode}`);
  if (activeId && !ids.includes(activeId)) {
    ids.unshift(activeId);
  }
  return ids;
}

function getInitialBranchCode(): string {
  if (typeof window === 'undefined') return 'main';
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('branch');
  return raw && raw.trim() ? raw.trim() : 'main';
}

export default function App() {
  const [branchCode] = useState<string>(() => getInitialBranchCode());
  const isBranchMode = branchCode !== 'main';

  const [viewMode, setViewMode] = useState<'customer' | 'technician' | 'admin'>('customer');
  const [authModalMode, setAuthModalMode] = useState<'technician' | 'admin' | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [techToken, setTechToken] = useState<string | null>(null);

  const [activeTicketId, setActiveTicketId] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      return window.localStorage.getItem(`${ACTIVE_TICKET_STORAGE_KEY}_${getInitialBranchCode()}`);
    }
    return null;
  });

  const [historyTicketIds, setHistoryTicketIds] = useState<string[]>(() =>
    loadStoredTicketHistoryIds(getInitialBranchCode()),
  );
  const [historyExpanded, setHistoryExpanded] = useState<boolean>(false);

  const [showStatusScreen, setShowStatusScreen] = useState<boolean>(false);
  const [vehicleModalOpen, setVehicleModalOpen] = useState<boolean>(false);
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleOption | null>(null);
  const [incomingAlert, setIncomingAlert] = useState<RepairTicket | null>(null);
  const [voiceOn, setVoiceOn] = useState<boolean>(true);
  const [bootDone, setBootDone] = useState<boolean>(false);
  const [coverImageError, setCoverImageError] = useState<boolean>(false);

  const arrivalVoiceCountRef = useRef(0);
  const voiceRepairPromptRef = useRef<string>(DEFAULT_VOICE_REPAIR_BUTTON_PROMPT);
  const handleBootComplete = useCallback(() => setBootDone(true), []);
  const {
    ripples: mainBtnRipples,
    isPressed: mainBtnPressed,
    triggerRipple: triggerMainBtnRipple,
    releaseRipple: releaseMainBtnRipple,
  } = useInkRipple();

  useEffect(() => {
    preloadVoices();
    const handleUnlockOnGesture = () => {
      unlockSpeechAudio({ audioOnly: true });
    };
    window.addEventListener('pointerdown', handleUnlockOnGesture, { passive: true });
    window.addEventListener('keydown', handleUnlockOnGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleUnlockOnGesture);
      window.removeEventListener('keydown', handleUnlockOnGesture);
    };
  }, []);

  const alertedRepairIdsRef = useRef<Set<string>>(new Set());

  const triggerIncomingRepairAlert = useCallback(
    (repair: RepairTicket) => {
      setIncomingAlert(repair);
      playAlertChime();
      if (voiceOn) {
        speakThai(`มีงานแจ้งซ่อมใหม่ ${repair.vehicleLabel} จากคุณ ${repair.customerName}`);
      }
      triggerChromeNotification(
        `แจ้งซ่อมใหม่: ${repair.vehicleLabel}`,
        `${repair.customerName} (${repair.phone}) · ${repair.issue}`,
        repair.id,
      );
    },
    [voiceOn],
  );

  const handleRepairCreated = useCallback(
    (repair: RepairTicket) => {
      const targetBranch = (repair.branchCode || 'main').toLowerCase();
      const matchesTechBranch =
        viewMode === 'technician' &&
        Boolean(techToken) &&
        targetBranch === branchCode.toLowerCase();
      const matchesAdmin = viewMode === 'admin' && Boolean(adminToken) && !isBranchMode;
      if (matchesAdmin || matchesTechBranch) {
        alertedRepairIdsRef.current.add(repair.id);
        triggerIncomingRepairAlert(repair);
      }
    },
    [adminToken, branchCode, isBranchMode, techToken, triggerIncomingRepairAlert, viewMode],
  );

  const {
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
    refresh,
  } = useRepairSocket({
    branchCode,
    onRepairCreated: handleRepairCreated,
  });

  const activeTicket = repairs.find((r) => r.id === activeTicketId) ?? null;
  const effectiveBranchCode =
    !shopInfo.isNotFound && shopInfo.branchCode ? shopInfo.branchCode : branchCode;

  const branchRepairs = repairs.filter(
    (r) => (r.branchCode || 'main').toLowerCase() === effectiveBranchCode.toLowerCase(),
  );
  const inQueueRepairs = branchRepairs.filter((r) => r.status !== 'completed');
  const inQueueCount = inQueueRepairs.length;
  const waitingAcceptCount = inQueueRepairs.filter((r) => r.status === 'pending').length;
  const activeRepairCount = inQueueCount - waitingAcceptCount;

  const personalHistoryTickets = historyTicketIds
    .map((id) => branchRepairs.find((r) => r.id === id))
    .filter((r): r is RepairTicket => Boolean(r));

  const resolvedRepairButtonPrompt =
    shopInfo.voiceRepairButtonPrompt?.trim() || DEFAULT_VOICE_REPAIR_BUTTON_PROMPT;
  const resolvedSelectItemPrompt =
    shopInfo.voiceSelectItemPrompt?.trim() || DEFAULT_VOICE_SELECT_ITEM_PROMPT;
  voiceRepairPromptRef.current = resolvedRepairButtonPrompt;

  useEffect(() => {
    setCoverImageError(false);
  }, [shopInfo.heroCoverImage]);

  useEffect(() => {
    if (!shopInfo.isNotFound) {
      syncBranchPwaMetadata(effectiveBranchCode, shopInfo.branchName);
    }
  }, [effectiveBranchCode, shopInfo.branchName, shopInfo.isNotFound]);

  useEffect(() => {
    if (!isLoading && activeTicketId && !activeTicket) {
      window.localStorage.removeItem(`${ACTIVE_TICKET_STORAGE_KEY}_${branchCode}`);
      setActiveTicketId(null);
      setShowStatusScreen(false);
    }
  }, [activeTicketId, branchCode, isLoading, activeTicket]);

  // Alert Technician/Admin about unaccepted pending jobs as soon as they enter the dashboard
  useEffect(() => {
    const inAdmin = viewMode === 'admin' && Boolean(adminToken) && !isBranchMode;
    const inTech = viewMode === 'technician' && Boolean(techToken);
    if (!inAdmin && !inTech) {
      alertedRepairIdsRef.current.clear();
      setIncomingAlert(null);
      return;
    }
    if (isLoading) return;

    const pendingInScope = repairs.filter(
      (r) =>
        r.status === 'pending' &&
        (inAdmin ||
          (r.branchCode || 'main').toLowerCase() === effectiveBranchCode.toLowerCase()),
    );
    const unalerted = pendingInScope.filter(
      (r) => !alertedRepairIdsRef.current.has(r.id),
    );
    if (unalerted.length > 0) {
      for (const item of pendingInScope) {
        alertedRepairIdsRef.current.add(item.id);
      }
      triggerIncomingRepairAlert(unalerted[0]);
    }
  }, [
    adminToken,
    branchCode,
    isBranchMode,
    isLoading,
    repairs,
    techToken,
    triggerIncomingRepairAlert,
    viewMode,
    effectiveBranchCode,
  ]);

  // 1.1 Arrival voice prompt after boot screen finishes: "กรุณากดปุ่ม เพื่อแจ้งซ่อม" (1-2 times max)
  useEffect(() => {
    if (
      !bootDone ||
      !voiceOn ||
      viewMode !== 'customer' ||
      showStatusScreen ||
      vehicleModalOpen ||
      selectedVehicle ||
      shopInfo.isExpired ||
      shopInfo.isNotFound
    ) {
      return;
    }
    if (arrivalVoiceCountRef.current >= 2) {
      return;
    }

    let cancelled = false;
    let reminderTimer: number | null = null;
    let gestureAttached = false;

    const detachGestureFallback = () => {
      if (!gestureAttached) return;
      gestureAttached = false;
      window.removeEventListener('click', handleFirstGesture, true);
    };

    const handleFirstGesture = (e: MouseEvent) => {
      detachGestureFallback();
      if (cancelled || arrivalVoiceCountRef.current >= 2) return;
      const target = e.target as HTMLElement | null;
      if (
        target?.closest('button[aria-label="กดเพื่อแจ้งซ่อม"]') ||
        target?.closest('button[data-voice-toggle="true"]')
      ) {
        return;
      }
      if (arrivalVoiceCountRef.current === 0) {
        unlockSpeechAudio();
        speakArrival();
      }
    };

    const attachGestureFallback = () => {
      if (gestureAttached || cancelled) return;
      gestureAttached = true;
      window.addEventListener('click', handleFirstGesture, { once: true, capture: true });
    };

    const speakArrival = () => {
      if (cancelled || arrivalVoiceCountRef.current >= 2) return;
      speakThai(voiceRepairPromptRef.current, {
        onStart: () => {
          if (cancelled) return;
          detachGestureFallback();
          arrivalVoiceCountRef.current += 1;
          if (arrivalVoiceCountRef.current === 1 && reminderTimer === null) {
            reminderTimer = window.setTimeout(() => {
              if (!cancelled && arrivalVoiceCountRef.current < 2) {
                speakArrival();
              }
            }, 5200);
          }
        },
        onBlocked: () => {
          if (cancelled) return;
          attachGestureFallback();
        },
      });
    };

    // Attempt automatic playback immediately when boot finishes
    speakArrival();

    return () => {
      cancelled = true;
      if (reminderTimer !== null) {
        window.clearTimeout(reminderTimer);
      }
      detachGestureFallback();
    };
  }, [
    bootDone,
    voiceOn,
    viewMode,
    showStatusScreen,
    vehicleModalOpen,
    selectedVehicle,
    shopInfo.isExpired,
    shopInfo.isNotFound,
  ]);

  const handleToggleVoice = () => {
    const next = !voiceOn;
    setVoiceOn(next);
    setVoiceEnabled(next);
    if (next) {
      unlockSpeechAudio({ audioOnly: true });
      if (
        viewMode === 'customer' &&
        !showStatusScreen &&
        !vehicleModalOpen &&
        !selectedVehicle &&
        arrivalVoiceCountRef.current === 0
      ) {
        speakThai(resolvedRepairButtonPrompt, {
          onStart: () => {
            arrivalVoiceCountRef.current = 1;
          },
        });
      }
    }
  };

  // 1.2 Open Vehicle / Category Selector -> speak custom prompt
  const handleOpenVehicleModal = () => {
    arrivalVoiceCountRef.current = 2; // Stop arrival reminders once user interacts
    unlockSpeechAudio({ audioOnly: true });
    setVehicleModalOpen(true);
    speakThai(resolvedSelectItemPrompt);
  };

  // 1.2 & 1.3 Select Vehicle / Job Type -> speak chosen type + details instruction
  const handleSelectVehicle = (vehicle: VehicleOption) => {
    setSelectedVehicle(vehicle);
    speakThai(`ท่านได้เลือก ${vehicle.label}`);
    speakThai('โปรดกรอกรายละเอียด เสร็จแล้ว กดปุ่มแจ้งซ่อมที่ด้านล่าง', { queue: true });
  };

  // 1.4 Submit Repair -> speak technician thank-you message
  const handleCreateRepairSubmit = async (payload: CreateRepairPayload) => {
    const created = await createRepair(payload);
    window.localStorage.setItem(`${ACTIVE_TICKET_STORAGE_KEY}_${branchCode}`, created.id);
    setActiveTicketId(created.id);
    setHistoryTicketIds((prev) => {
      const next = [created.id, ...prev.filter((id) => id !== created.id)].slice(0, 50);
      try {
        window.localStorage.setItem(
          `${HISTORY_TICKETS_STORAGE_KEY}_${branchCode}`,
          JSON.stringify(next),
        );
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
    setSelectedVehicle(null);
    setVehicleModalOpen(false);
    setShowStatusScreen(true);

    const techName = shopInfo.technicianName || 'สมชาย';
    speakThai(`ช่าง${techName} ขอบคุณคับ จะรีบติดต่อกลับโดยเร็ว`);
  };

  const handleOpenHistoryTicket = (ticketId: string) => {
    window.localStorage.setItem(`${ACTIVE_TICKET_STORAGE_KEY}_${branchCode}`, ticketId);
    setActiveTicketId(ticketId);
    setShowStatusScreen(true);
  };

  const handleOpenTechnician = () => {
    stopSpeaking();
    if (techToken) {
      setViewMode('technician');
    } else {
      setAuthModalMode('technician');
    }
  };

  const handleOpenAdmin = () => {
    if (isBranchMode) return;
    stopSpeaking();
    if (adminToken) {
      setViewMode('admin');
    } else {
      setAuthModalMode('admin');
    }
  };

  // Expired / Invalid Branch Screen (after boot animation completes)
  if (bootDone && isBranchMode && (shopInfo.isExpired || shopInfo.isNotFound)) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-[#F6F8FB] px-6 text-center">
        <div className="max-w-md w-full bg-white rounded-3xl border border-rose-200 shadow-lg p-7 space-y-4">
          <div className="w-14 h-14 mx-auto rounded-full bg-rose-100 text-rose-600 flex items-center justify-center">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">
            {shopInfo.isNotFound ? 'ไม่พบลิงก์สาขานี้' : 'ลิงก์สาขาหมดอายุการใช้งาน'}
          </h1>
          <p className="text-sm text-slate-600">
            {shopInfo.isNotFound
              ? 'กรุณาตรวจสอบลิงก์สาขากับผู้ดูแลระบบ (Admin) อีกครั้ง'
              : `ลิงก์สำหรับ "${shopInfo.branchName}" (${shopInfo.branchCode}) หมดอายุแล้ว กรุณาติดต่อ Admin เพื่อต่ออายุลิงก์`}
          </p>
          <p className="text-xs text-slate-400 font-mono-tabular">{APP_VERSION}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#F6F8FB] text-slate-900">
      <AnimatePresence>
        {!bootDone && <BootScreen onComplete={handleBootComplete} />}
      </AnimatePresence>
      {/* Clean Single-Row Header */}
      <header className="sticky top-0 z-30 h-14 bg-white/85 backdrop-blur-md border-b border-slate-200/80 px-2.5 sm:px-6 flex items-center justify-between gap-1.5 sm:gap-2">
        <RippleButton
          onClick={() => {
            setViewMode('customer');
            setShowStatusScreen(false);
          }}
          className="min-w-0 shrink-0 rounded-lg px-1 py-1 text-sm sm:text-lg font-bold tracking-tight text-slate-900 flex items-center gap-1.5 sm:gap-2"
        >
          <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-br from-sky-500 to-blue-700 text-white flex items-center justify-center shadow-sm shrink-0">
            <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-amber-300 text-amber-300" />
          </span>
          <span className="truncate max-w-[96px] sm:max-w-none whitespace-nowrap">
            {isBranchMode ? shopInfo.branchName : APP_NAME}
          </span>
        </RippleButton>

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {viewMode === 'customer' && activeTicket && !showStatusScreen && (
            <RippleButton
              onClick={() => setShowStatusScreen(true)}
              className="px-2 sm:px-3 py-1.5 min-h-[36px] rounded-lg bg-sky-50 text-sky-700 border border-sky-200 text-[11px] sm:text-xs font-semibold hover:bg-sky-100 transition-colors whitespace-nowrap"
            >
              สถานะ<span className="hidden sm:inline"> {activeTicket.code}</span>
            </RippleButton>
          )}

          <RippleButton
            data-voice-toggle="true"
            onClick={handleToggleVoice}
            aria-label={voiceOn ? 'ปิดเสียงพูด' : 'เปิดเสียงพูด'}
            title={voiceOn ? 'เสียงแนะนำเปิดอยู่' : 'เสียงแนะนำปิดอยู่'}
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          >
            {voiceOn ? <Volume2 className="w-4 h-4 text-sky-600" /> : <VolumeX className="w-4 h-4" />}
          </RippleButton>

          <RippleButton
            rippleTone={viewMode === 'technician' ? 'light' : 'brand'}
            onClick={() => {
              if (viewMode === 'technician') {
                setViewMode('customer');
              } else {
                handleOpenTechnician();
              }
            }}
            className={`px-2 sm:px-3 py-1.5 min-h-[36px] rounded-lg text-[11px] sm:text-xs font-semibold transition-colors inline-flex items-center gap-1 whitespace-nowrap ${
              viewMode === 'technician'
                ? 'bg-sky-600 text-white hover:bg-sky-700'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            {viewMode === 'technician' ? 'หน้าลูกค้า' : 'สำหรับช่าง'}
          </RippleButton>

          {/* Admin button is strictly hidden on Branch Links */}
          {!isBranchMode && (
            <RippleButton
              rippleTone={viewMode === 'admin' ? 'light' : 'brand'}
              onClick={() => {
                if (viewMode === 'admin') {
                  setViewMode('customer');
                } else {
                  handleOpenAdmin();
                }
              }}
              className={`px-2 sm:px-3 py-1.5 min-h-[36px] rounded-lg text-[11px] sm:text-xs font-semibold transition-colors inline-flex items-center gap-1 whitespace-nowrap ${
                viewMode === 'admin'
                  ? 'bg-slate-900 text-white hover:bg-slate-800'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              {viewMode === 'admin' ? 'หน้าลูกค้า' : 'Admin'}
            </RippleButton>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col">
        {viewMode === 'admin' && adminToken && !isBranchMode ? (
          <AdminDashboard
            role="admin"
            adminToken={adminToken}
            techToken={techToken}
            shopInfo={shopInfo}
            repairs={repairs}
            isLoading={isLoading}
            isConnected={isConnected}
            isServerMode={isServerMode}
            incomingAlert={incomingAlert}
            onDismissAlert={() => setIncomingAlert(null)}
            onRefresh={refresh}
            onShopInfoUpdated={setShopInfo}
            onUpdateRepair={updateRepair}
            onDeleteRepair={deleteRepair}
            onClearRepairs={clearRepairs}
            onLogout={() => {
              setAdminToken(null);
              setViewMode('customer');
            }}
          />
        ) : viewMode === 'technician' && techToken ? (
          <AdminDashboard
            role="technician"
            adminToken={null}
            techToken={techToken}
            shopInfo={shopInfo}
            repairs={repairs}
            isLoading={isLoading}
            isConnected={isConnected}
            isServerMode={isServerMode}
            incomingAlert={incomingAlert}
            onDismissAlert={() => setIncomingAlert(null)}
            onRefresh={refresh}
            onShopInfoUpdated={setShopInfo}
            onUpdateRepair={updateRepair}
            onDeleteRepair={deleteRepair}
            onClearRepairs={clearRepairs}
            onLogout={() => {
              setTechToken(null);
              setViewMode('customer');
            }}
          />
        ) : showStatusScreen && activeTicket ? (
          <ActiveTicketStatus
            ticket={activeTicket}
            branchRepairs={branchRepairs}
            shopInfo={shopInfo}
            isConnected={isConnected}
            onNewRequest={handleOpenVehicleModal}
            onBackHome={() => setShowStatusScreen(false)}
          />
        ) : (
          /* Customer Home: Cover Banner (Top) + Repair Hero + Queue Status & History (Bottom) */
          <div className="flex-1 flex flex-col items-center justify-between px-4 sm:px-6 py-3 sm:py-6 text-center gap-3">
            {/* Top Cover Image spanning appropriate full width */}
            {!coverImageError ? (
              <div className="w-full max-w-xl rounded-2xl overflow-hidden bg-white border border-slate-200/90 shadow-xs p-1.5 sm:p-2.5">
                <img
                  src={shopInfo.heroCoverImage?.trim() || DEFAULT_COVER_IMAGE_URL}
                  alt={
                    isBranchMode
                      ? `${shopInfo.branchName} ศูนย์รับแจ้งซ่อม`
                      : `${APP_NAME} ช่างหน่อยชุมแพ รับซ่อมรถไฟฟ้า นอกสถานที่`
                  }
                  referrerPolicy="no-referrer"
                  onError={() => setCoverImageError(true)}
                  className="w-full h-auto max-h-[24dvh] sm:max-h-[230px] object-contain mx-auto block"
                />
              </div>
            ) : (
              <div />
            )}

            <div className="flex flex-col items-center w-full max-w-lg my-1 sm:my-2">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight leading-snug text-balance whitespace-pre-line">
                {shopInfo.heroTitle?.trim() ||
                  (isBranchMode
                    ? `ศูนย์รับแจ้งซ่อม\n${shopInfo.branchName}`
                    : 'ศูนย์รับแจ้งซ่อม\nรถไฟฟ้า ประจำ อ.ชุมแพ')}
              </h1>

              <div className="my-4 sm:my-6">
                <div className="btn-3d-outer p-3 sm:p-4 rounded-full inline-flex items-center justify-center">
                  <button
                    type="button"
                    data-pressed={mainBtnPressed ? 'true' : undefined}
                    onPointerDown={triggerMainBtnRipple}
                    onPointerUp={releaseMainBtnRipple}
                    onPointerLeave={releaseMainBtnRipple}
                    onPointerCancel={releaseMainBtnRipple}
                    onClick={handleOpenVehicleModal}
                    aria-label="กดเพื่อแจ้งซ่อม"
                    className="btn-3d-core relative overflow-hidden w-44 h-44 sm:w-56 sm:h-56 rounded-full flex flex-col items-center justify-center text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-sky-300"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 w-24 h-6 rounded-full bg-white/30 blur-[2px]"
                    />

                    <div className="relative flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white/15 border border-white/30 shadow-inner mb-2.5">
                      <Wrench className="w-8 h-8 sm:w-10 sm:h-10 text-white drop-shadow" strokeWidth={2.2} />
                      <Zap
                        className="w-5 h-5 sm:w-6 sm:h-6 text-amber-300 fill-amber-300 absolute -right-1 -bottom-1 drop-shadow"
                        strokeWidth={2}
                      />
                    </div>

                    <span className="text-lg sm:text-2xl font-bold tracking-tight drop-shadow-sm px-3 leading-tight">
                      กดเพื่อแจ้งซ่อม
                    </span>

                    <RippleLayer ripples={mainBtnRipples} tone="light" />
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom Bars: Real-time Queue Status + Personal Repair History + Version Footer */}
            <div className="w-full max-w-md space-y-2.5">
              {/* Real-time Queue Status Bar */}
              <div
                aria-live="polite"
                className="w-full rounded-2xl bg-white border border-slate-200/90 shadow-xs px-3.5 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-3 text-left"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      isLoading
                        ? 'bg-slate-100 text-slate-500'
                        : inQueueCount === 0
                          ? 'bg-emerald-50 text-emerald-600'
                          : inQueueCount >= 4
                            ? 'bg-amber-50 text-amber-600'
                            : 'bg-sky-50 text-sky-600'
                    }`}
                  >
                    {!isLoading && inQueueCount === 0 ? (
                      <CheckCircle2 className="w-4.5 h-4.5" />
                    ) : (
                      <Clock className="w-4.5 h-4.5" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-semibold text-slate-900 leading-tight">
                      จำนวนคิวในคิว
                    </p>
                    <p className="text-[11px] sm:text-xs text-slate-500 truncate mt-0.5">
                      {isLoading
                        ? 'กำลังตรวจสอบคิวล่าสุด...'
                        : inQueueCount === 0
                          ? 'คิวว่าง · แจ้งซ่อมได้ทันที'
                          : `รอรับงาน ${waitingAcceptCount} คัน · กำลังดำเนินการ ${activeRepairCount} คัน`}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0 pl-2 border-l border-slate-100">
                  <span
                    className={`text-base sm:text-lg font-bold font-mono-tabular whitespace-nowrap ${
                      isLoading
                        ? 'text-slate-400'
                        : inQueueCount === 0
                          ? 'text-emerald-700'
                          : inQueueCount >= 4
                            ? 'text-amber-700'
                            : 'text-sky-700'
                    }`}
                  >
                    {isLoading ? '...' : `${inQueueCount} คัน`}
                  </span>
                </div>
              </div>
              <section
                aria-label="ประวัติส่วนตัว"
                className="w-full rounded-2xl bg-white border border-slate-200/90 shadow-xs text-left overflow-hidden"
              >
                <RippleButton
                  onClick={() => setHistoryExpanded((prev) => !prev)}
                  aria-expanded={historyExpanded}
                  className="w-full min-h-[52px] px-3.5 sm:px-4 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50/80 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                      <History className="w-4.5 h-4.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-slate-900 leading-tight">
                        ประวัติส่วนตัว
                      </p>
                      <p className="text-[11px] sm:text-xs text-slate-500 truncate mt-0.5">
                        {isLoading
                          ? 'กำลังโหลดประวัติการซ่อม...'
                          : personalHistoryTickets.length === 0
                            ? 'ยังไม่มีประวัติแจ้งซ่อมในอุปกรณ์นี้'
                            : `แตะเพื่อดูรายการแจ้งซ่อมย้อนหลังของคุณ`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 pl-2 border-l border-slate-100">
                    <span className="text-xs sm:text-sm font-bold font-mono-tabular text-slate-700 whitespace-nowrap">
                      {isLoading ? '...' : `${personalHistoryTickets.length} รายการ`}
                    </span>
                    {historyExpanded ? (
                      <ChevronUp className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                </RippleButton>

                {historyExpanded && (
                  <div className="border-t border-slate-100 bg-slate-50/40 max-h-64 overflow-y-auto divide-y divide-slate-100">
                    {personalHistoryTickets.length === 0 ? (
                      <div className="px-4 py-4 text-center text-xs text-slate-500">
                        เมื่อคุณกดแจ้งซ่อม ระบบจะบันทึกประวัติการซ่อมไว้ที่อุปกรณ์นี้ให้อัตโนมัติ
                      </div>
                    ) : (
                      personalHistoryTickets.map((item) => {
                        const statusMeta = REPAIR_STATUS_STEPS.find((s) => s.id === item.status);
                        const vehicleMeta = resolveServiceOption(
                          item.vehicleType,
                          shopInfo.serviceTypes,
                          item.vehicleLabel,
                        );
                        const isDone = item.status === 'completed';
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleOpenHistoryTicket(item.id)}
                            className="w-full min-h-[58px] px-3.5 sm:px-4 py-2.5 flex items-center justify-between gap-2.5 text-left hover:bg-sky-50/60 active:bg-sky-100/60 transition-colors"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <ServiceIconThumb
                                iconKey={vehicleMeta.iconKey}
                                imageUrl={vehicleMeta.imageUrl}
                                label={item.vehicleLabel}
                                size="xs"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                                  <span className="font-mono-tabular">{item.code}</span>
                                  <span aria-hidden="true" className="text-slate-300">
                                    ·
                                  </span>
                                  <span className="truncate">{item.vehicleLabel}</span>
                                </div>
                                <p className="text-[11px] text-slate-600 truncate mt-0.5">
                                  {item.issue}
                                </p>
                                <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-0.5 font-mono-tabular">
                                  <span>{formatThaiDateTime(item.createdAt)}</span>
                                  <span aria-hidden="true">·</span>
                                  <span
                                    className={`font-sans font-semibold ${
                                      isDone ? 'text-emerald-700' : 'text-sky-700'
                                    }`}
                                  >
                                    {statusMeta?.shortLabel || item.status}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </section>

              {/* Phone Home-Screen Shortcut Install Bar */}
              <PWAInstallButton
                branchCode={effectiveBranchCode}
                branchName={shopInfo.branchName}
              />

              {/* Program Version displayed cleanly on Main Screen */}
              <footer className="text-[11px] sm:text-xs text-slate-400 font-mono-tabular break-words text-center">
                {APP_NAME} · {shopInfo.branchName} · เวอร์ชัน {APP_VERSION}
              </footer>
            </div>
          </div>
        )}
      </main>

      {/* Popup 1: Vehicle / Job Type Selector */}
      <AnimatePresence>
        {vehicleModalOpen && !selectedVehicle && (
          <VehicleSelectorModal
            serviceTypes={getActiveCustomerServiceTypes(shopInfo.serviceTypes)}
            onSelect={handleSelectVehicle}
            onClose={() => setVehicleModalOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Popup 2: Repair Details + Pin + Yellow/Blue Electric Cable Button */}
      <AnimatePresence>
        {selectedVehicle && (
          <RepairDetailsModal
            vehicle={selectedVehicle}
            onBack={() => setSelectedVehicle(null)}
            onClose={() => {
              setSelectedVehicle(null);
              setVehicleModalOpen(false);
            }}
            onSubmit={handleCreateRepairSubmit}
          />
        )}
      </AnimatePresence>

      {/* Login Gate Modal for Technician or Admin */}
      <AnimatePresence>
        {authModalMode && (
          <AuthGateModal
            mode={authModalMode}
            branchCode={branchCode}
            branchName={shopInfo.branchName}
            onSuccessAdmin={(token) => {
              setAdminToken(token);
              setAuthModalMode(null);
              setViewMode('admin');
              void refresh();
            }}
            onSuccessTechnician={(token, updatedShop) => {
              setTechToken(token);
              setShopInfo(updatedShop);
              setAuthModalMode(null);
              setViewMode('technician');
              void refresh();
            }}
            onClose={() => setAuthModalMode(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
