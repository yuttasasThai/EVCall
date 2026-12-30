import { AlertTriangle, Check, Copy, Download, MoreVertical, Share, Smartphone, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { getShortcutTargetUrl, isSubBranchCode } from '../utils/pwaManifest';

interface PWAInstallButtonProps {
  branchCode?: string;
  branchName?: string;
}

export function PWAInstallButton({ branchCode, branchName }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  if (isInstalled) {
    return null;
  }

  const isBranch = isSubBranchCode(branchCode);
  const cleanCode = (branchCode || '').trim();
  const displayName = isBranch
    ? (branchName || '').trim() || `สาขา ${cleanCode}`
    : 'EV Care';
  const targetUrl = getShortcutTargetUrl(branchCode);

  const handleClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (!ok) return;
      return;
    }
    setShowGuide(true);
  };

  const handleCopyTargetUrl = async () => {
    try {
      await navigator.clipboard.writeText(targetUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Clipboard unavailable in restricted browser contexts
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className="w-full rounded-2xl bg-white border border-sky-200/90 shadow-xs px-3.5 sm:px-4 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-sky-50/70 active:scale-[0.99] transition-all"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/pwa-192x192.png"
            alt={`ไอคอนทางลัด ${displayName}`}
            className="w-9 h-9 rounded-full object-cover shrink-0 shadow-xs"
          />
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-semibold text-slate-900 leading-tight">
              {isBranch ? 'เพิ่มปุ่มทางลัดของสาขานี้ลงหน้าจอมือถือ' : 'เพิ่มปุ่มทางลัดลงหน้าจอมือถือ'}
            </p>
            <p className="text-[11px] sm:text-xs text-slate-500 truncate mt-0.5">
              {isBranch
                ? `เปิดตรงไปที่สาขา ${displayName} (${cleanCode})`
                : isInstallable
                  ? 'แตะเพื่อติดตั้งไอคอนแจ้งซ่อมบนหน้าจอหลัก'
                  : 'สร้างไอคอนแจ้งซ่อมไว้ที่หน้าจอโทรศัพท์'}
            </p>
          </div>
        </div>

        <span className="px-3 py-1.5 rounded-xl bg-sky-600 text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0 whitespace-nowrap">
          <Download className="w-3.5 h-3.5" />
          {isBranch ? 'สร้างทางลัดสาขา' : 'สร้างทางลัด'}
        </span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="shortcut-guide-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuide(false);
          }}
        >
          <div className="w-full max-w-sm bg-white rounded-3xl border border-slate-200 shadow-2xl p-5 sm:p-6 space-y-4 text-center">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sky-700 font-bold text-sm">
                <Smartphone className="w-4 h-4" />
                <span id="shortcut-guide-title">
                  {isBranch ? 'สร้างปุ่มทางลัดลิงก์สาขา' : 'สร้างปุ่มทางลัดหน้าจอมือถือ'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="ปิดหน้าต่าง"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col items-center gap-2 py-1">
              <img
                src="/pwa-192x192.png"
                alt={`ไอคอนปุ่มแจ้งซ่อม ${displayName}`}
                className="w-20 h-20 rounded-2xl shadow-md border border-slate-100 bg-white p-1"
              />
              <span className="text-xs font-semibold text-slate-700">
                {displayName} · ไอคอนทางลัด
              </span>
            </div>

            {isBranch && (
              <div className="text-left rounded-2xl border border-sky-200 bg-sky-50/70 p-3 space-y-2">
                <p className="text-[11px] font-semibold text-sky-800">
                  ลิงก์ปลายทางของไอคอนนี้:
                </p>
                <p className="text-[11px] font-mono-tabular text-slate-800 break-all bg-white rounded-lg border border-sky-100 px-2.5 py-1.5">
                  {targetUrl}
                </p>
                <button
                  type="button"
                  onClick={() => void handleCopyTargetUrl()}
                  className="w-full min-h-[36px] rounded-xl bg-white border border-sky-200 text-sky-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-sky-100/60 transition-colors"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      คัดลอกลิงก์สาขาแล้ว
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      คัดลอกลิงก์สาขา
                    </>
                  )}
                </button>
              </div>
            )}

            {isIOS ? (
              <div className="text-left text-xs sm:text-sm text-slate-600 bg-slate-50 rounded-2xl p-3.5 space-y-2 border border-slate-200/80">
                <p className="font-semibold text-slate-900">วิธีเพิ่มบน iPhone / iPad (Safari):</p>
                <p className="flex items-start gap-2">
                  <span className="font-bold text-sky-700">1.</span>
                  <span>
                    แตะปุ่ม <Share className="w-3.5 h-3.5 inline text-sky-600 mx-0.5" />{' '}
                    <strong>แชร์ (Share)</strong> ที่แถบด้านล่างของ Safari
                  </span>
                </p>
                <p className="flex items-start gap-2">
                  <span className="font-bold text-sky-700">2.</span>
                  <span>
                    เลื่อนลงแล้วเลือก <strong>เพิ่มไปยังหน้าจอโฮม (Add to Home Screen)</strong> แล้วกด{' '}
                    <strong>เพิ่ม</strong>
                  </span>
                </p>
              </div>
            ) : (
              <div className="text-left text-xs sm:text-sm text-slate-600 bg-slate-50 rounded-2xl p-3.5 space-y-2 border border-slate-200/80">
                <p className="font-semibold text-slate-900">วิธีเพิ่มบน Android (Google Chrome):</p>
                <p className="flex items-start gap-2">
                  <span className="font-bold text-sky-700">1.</span>
                  <span>
                    แตะปุ่มเมนู <MoreVertical className="w-3.5 h-3.5 inline text-slate-700 mx-0.5" />{' '}
                    <strong>จุด 3 จุด</strong> ที่มุมขวาบนของเบราว์เซอร์ Chrome
                  </span>
                </p>
                <p className="flex items-start gap-2">
                  <span className="font-bold text-sky-700">2.</span>
                  <span>
                    เลือก <strong>เพิ่มลงในหน้าจอหลัก (Add to Home screen)</strong> หรือ{' '}
                    <strong>ติดตั้งแอป</strong> แล้วกดยืนยัน
                  </span>
                </p>
              </div>
            )}

            {isBranch && (
              <div className="flex items-start gap-2 text-left rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  หากเคยสร้างไอคอนจากเวอร์ชันเดิมแล้วเปิดไปหน้าแอดมิน กรุณาลบไอคอนเก่าบนหน้าจอแล้วสร้างใหม่อีกครั้ง
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[44px] rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 transition-colors"
            >
              เข้าใจแล้ว
            </button>
          </div>
        </div>
      )}
    </>
  );
}

