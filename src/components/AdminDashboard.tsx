import {
  AlertTriangle,
  Bell,
  BellRing,
  CheckCircle2,
  ExternalLink,
  FileArchive,
  FileSpreadsheet,
  LayoutGrid,
  Link2,
  Loader2,
  LogOut,
  MapPin,
  Phone,
  RefreshCw,
  Save,
  Settings,
  Trash2,
  UserCog,
  Volume2,
  Wrench,
  X,
} from 'lucide-react';
import { useState } from 'react';
import defaultTechAvatar from '../assets/images/tech_profile_avatar_1796963391458.jpg';
import { getActiveCustomerServiceTypes, resolveServiceOption } from '../constants/vehicles';
import {
  REPAIR_STATUS_STEPS,
  type PublicShopInfo,
  type RepairStatus,
  type RepairTicket,
} from '../types/repair';
import {
  formatThaiDateTime,
  getChromeNotificationState,
  playAlertChime,
  requestChromeNotificationPermission,
  triggerChromeNotification,
} from '../utils/notifications';
import { BranchManagerPanel } from './BranchManagerPanel';
import { ExcelHistoryTable } from './ExcelHistoryTable';
import { LineNotificationPanel } from './LineNotificationPanel';
import { ServiceIconThumb } from './ServiceIcon';
import { ServiceTypesManagerPanel } from './ServiceTypesManagerPanel';
import { SourceExportPanel } from './SourceExportPanel';
import { Status3DIcon } from './Status3DIcon';
import { TechnicianSettingsPanel } from './TechnicianSettingsPanel';

interface AdminDashboardProps {
  role: 'technician' | 'admin';
  adminToken: string | null;
  techToken: string | null;
  shopInfo: PublicShopInfo;
  repairs: RepairTicket[];
  isLoading: boolean;
  isConnected: boolean;
  isServerMode: boolean | null;
  incomingAlert: RepairTicket | null;
  onDismissAlert: () => void;
  onRefresh?: () => Promise<{ total: number; recovered: number } | void>;
  onShopInfoUpdated: (shop: PublicShopInfo) => void;
  onUpdateRepair: (
    id: string,
    payload: { status?: RepairStatus; technicianNote?: string; estimatedCost?: string },
    authHeaders: Record<string, string>,
  ) => Promise<RepairTicket>;
  onDeleteRepair: (id: string, authHeaders: Record<string, string>) => Promise<void>;
  onClearRepairs?: (ids: string[]) => Promise<number>;
  onLogout: () => void;
}

export function AdminDashboard({
  role,
  adminToken,
  techToken,
  shopInfo,
  repairs,
  isLoading,
  isConnected,
  isServerMode,
  incomingAlert,
  onDismissAlert,
  onRefresh,
  onShopInfoUpdated,
  onUpdateRepair,
  onDeleteRepair,
  onClearRepairs,
  onLogout,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'jobs' | 'excel' | 'settings' | 'branches' | 'source'>('jobs');
  const [settingsSection, setSettingsSection] = useState<'all' | 'services' | 'profile' | 'line' | 'source'>('all');
  const [chromePerm, setChromePerm] = useState<NotificationPermission | 'unsupported'>(() =>
    getChromeNotificationState(),
  );
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [costDrafts, setCostDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [confirmDeleteTicket, setConfirmDeleteTicket] = useState<RepairTicket | null>(null);
  const [deletingTicketId, setDeletingTicketId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string>('');

  const authHeaders: Record<string, string> = {};
  if (role === 'admin' && adminToken) {
    authHeaders['x-admin-token'] = adminToken;
  } else if (techToken) {
    authHeaders['x-tech-token'] = techToken;
  }

  // Technicians only see repairs for their own branch; Admin sees all branches
  const scopedRepairs =
    role === 'admin'
      ? repairs
      : repairs.filter(
          (r) => (r.branchCode || 'main').toLowerCase() === (shopInfo.branchCode || 'main').toLowerCase(),
        );

  const activeJobs = scopedRepairs.filter((r) => r.status !== 'completed');
  const completedCount = scopedRepairs.filter((r) => r.status === 'completed').length;

  const handleEnableChromeNotifications = async () => {
    const perm = await requestChromeNotificationPermission();
    setChromePerm(perm);
    if (perm === 'granted') {
      playAlertChime();
      triggerChromeNotification(
        'เปิดแจ้งเตือน EV Care สำเร็จ',
        'เมื่อลูกค้าแจ้งซ่อมเข้ามา ระบบจะเด้งแจ้งเตือนผ่าน Google Chrome ทันที',
      );
      setToastMsg('เปิดการแจ้งเตือนผ่าน Google Chrome เรียบร้อยแล้ว');
      window.setTimeout(() => setToastMsg(''), 3500);
    } else if (perm === 'denied') {
      setToastMsg('เบราว์เซอร์บล็อกการแจ้งเตือน กรุณาอนุญาต Notification ในตั้งค่า Chrome');
      window.setTimeout(() => setToastMsg(''), 4500);
    }
  };

  const handleTestNotification = () => {
    playAlertChime();
    const sent = triggerChromeNotification(
      'ทดสอบแจ้งเตือนซ่อมรถไฟฟ้า',
      'ระบบแจ้งเตือนผ่าน Google Chrome พร้อมทำงานแล้ว',
    );
    setToastMsg(
      sent
        ? 'ส่งการแจ้งเตือนทดสอบไปยัง Chrome แล้ว'
        : 'กรุณากดเปิดสิทธิ์แจ้งเตือน Chrome ก่อนทดสอบ',
    );
    window.setTimeout(() => setToastMsg(''), 3000);
  };

  const handleQuickStatusClick = async (ticket: RepairTicket, nextStatus: RepairStatus) => {
    setSavingId(ticket.id);
    try {
      await onUpdateRepair(
        ticket.id,
        {
          status: nextStatus,
          technicianNote: noteDrafts[ticket.id] ?? ticket.technicianNote,
          estimatedCost: costDrafts[ticket.id] ?? ticket.estimatedCost,
        },
        authHeaders,
      );
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveDetails = async (ticket: RepairTicket) => {
    setSavingId(ticket.id);
    try {
      await onUpdateRepair(
        ticket.id,
        {
          technicianNote: noteDrafts[ticket.id] ?? ticket.technicianNote,
          estimatedCost: costDrafts[ticket.id] ?? ticket.estimatedCost,
        },
        authHeaders,
      );
      setToastMsg(`บันทึกข้อมูล ${ticket.code} เรียบร้อย`);
      window.setTimeout(() => setToastMsg(''), 2500);
    } finally {
      setSavingId(null);
    }
  };

  const handleConfirmClearRepairs = async () => {
    if (!onClearRepairs || scopedRepairs.length === 0 || clearing) return;
    setClearing(true);
    try {
      const targetIds = scopedRepairs.map((r) => r.id);
      const count = await onClearRepairs(targetIds);
      if (incomingAlert && targetIds.includes(incomingAlert.id)) {
        onDismissAlert();
      }
      setNoteDrafts({});
      setCostDrafts({});
      setClearModalOpen(false);
      setToastMsg(`ล้างข้อมูลแจ้งซ่อมเรียบร้อยแล้ว (${count} รายการ)`);
      window.setTimeout(() => setToastMsg(''), 3500);
    } catch (err) {
      setClearModalOpen(false);
      setToastMsg(err instanceof Error ? err.message : 'ไม่สามารถล้างข้อมูลได้ กรุณาลองใหม่');
      window.setTimeout(() => setToastMsg(''), 4000);
    } finally {
      setClearing(false);
    }
  };

  const handleConfirmDeleteSingleTicket = async () => {
    if (!confirmDeleteTicket || deletingTicketId) return;
    const target = confirmDeleteTicket;
    setDeletingTicketId(target.id);
    try {
      await onDeleteRepair(target.id, authHeaders);
      if (incomingAlert && incomingAlert.id === target.id) {
        onDismissAlert();
      }
      setNoteDrafts((prev) => {
        const next = { ...prev };
        delete next[target.id];
        return next;
      });
      setCostDrafts((prev) => {
        const next = { ...prev };
        delete next[target.id];
        return next;
      });
      setConfirmDeleteTicket(null);
      setToastMsg(`ลบคิวงาน ${target.code} เรียบร้อยแล้ว`);
      window.setTimeout(() => setToastMsg(''), 3500);
    } catch (err) {
      setConfirmDeleteTicket(null);
      setToastMsg(err instanceof Error ? err.message : 'ไม่สามารถลบคิวงานได้ กรุณาลองใหม่');
      window.setTimeout(() => setToastMsg(''), 4000);
    } finally {
      setDeletingTicketId(null);
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">
      {/* Real-time Incoming Repair Popup Alert */}
      {incomingAlert && (
        <div
          role="alert"
          className="rounded-2xl border-2 border-amber-400 bg-amber-50 shadow-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-amber-400 to-sky-500 text-white flex items-center justify-center shrink-0 shadow">
              <BellRing className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">
                มีรายการแจ้งซ่อมใหม่เข้าด่วน · {incomingAlert.vehicleLabel} ({incomingAlert.branchName})
              </p>
              <p className="text-xs sm:text-sm text-slate-700 mt-0.5">
                คุณ{incomingAlert.customerName} ({incomingAlert.phone}) — {incomingAlert.issue}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <button
              type="button"
              onClick={() => {
                void handleQuickStatusClick(incomingAlert, 'accepted');
                onDismissAlert();
              }}
              className="px-3.5 py-2 min-h-[40px] rounded-xl bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 transition-colors whitespace-nowrap"
            >
              กดรับงานทันที
            </button>
            <button
              type="button"
              onClick={onDismissAlert}
              aria-label="ปิดการแจ้งเตือน"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-amber-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Warning when running on static hosting (e.g. Vercel without Node backend or Cloud DB) */}
      {isServerMode === false && (
        <div
          role="alert"
          className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3 text-left shadow-xs"
        >
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs sm:text-sm text-amber-950">
            <p className="font-bold">
              โหมดเฉพาะอุปกรณ์นี้ (ไม่พบเซิร์ฟเวอร์กลางหรือฐานข้อมูลคลาวด์)
            </p>
            <p className="text-amber-900 leading-relaxed">
              ลิงก์ที่โฮสต์แบบไฟล์นิ่ง (เช่น Vercel) ไม่ได้รัน Node Server (`server.ts`) ทำให้ข้อมูลที่ลูกค้าแจ้งซ่อมจากมือถือเครื่องอื่นจะไม่ถูกส่งมาแสดงในหน้าช่างหรือ Admin — หากต้องการใช้งานข้ามเครื่องจริง กรุณาเปิดผ่านโฮสต์ที่รัน Node.js (`npm run start` เช่น Shared App URL, Render, Railway) หรือเชื่อมต่อฐานข้อมูลกลาง Firebase Firestore
            </p>
          </div>
        </div>
      )}

      {/* Control Top Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-slate-900">
              {role === 'admin'
                ? 'ศูนย์ควบคุม Admin (ผู้ดูแลระบบสูงสุด)'
                : `หน้าสำหรับช่าง · ${shopInfo.branchName}`}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
              <span
                className={
                  isServerMode === false
                    ? 'text-amber-700 font-semibold'
                    : isConnected
                      ? 'text-emerald-700 font-medium'
                      : 'text-slate-500'
                }
              >
                {isServerMode === false
                  ? 'โหมดจำลองในเครื่องนี้'
                  : isConnected
                    ? 'เชื่อมต่อคลาวด์เรียลไทม์ (Firebase)'
                    : 'กำลังเชื่อมต่อฐานข้อมูลคลาวด์...'}
              </span>
              <span aria-hidden="true">·</span>
              <span>ช่าง{shopInfo.technicianName}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">งานค้างดำเนินการ {activeJobs.length} งาน</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">ซ่อมเสร็จแล้ว {completedCount} งาน</span>
            </div>
          </div>

          {role === 'technician' && (
            <button
              type="button"
              onClick={() => {
                setActiveTab('settings');
                setSettingsSection('profile');
              }}
              title="แตะเพื่อแก้ไขหน้าปก ชื่อศูนย์ และรูปโปรไฟล์"
              aria-label={`โปรไฟล์ช่าง${shopInfo.technicianName}`}
              className="flex items-center gap-2.5 pl-2 pr-1.5 py-1 rounded-2xl hover:bg-slate-50 transition-colors shrink-0 text-right group"
            >
              <div className="hidden sm:block leading-tight">
                <p className="text-xs font-bold text-slate-900 group-hover:text-sky-700 transition-colors">
                  ช่าง{shopInfo.technicianName}
                </p>
                <p className="text-[11px] text-slate-500">แตะเพื่อแก้ไขรูป</p>
              </div>
              <div className="relative shrink-0">
                <img
                  src={shopInfo.technicianAvatar || defaultTechAvatar}
                  alt={`รูปโปรไฟล์ช่าง${shopInfo.technicianName}`}
                  className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover border-2 border-sky-200 bg-slate-50 shadow-sm"
                />
                <span
                  aria-hidden="true"
                  className="w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white absolute right-0 bottom-0"
                />
              </div>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onRefresh && (
            <button
              type="button"
              disabled={refreshing}
              onClick={async () => {
                setRefreshing(true);
                try {
                  const res = await onRefresh();
                  if (res && typeof res.total === 'number') {
                    if (res.recovered > 0) {
                      setToastMsg(
                        `ดึงข้อมูลล่าสุดจากคลาวด์แล้ว: พบ ${res.total} รายการ (ซิงก์งานเก่าจากอุปกรณ์นี้ ${res.recovered} รายการ)`,
                      );
                    } else if (res.total === 0) {
                      setToastMsg('ดึงข้อมูลล่าสุดจากคลาวด์แล้ว: ยังไม่มีรายการแจ้งซ่อมจากฝั่งลูกค้าในฐานข้อมูล');
                    } else {
                      setToastMsg(`ดึงข้อมูลล่าสุดจากคลาวด์แล้ว: พบ ${res.total} รายการ`);
                    }
                  } else {
                    setToastMsg('อัปเดตรายการงานล่าสุดแล้ว');
                  }
                  window.setTimeout(() => setToastMsg(''), 4000);
                } finally {
                  setRefreshing(false);
                }
              }}
              className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              ดึงข้อมูลล่าสุด
            </button>
          )}
          {onClearRepairs && (
            <button
              type="button"
              disabled={scopedRepairs.length === 0 || clearing}
              onClick={() => setClearModalOpen(true)}
              className="min-h-[40px] px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              ล้างข้อมูล ({scopedRepairs.length})
            </button>
          )}
          {chromePerm === 'granted' ? (
            <button
              type="button"
              onClick={handleTestNotification}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-semibold hover:bg-emerald-100 transition-colors whitespace-nowrap"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              แจ้งเตือน Chrome เปิดอยู่ · ทดสอบ
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleEnableChromeNotifications()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <Bell className="w-4 h-4" />
              เปิดแจ้งเตือน Google Chrome
            </button>
          )}
          <button
            type="button"
            onClick={playAlertChime}
            aria-label="ทดสอบเสียงเตือน"
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            title="ทดสอบเสียงเตือน"
          >
            <Volume2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            ออกจากระบบ
          </button>
        </div>
      </div>

      {toastMsg && (
        <div className="rounded-xl bg-slate-900 text-white text-xs font-medium px-4 py-2.5 shadow">
          {toastMsg}
        </div>
      )}

      {/* Segmented Section Tabs with Clean Aligned Icons */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 p-1.5 bg-slate-200/70 rounded-2xl w-full sm:w-fit max-w-full">
        <button
          type="button"
          onClick={() => setActiveTab('jobs')}
          className={`px-3 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
            activeTab === 'jobs'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Wrench className="w-4 h-4 text-sky-600 shrink-0" />
          <span className="truncate">อัปเดตงาน 3 มิติ ({scopedRepairs.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('excel')}
          className={`px-3 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
            activeTab === 'excel'
              ? 'bg-white text-[#15803D] shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4 text-[#15803D] shrink-0" />
          <span className="truncate">ตารางลูกค้า (Excel)</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          className={`px-3 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
            activeTab === 'settings'
              ? 'bg-white text-sky-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Settings className="w-4 h-4 text-sky-600 shrink-0" />
          <span className="truncate">{role === 'admin' ? 'ตั้งค่า Admin & ช่าง' : 'ตั้งค่าช่าง'}</span>
        </button>
        {role === 'admin' && adminToken && (
          <>
            <button
              type="button"
              onClick={() => setActiveTab('branches')}
              className={`px-3 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                activeTab === 'branches'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Link2 className="w-4 h-4 text-indigo-600 shrink-0" />
              <span className="truncate">สร้างลิงก์สาขา</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('source')}
              className={`col-span-2 sm:col-span-1 px-3 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                activeTab === 'source'
                  ? 'bg-white text-sky-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileArchive className="w-4 h-4 text-slate-600 shrink-0" />
              <span className="truncate">โหลด Source Code</span>
            </button>
          </>
        )}
      </div>

      {/* Tab 1: Active Job Cards with Clickable 3D Circular Status Icons */}
      {activeTab === 'jobs' && (
        <div className="space-y-4">
          {isLoading ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              กำลังโหลดข้อมูลแจ้งซ่อม...
            </div>
          ) : scopedRepairs.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
              <p className="text-base font-semibold text-slate-800">ยังไม่มีรายการแจ้งซ่อมเข้ามา</p>
              <p className="text-xs sm:text-sm text-slate-500">
                เมื่อลูกค้ากดส่งแจ้งซ่อม ระบบจะเด้งเตือนทันทีและแสดงรายการที่นี่เพื่อให้ช่างกดอัปเดตสถานะ
              </p>
            </div>
          ) : (
            scopedRepairs.map((ticket) => {
              const vehicleMeta = resolveServiceOption(
                ticket.vehicleType,
                shopInfo.serviceTypes,
                ticket.vehicleLabel,
              );
              const currentStepIdx = REPAIR_STATUS_STEPS.findIndex((s) => s.id === ticket.status);
              const noteVal = noteDrafts[ticket.id] ?? ticket.technicianNote;
              const costVal = costDrafts[ticket.id] ?? ticket.estimatedCost;

              return (
                <article
                  key={ticket.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <ServiceIconThumb
                        iconKey={vehicleMeta.iconKey}
                        imageUrl={vehicleMeta.imageUrl}
                        label={ticket.vehicleLabel}
                        size="md"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                          <span className="font-mono-tabular font-semibold text-slate-800">
                            {ticket.code}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{ticket.vehicleLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span>{ticket.branchName || 'สาขาหลัก'}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">
                            {formatThaiDateTime(ticket.createdAt)}
                          </span>
                        </div>
                        <h2 className="text-base font-bold text-slate-900 mt-0.5 truncate">
                          {ticket.customerName}
                        </h2>
                        <div className="flex flex-wrap items-center gap-3 mt-1 text-xs">
                          <a
                            href={`tel:${ticket.phone}`}
                            className="inline-flex items-center gap-1 font-mono-tabular font-semibold text-sky-700 hover:underline"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            {ticket.phone}
                          </a>
                          <a
                            href={`https://maps.google.com/?q=${ticket.location.lat},${ticket.location.lng}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-slate-600 hover:text-sky-700 underline"
                          >
                            <MapPin className="w-3.5 h-3.5 text-rose-500" />
                            {ticket.location.addressNote || 'เปิดจุดปักหมุด'}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={deletingTicketId === ticket.id}
                      onClick={() => setConfirmDeleteTicket(ticket)}
                      title={`ลบคิวงาน ${ticket.code}`}
                      aria-label={`ลบคิวงาน ${ticket.code}`}
                      className="min-h-[36px] px-2.5 py-1.5 rounded-xl border border-rose-200 bg-rose-50/80 text-rose-700 hover:bg-rose-100 text-xs font-semibold inline-flex items-center gap-1 shrink-0 transition-colors disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>ลบคิว</span>
                    </button>
                  </div>

                  <div className="text-sm text-slate-800 bg-slate-50 rounded-xl px-3.5 py-2.5 border border-slate-100">
                    <span className="text-xs font-semibold text-slate-500 mr-2">อาการแจ้งซ่อม:</span>
                    {ticket.issue}
                  </div>

                  {/* Clickable 3D Circular Status Update Icons */}
                  <div className="pt-1">
                    <p className="text-xs font-semibold text-slate-600 mb-2.5">
                      แตะที่ไอคอนทรงกลม 3 มิติเพื่ออัปเดตสถานะงานให้ลูกค้าเห็นทันที:
                    </p>
                    <div className="grid grid-cols-5 gap-1 sm:gap-2">
                      {REPAIR_STATUS_STEPS.map((step, idx) => (
                        <Status3DIcon
                          key={step.id}
                          status={step.id}
                          active={ticket.status === step.id}
                          completed={idx < currentStepIdx}
                          size="sm"
                          interactive
                          label={step.shortLabel}
                          onClick={() => void handleQuickStatusClick(ticket, step.id)}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={noteVal}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({ ...prev, [ticket.id]: e.target.value }))
                      }
                      placeholder="บันทึกอาการจริง / ข้อความถึงลูกค้า..."
                      className="flex-1 min-w-0 h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                    <div className="flex items-center gap-2 min-w-0">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={costVal}
                        onChange={(e) =>
                          setCostDrafts((prev) => ({ ...prev, [ticket.id]: e.target.value }))
                        }
                        placeholder="ค่าซ่อม (บาท)"
                        className="flex-1 min-w-0 sm:flex-none sm:w-28 h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm font-mono-tabular text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                      />
                      <button
                        type="button"
                        disabled={savingId === ticket.id}
                        onClick={() => void handleSaveDetails(ticket)}
                        className="h-10 px-3.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 inline-flex items-center gap-1.5 shrink-0 disabled:opacity-50"
                      >
                        <Save className="w-3.5 h-3.5" />
                        บันทึก
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {/* Tab 2: Excel History Table */}
      {activeTab === 'excel' && (
        <ExcelHistoryTable
          repairs={scopedRepairs}
          onChangeStatus={async (id, status) => {
            await onUpdateRepair(id, { status }, authHeaders);
          }}
          onDelete={async (id) => {
            await onDeleteRepair(id, authHeaders);
          }}
        />
      )}

      {/* Tab 3: Organized Settings Hub (Menu Grid + Focused Sections) */}
      {activeTab === 'settings' && (
        <div className="space-y-5">
          {/* Cleanly Aligned Settings Icon Menu */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-3.5 sm:p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 px-1">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                  เมนูการตั้งค่าระบบ
                </h2>
                <p className="text-xs text-slate-500">
                  เลือกหมวดหมู่การตั้งค่าที่ต้องการจัดการ
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSettingsSection('all')}
                className={`min-h-[34px] px-3 py-1 rounded-xl text-xs font-semibold border transition-colors ${
                  settingsSection === 'all'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                แสดงทั้งหมด
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
              <button
                type="button"
                onClick={() => setSettingsSection('services')}
                className={`rounded-2xl border p-3 text-left transition-all flex items-center gap-3 ${
                  settingsSection === 'services'
                    ? 'border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-500/20 shadow-xs'
                    : 'border-slate-200 bg-slate-50/50 hover:bg-white hover:border-slate-300'
                }`}
              >
                <div className="w-11 h-11 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                  <LayoutGrid className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                    ชนิดงาน &amp; ไอคอน
                  </p>
                  <p className="text-[11px] text-slate-500 truncate tabular-nums">
                    เปิดอยู่ {getActiveCustomerServiceTypes(shopInfo.serviceTypes).length} ประเภท
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSettingsSection('profile')}
                className={`rounded-2xl border p-3 text-left transition-all flex items-center gap-3 ${
                  settingsSection === 'profile'
                    ? 'border-sky-500 bg-sky-50/70 ring-2 ring-sky-500/20 shadow-xs'
                    : 'border-slate-200 bg-slate-50/50 hover:bg-white hover:border-slate-300'
                }`}
              >
                <div className="w-11 h-11 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
                  <UserCog className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                    หน้าปก, เสียง &amp; ข้อมูลช่าง
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    หน้าปก, ชื่อศูนย์, เสียงเตือน
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSettingsSection('line')}
                className={`rounded-2xl border p-3 text-left transition-all flex items-center gap-3 ${
                  settingsSection === 'line'
                    ? 'border-[#06C755] bg-emerald-50/70 ring-2 ring-[#06C755]/20 shadow-xs'
                    : 'border-slate-200 bg-slate-50/50 hover:bg-white hover:border-slate-300'
                }`}
              >
                <div className="w-11 h-11 rounded-xl bg-emerald-100 text-[#06C755] flex items-center justify-center shrink-0">
                  <BellRing className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                    แจ้งเตือน LINE
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    LINE OA &amp; Webhook
                  </p>
                </div>
              </button>

              {role === 'admin' && adminToken ? (
                <button
                  type="button"
                  onClick={() => setSettingsSection('source')}
                  className={`rounded-2xl border p-3 text-left transition-all flex items-center gap-3 ${
                    settingsSection === 'source'
                      ? 'border-slate-800 bg-slate-100 ring-2 ring-slate-400/30 shadow-xs'
                      : 'border-slate-200 bg-slate-50/50 hover:bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="w-11 h-11 rounded-xl bg-slate-200 text-slate-700 flex items-center justify-center shrink-0">
                    <FileArchive className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                      Source &amp; Patch
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      โหลดไฟล์อัปเดต GitHub
                    </p>
                  </div>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveTab('jobs')}
                  className="rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-slate-300 p-3 text-left transition-all flex items-center gap-3"
                >
                  <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                    <Wrench className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                      กลับหน้าคิวงาน
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      งานค้าง {activeJobs.length} รายการ
                    </p>
                  </div>
                </button>
              )}
            </div>
          </div>

          <div className="space-y-5 max-w-4xl">
            {(settingsSection === 'all' || settingsSection === 'services') && (
              <ServiceTypesManagerPanel
                shopInfo={shopInfo}
                authHeaders={authHeaders}
                onUpdated={onShopInfoUpdated}
              />
            )}
            {(settingsSection === 'all' || settingsSection === 'profile') && (
              <TechnicianSettingsPanel
                shopInfo={shopInfo}
                authHeaders={authHeaders}
                onUpdated={onShopInfoUpdated}
              />
            )}
            {(settingsSection === 'all' || settingsSection === 'line') && (
              <LineNotificationPanel shopInfo={shopInfo} />
            )}
            {(settingsSection === 'all' || settingsSection === 'source') &&
              role === 'admin' &&
              adminToken && <SourceExportPanel adminToken={adminToken} />}
          </div>
        </div>
      )}

      {/* Tab 4: Admin-Only Branch Link Manager */}
      {activeTab === 'branches' && role === 'admin' && adminToken && (
        <BranchManagerPanel adminToken={adminToken} />
      )}

      {/* Tab 5: Admin-Only Source Code Export */}
      {activeTab === 'source' && role === 'admin' && adminToken && (
        <SourceExportPanel adminToken={adminToken} />
      )}

      {/* Confirm Clear Data Modal (protects against accidental clicks) */}
      {clearModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="clear-data-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !clearing) setClearModalOpen(false);
          }}
        >
          <div className="w-full max-w-sm bg-white rounded-3xl border border-rose-200 shadow-2xl p-5 sm:p-6 space-y-4 text-center">
            <div className="w-12 h-12 mx-auto rounded-full bg-rose-100 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h2 id="clear-data-title" className="text-base sm:text-lg font-bold text-slate-900">
                ยืนยันการล้างข้อมูลแจ้งซ่อม
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {role === 'admin'
                  ? `คุณต้องการลบข้อมูลแจ้งซ่อมทั้งหมดในระบบ จำนวน ${scopedRepairs.length} รายการ ใช่หรือไม่?`
                  : `คุณต้องการลบข้อมูลแจ้งซ่อมของ "${shopInfo.branchName}" จำนวน ${scopedRepairs.length} รายการ ใช่หรือไม่?`}
              </p>
              <p className="text-xs text-rose-600 font-medium">
                หากยืนยันแล้ว ข้อมูลที่ถูกล้างจะไม่สามารถกู้คืนได้
              </p>
            </div>
            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={clearing}
                onClick={() => setClearModalOpen(false)}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors disabled:opacity-50"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={clearing}
                onClick={() => void handleConfirmClearRepairs()}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
              >
                {clearing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                {clearing ? 'กำลังล้าง...' : 'ยืนยันล้างข้อมูล'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Single-Ticket Delete Modal */}
      {confirmDeleteTicket && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="delete-ticket-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deletingTicketId) {
              setConfirmDeleteTicket(null);
            }
          }}
        >
          <div className="w-full max-w-sm bg-white rounded-3xl border border-rose-200 shadow-2xl p-5 sm:p-6 space-y-4 text-center">
            <div className="w-12 h-12 mx-auto rounded-full bg-rose-100 text-rose-600 flex items-center justify-center">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h2 id="delete-ticket-title" className="text-base sm:text-lg font-bold text-slate-900">
                ยืนยันการลบคิวงาน
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                คุณต้องการลบคิวงาน <span className="font-mono-tabular font-bold">{confirmDeleteTicket.code}</span>{' '}
                ของลูกค้า &ldquo;{confirmDeleteTicket.customerName}&rdquo; ({confirmDeleteTicket.vehicleLabel}) ใช่หรือไม่?
              </p>
              <p className="text-xs text-rose-600 font-medium">
                คิวงานนี้จะถูกลบออกจากระบบทันทีและไม่สามารถกู้คืนได้
              </p>
            </div>
            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={Boolean(deletingTicketId)}
                onClick={() => setConfirmDeleteTicket(null)}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors disabled:opacity-50"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={Boolean(deletingTicketId)}
                onClick={() => void handleConfirmDeleteSingleTicket()}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
              >
                {deletingTicketId ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                {deletingTicketId ? 'กำลังลบ...' : 'ยืนยันลบคิวนี้'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
