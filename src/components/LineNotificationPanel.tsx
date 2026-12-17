import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  HelpCircle,
  Loader2,
  Save,
  Send,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type { PublicShopInfo, ShopNotificationConfig } from '../types/repair';
import {
  apiGetNotificationConfig,
  apiSaveNotificationConfig,
  apiTestNotification,
} from '../utils/apiClient';

interface LineNotificationPanelProps {
  shopInfo: PublicShopInfo;
}

export function LineNotificationPanel({ shopInfo }: LineNotificationPanelProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  const [enabled, setEnabled] = useState(false);
  const [channel, setChannel] = useState<'line_oa' | 'webhook'>('line_oa');
  const [lineChannelAccessToken, setLineChannelAccessToken] = useState('');
  const [lineDestinationId, setLineDestinationId] = useState('');
  const [webhookUrl, setWebhookUrl] = useState('');

  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err' | 'warn'; text: string } | null>(
    null,
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    setStatusMsg(null);

    apiGetNotificationConfig(shopInfo.branchCode)
      .then((cfg) => {
        if (!active) return;
        setEnabled(cfg.enabled);
        setChannel(cfg.channel);
        setLineChannelAccessToken(cfg.lineChannelAccessToken);
        setLineDestinationId(cfg.lineDestinationId);
        setWebhookUrl(cfg.webhookUrl);
      })
      .catch((err) => {
        if (!active) return;
        setStatusMsg({
          type: 'err',
          text: err instanceof Error ? err.message : 'ไม่สามารถโหลดการตั้งค่าแจ้งเตือน LINE ได้',
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [shopInfo.branchCode]);

  const buildCurrentConfig = (): ShopNotificationConfig => ({
    branchCode: shopInfo.branchCode,
    enabled,
    channel,
    lineChannelAccessToken: lineChannelAccessToken.trim(),
    lineDestinationId: lineDestinationId.trim(),
    webhookUrl: webhookUrl.trim(),
  });

  const validateFields = (requireCredentials: boolean): string | null => {
    if (!requireCredentials && !enabled) return null;

    if (channel === 'line_oa') {
      if (!lineChannelAccessToken.trim()) {
        return 'กรุณากรอก LINE OA Channel Access Token (Long-Lived)';
      }
      if (!lineDestinationId.trim()) {
        return 'กรุณากรอก Destination ID (User ID ส่วนตัว หรือ Group ID ของร้าน/ช่าง)';
      }
      if (!/^[UCR][a-zA-Z0-9_-]{8,120}$/.test(lineDestinationId.trim())) {
        return 'Destination ID ต้องขึ้นต้นด้วย U, C หรือ R เช่น U8f41847bed95efe469ff088c5309ed4f';
      }
    } else {
      if (!webhookUrl.trim()) {
        return 'กรุณากรอก Webhook URL (เช่น Discord หรือ Google Apps Script)';
      }
      if (!webhookUrl.trim().toLowerCase().startsWith('https://')) {
        return 'Webhook URL ต้องขึ้นต้นด้วย https:// เท่านั้น';
      }
    }
    return null;
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);

    const validationError = validateFields(enabled);
    if (validationError) {
      setStatusMsg({ type: 'err', text: validationError });
      return;
    }

    setSaving(true);
    try {
      const saved = await apiSaveNotificationConfig(buildCurrentConfig());
      setEnabled(saved.enabled);
      setChannel(saved.channel);
      setLineChannelAccessToken(saved.lineChannelAccessToken);
      setLineDestinationId(saved.lineDestinationId);
      setWebhookUrl(saved.webhookUrl);
      setStatusMsg({
        type: 'ok',
        text: saved.enabled
          ? 'บันทึกและเปิดใช้งานแจ้งเตือน LINE Messaging API เรียบร้อยแล้ว'
          : 'บันทึกการตั้งค่าแจ้งเตือน LINE เรียบร้อย (สถานะ: ปิดการแจ้งเตือน)',
      });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'บันทึกการตั้งค่าไม่สำเร็จ',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleEnableAndSave = async () => {
    setStatusMsg(null);
    setEnabled(true);
    const validationError = validateFields(true);
    if (validationError) {
      setStatusMsg({ type: 'err', text: validationError });
      return;
    }

    setSaving(true);
    try {
      const saved = await apiSaveNotificationConfig({
        ...buildCurrentConfig(),
        enabled: true,
      });
      setEnabled(saved.enabled);
      setChannel(saved.channel);
      setLineChannelAccessToken(saved.lineChannelAccessToken);
      setLineDestinationId(saved.lineDestinationId);
      setWebhookUrl(saved.webhookUrl);
      setStatusMsg({
        type: 'ok',
        text: 'เปิดใช้งานและบันทึกการตั้งค่าแจ้งเตือน LINE Messaging API เรียบร้อยแล้ว',
      });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'เปิดใช้งานและบันทึกการตั้งค่าไม่สำเร็จ',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTestSend = async () => {
    setStatusMsg(null);
    const validationError = validateFields(true);
    if (validationError) {
      setStatusMsg({ type: 'err', text: validationError });
      return;
    }

    setTesting(true);
    try {
      await apiTestNotification(buildCurrentConfig());
      setStatusMsg({
        type: 'ok',
        text:
          channel === 'line_oa'
            ? 'ส่งข้อความทดสอบเข้า LINE OA เรียบร้อยแล้ว! กรุณาตรวจสอบแชท LINE บนมือถือของคุณ'
            : 'ส่งข้อความทดสอบไปยัง Webhook เรียบร้อยแล้ว!',
      });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'ทดสอบส่งข้อความไม่สำเร็จ',
      });
    } finally {
      setTesting(false);
    }
  };

  const hasCredentials =
    channel === 'line_oa'
      ? Boolean(lineChannelAccessToken.trim() && lineDestinationId.trim())
      : Boolean(webhookUrl.trim());

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 max-w-2xl space-y-4">
      {/* Header + Enable Toggle matching LINE OA & Webhook card */}
      <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-11 h-11 rounded-full bg-[#06C755] text-white flex items-center justify-center shrink-0 shadow-sm">
            <BellRing className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
              แจ้งเตือนงานซ่อมเข้าผ่าน LINE OA &amp; Webhook
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              ส่งข้อความเตือนเข้ามือถือช่าง ({shopInfo.branchName}) ทันทีเมื่อมีลูกค้ากดแจ้งซ่อมใหม่
            </p>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 cursor-pointer shrink-0 pt-1 select-none">
          <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-800">
            <span
              className={`w-2.5 h-2.5 rounded-full ${enabled ? 'bg-[#06C755]' : 'bg-slate-300'}`}
              aria-hidden="true"
            />
            เปิดใช้งาน
          </span>
          <input
            type="checkbox"
            checked={enabled}
            disabled={loading}
            onChange={(e) => setEnabled(e.target.checked)}
            className="w-5 h-5 rounded accent-[#06C755] cursor-pointer"
          />
        </label>
      </div>

      {/* LINE Notify Deprecation Announcement */}
      <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-3.5 sm:p-4 flex items-start gap-3 text-left">
        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-1 text-xs leading-relaxed text-amber-950">
          <p className="font-bold text-amber-900">
            ประกาศสำคัญ: บริการ LINE Notify สิ้นสุดการให้บริการ (31 มี.ค. 2568)
          </p>
          <p className="text-amber-900/90">
            ทาง LINE Corporation ประกาศยุติการให้บริการ LINE Notify อย่างเป็นทางการ และแนะนำให้เปลี่ยนไปใช้{' '}
            <strong>LINE Official Account (Messaging API)</strong> หรือช่องทาง{' '}
            <strong>Webhook สากล (Discord / Telegram / Google Apps Script)</strong>{' '}
            ซึ่งระบบแจ้งซ่อม EV Care รองรับครบถ้วนแล้วครับ
          </p>
        </div>
      </div>

      <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
        {/* Channel Selector Cards */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setChannel('line_oa')}
            className={`rounded-2xl border p-2.5 sm:p-3 text-left transition-all ${
              channel === 'line_oa'
                ? 'border-[#06C755] bg-emerald-50/60 ring-2 ring-[#06C755]/20 shadow-xs'
                : 'border-slate-200 bg-white hover:bg-slate-50'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#06C755] shrink-0" aria-hidden="true" />
              <span className="text-xs sm:text-sm font-bold text-slate-900 truncate">LINE OA</span>
            </div>
            <span className="inline-block mt-1.5 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold">
              แนะนำ
            </span>
          </button>

          <button
            type="button"
            onClick={() => setChannel('webhook')}
            className={`rounded-2xl border p-2.5 sm:p-3 text-left transition-all ${
              channel === 'webhook'
                ? 'border-indigo-500 bg-indigo-50/60 ring-2 ring-indigo-500/20 shadow-xs'
                : 'border-slate-200 bg-white hover:bg-slate-50'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 shrink-0" aria-hidden="true" />
              <span className="text-xs sm:text-sm font-bold text-slate-900 leading-tight">
                Discord / Webhook
              </span>
            </div>
            <span className="inline-block mt-1.5 px-2 py-0.5 rounded-md bg-sky-100 text-sky-800 text-[10px] font-bold">
              ฟรี 100%
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              setStatusMsg({
                type: 'warn',
                text: 'LINE Notify เดิมปิดให้บริการแล้วเมื่อ 31 มี.ค. 2568 กรุณาเลือกใช้ LINE OA (Messaging API) หรือ Discord / Webhook แทนครับ',
              })
            }
            className="rounded-2xl border border-slate-200 bg-slate-50/70 p-2.5 sm:p-3 text-left opacity-75 hover:opacity-100 transition-opacity"
          >
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0" aria-hidden="true" />
              <span className="text-xs sm:text-sm font-bold text-slate-600 truncate">
                LINE Notify
              </span>
            </div>
            <span className="inline-block mt-1.5 px-2 py-0.5 rounded-md bg-slate-200 text-slate-600 text-[10px] font-semibold">
              เดิม (ยุติแล้ว)
            </span>
          </button>
        </div>

        {loading ? (
          <div className="py-6 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
            กำลังโหลดการตั้งค่าแจ้งเตือน...
          </div>
        ) : channel === 'line_oa' ? (
          <div className="space-y-4">
            {/* Token Field + 3-min Setup Guide */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="line-channel-token"
                  className="text-xs sm:text-sm font-bold text-slate-800"
                >
                  LINE OA Channel Access Token (Long-Lived)
                </label>
                <button
                  type="button"
                  onClick={() => setShowGuide((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#06C755] hover:underline"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  วิธีตั้งค่า LINE OA ใน 3 นาที
                  {showGuide ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              {showGuide && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-slate-700 space-y-1.5 leading-relaxed">
                  <p className="font-bold text-emerald-900">ขั้นตอนสร้าง Token &amp; User ID ฟรี:</p>
                  <p>1. เข้าเว็บไซต์ LINE Developers (developers.line.biz) ล็อกอินด้วยบัญชี LINE ของช่าง</p>
                  <p>2. สร้าง Provider และสร้าง Channel ประเภท <strong>Messaging API</strong></p>
                  <p>
                    3. ที่แท็บ <strong>Messaging API</strong> เลื่อนลงล่างสุด กดปุ่ม Issue เพื่อคัดลอก{' '}
                    <strong>Channel access token (long-lived)</strong> มาวางในช่องด้านล่าง
                  </p>
                  <p>
                    4. ที่แท็บ <strong>Basic settings</strong> เลื่อนลงล่างสุด คัดลอก{' '}
                    <strong>Your user ID</strong> (ขึ้นต้นด้วย U...) มาใส่ในช่อง Destination ID (หรือเชิญบอทเข้ากลุ่มเพื่อใช้ Group ID C...)
                  </p>
                  <p className="text-emerald-800 font-medium">
                    * อย่าลืมสแกนแอด LINE OA ที่สร้างไว้เป็นเพื่อนด้วยนะครับ เพื่อให้บอทส่งข้อความหาคุณได้
                  </p>
                </div>
              )}

              <div className="relative">
                <input
                  id="line-channel-token"
                  type={showToken ? 'text' : 'password'}
                  autoComplete="off"
                  value={lineChannelAccessToken}
                  onChange={(e) => setLineChannelAccessToken(e.target.value)}
                  placeholder="วาง Channel Access Token (Long-Lived) ที่นี่..."
                  className="w-full h-11 pl-3.5 pr-11 rounded-2xl border border-slate-200 bg-slate-50 text-xs sm:text-sm font-mono-tabular text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#06C755]"
                />
                <button
                  type="button"
                  onClick={() => setShowToken((prev) => !prev)}
                  aria-label={showToken ? 'ซ่อน Token' : 'แสดง Token'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
                >
                  {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Destination ID */}
            <div className="space-y-1.5">
              <label
                htmlFor="line-destination-id"
                className="block text-xs sm:text-sm font-bold text-slate-800"
              >
                Destination ID (User ID ส่วนตัว หรือ Group ID ของร้าน)
              </label>
              <input
                id="line-destination-id"
                type="text"
                autoComplete="off"
                value={lineDestinationId}
                onChange={(e) => setLineDestinationId(e.target.value)}
                placeholder="เช่น U8f41847bed95efe469ff088c5309ed4f"
                className="w-full h-11 px-3.5 rounded-2xl border border-slate-200 bg-slate-50 text-xs sm:text-sm font-mono-tabular text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#06C755]"
              />
              <p className="text-[11px] text-slate-500">
                * เป็น ID ผู้รับข้อความ (ดูได้ในแท็บ Basic settings หัวข้อ Your user ID)
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-1.5">
            <label
              htmlFor="webhook-notify-url"
              className="block text-xs sm:text-sm font-bold text-slate-800"
            >
              Webhook URL (Discord / Google Apps Script / Telegram Relay)
            </label>
            <input
              id="webhook-notify-url"
              type="url"
              autoComplete="off"
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="https://discord.com/api/webhooks/..."
              className="w-full h-11 px-3.5 rounded-2xl border border-slate-200 bg-slate-50 text-xs sm:text-sm font-mono-tabular text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <p className="text-[11px] text-slate-500">
              * รองรับ URL แบบ HTTPS (เช่น Discord Webhook หรือ Google Apps Script Webhook)
            </p>
          </div>
        )}

        {!loading && hasCredentials && !enabled && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-amber-950">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong>ยังไม่ได้เปิดใช้งานการแจ้งเตือน:</strong> คุณกรอกข้อมูลเชื่อมต่อ LINE แล้ว แต่สวิตช์{' '}
                <strong>“เปิดใช้งาน”</strong> ด้านบนยังปิดอยู่ ระบบจะยังไม่ส่งข้อความเมื่อลูกค้าแจ้งซ่อม
              </p>
            </div>
            <button
              type="button"
              disabled={saving || testing}
              onClick={() => void handleEnableAndSave()}
              className="shrink-0 min-h-[38px] px-3.5 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 active:scale-[0.98] transition-all whitespace-nowrap disabled:opacity-60"
            >
              {saving ? 'กำลังบันทึก...' : 'เปิดใช้งานและบันทึกเลย'}
            </button>
          </div>
        )}

        {/* Message Preview */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-800">
              ตัวอย่างข้อความที่จะส่งเข้า LINE เมื่อลูกค้าแจ้งซ่อม
            </span>
            <span className="text-[10px] font-medium text-slate-500">ส่งอัตโนมัติทันที</span>
          </div>
          <pre className="text-[11px] sm:text-xs font-sans text-slate-700 bg-white border border-slate-200/80 rounded-xl p-3 whitespace-pre-wrap leading-relaxed">
{`🔧 แจ้งซ่อมรถไฟฟ้าใหม่! (EV-2612-001)
ชื่อลูกค้า: คุณสมชาย
เบอร์โทร: 081-234-5678
ชนิดรถ: จักรยานไฟฟ้า
อาการ: แบตหมดไว, บิดไม่ไป
พิกัด GPS: 16.544120, 102.100350
แผนที่ Google Maps: https://maps.google.com/?q=16.544120,102.100350
สาขา: ${shopInfo.branchName}`}
          </pre>
          <p className="text-[11px] text-slate-500">
            * หากลูกค้าไม่ได้กดดึงพิกัด GPS หรือปักหมุด ระบบจะระบุว่า “ไม่ได้ระบุพิกัด” ให้โดยอัตโนมัติ
          </p>
        </div>

        {statusMsg && (
          <div
            className={`rounded-xl px-3.5 py-2.5 text-xs font-medium border flex items-start gap-2 ${
              statusMsg.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : statusMsg.type === 'warn'
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            {statusMsg.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{statusMsg.text}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
          <button
            type="submit"
            disabled={loading || saving || testing}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#06C755] text-white text-sm font-semibold hover:bg-[#05b34c] active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            บันทึกการตั้งค่าแจ้งเตือน LINE
          </button>

          <button
            type="button"
            disabled={loading || saving || testing}
            onClick={() => void handleTestSend()}
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {testing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4 text-[#06C755]" />}
            ทดสอบส่งแจ้งเตือนเข้า LINE
          </button>
        </div>
      </form>
    </section>
  );
}
