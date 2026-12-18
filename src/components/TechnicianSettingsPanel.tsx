import { Camera, KeyRound, Loader2, Phone, RotateCcw, Save, User, UserCog, Volume2 } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import defaultTechAvatar from '../assets/images/tech_profile_avatar_1796963391458.jpg';
import type { PublicShopInfo } from '../types/repair';
import { apiUpdateTechSettings } from '../utils/apiClient';
import { speakThai } from '../utils/voice';

interface TechnicianSettingsPanelProps {
  shopInfo: PublicShopInfo;
  authHeaders: Record<string, string>;
  onUpdated: (shop: PublicShopInfo) => void;
}

async function resizeAvatarToDataUrl(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์รูปภาพได้'));
      el.src = objectUrl;
    });

    const size = 160;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('เบราว์เซอร์ไม่รองรับการประมวลผลรูปภาพ');
    }

    const minSide = Math.min(img.width, img.height);
    const sx = Math.max(0, (img.width - minSide) / 2);
    const sy = Math.max(0, (img.height - minSide) / 2);

    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

    let dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    if (dataUrl.length > 42000) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.6);
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function TechnicianSettingsPanel({
  shopInfo,
  authHeaders,
  onUpdated,
}: TechnicianSettingsPanelProps) {
  const [technicianName, setTechnicianName] = useState(shopInfo.technicianName);
  const [technicianPhone, setTechnicianPhone] = useState(shopInfo.technicianPhone);
  const [technicianAvatar, setTechnicianAvatar] = useState(shopInfo.technicianAvatar || '');
  const [newPasscode, setNewPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setTechnicianName(shopInfo.technicianName);
    setTechnicianPhone(shopInfo.technicianPhone);
    setTechnicianAvatar(shopInfo.technicianAvatar || '');
  }, [shopInfo.branchCode, shopInfo.technicianName, shopInfo.technicianPhone, shopInfo.technicianAvatar]);

  const handleAvatarFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setMessage(null);
    try {
      const dataUrl = await resizeAvatarToDataUrl(file);
      setTechnicianAvatar(dataUrl);
    } catch (err) {
      setMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'ไม่สามารถอ่านไฟล์รูปภาพได้ กรุณาเลือกรูปอื่น',
      });
    }
  };

  const handlePreviewVoice = () => {
    const name = technicianName.trim() || 'สมชาย';
    speakThai(`ช่าง${name} ขอบคุณคับ จะรีบติดต่อกลับโดยเร็ว`);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (!technicianName.trim()) {
      setMessage({ type: 'err', text: 'กรุณากรอกชื่อช่าง' });
      return;
    }
    if (!technicianPhone.trim()) {
      setMessage({ type: 'err', text: 'กรุณากรอกเบอร์โทรช่าง' });
      return;
    }
    if (newPasscode) {
      if (newPasscode.length < 4) {
        setMessage({ type: 'err', text: 'รหัสผ่านใหม่ต้องมีอย่างน้อย 4 ตัวอักษร' });
        return;
      }
      if (newPasscode !== confirmPasscode) {
        setMessage({ type: 'err', text: 'รหัสผ่านใหม่ทั้งสองช่องไม่ตรงกัน' });
        return;
      }
    }

    setSaving(true);
    try {
      const updatedShop = await apiUpdateTechSettings(
        {
          branchCode: shopInfo.branchCode,
          technicianName: technicianName.trim(),
          technicianPhone: technicianPhone.trim(),
          technicianAvatar,
          newPasscode: newPasscode.trim() || undefined,
        },
        authHeaders,
      );

      onUpdated(updatedShop);
      setNewPasscode('');
      setConfirmPasscode('');
      setMessage({
        type: 'ok',
        text: 'บันทึกการตั้งค่าช่างเรียบร้อย ข้อมูลรูปโปรไฟล์และเสียงขอบคุณถูกอัปเดตทันที',
      });
    } catch (err) {
      setMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'บันทึกการตั้งค่าไม่สำเร็จ',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 w-full">
      <div className="flex items-start gap-3 pb-4 border-b border-slate-100">
        <div className="w-11 h-11 rounded-2xl bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center shrink-0">
          <UserCog className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <h2 className="text-base sm:text-lg font-bold text-slate-900">
            ตั้งค่าข้อมูลช่างและรหัสเข้าใช้งาน ({shopInfo.branchName})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            รูปโปรไฟล์จะแสดงที่มุมขวาบนของโหมดช่าง ส่วนชื่อและเบอร์โทรจะแสดงในหน้าติดตามสถานะของลูกค้า
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="pt-4 space-y-4">
        {/* Technician Profile Avatar Picker */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <img
              src={technicianAvatar || defaultTechAvatar}
              alt={`รูปโปรไฟล์ช่าง${technicianName || 'สมชาย'}`}
              className="w-16 h-16 rounded-full object-cover border-2 border-sky-200 bg-white shadow-sm shrink-0"
            />
            <div>
              <p className="text-xs sm:text-sm font-semibold text-slate-900">
                รูปโปรไฟล์ช่าง (มุมขวาหน้าโหมดช่าง)
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                รองรับไฟล์รูปภาพจากมือถือหรือคอมพิวเตอร์ ระบบจะย่อขนาดให้อัตโนมัติแล้วกดบันทึก
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleAvatarFileChange(e)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white border border-sky-200 text-sky-700 text-xs font-semibold hover:bg-sky-50 inline-flex items-center gap-1.5"
            >
              <Camera className="w-3.5 h-3.5" />
              เลือกรูปโปรไฟล์
            </button>
            {technicianAvatar && (
              <button
                type="button"
                onClick={() => setTechnicianAvatar('')}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-100 inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                ใช้รูปเริ่มต้น
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="set-tech-name" className="block text-xs font-semibold text-slate-700 mb-1">
              ชื่อช่าง (ใช้ในเสียงแจ้งซ่อม & หน้าลูกค้า)
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="set-tech-name"
                type="text"
                required
                value={technicianName}
                onChange={(e) => setTechnicianName(e.target.value)}
                placeholder="เช่น สมชาย"
                className="w-full h-11 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="set-tech-phone" className="block text-xs font-semibold text-slate-700 mb-1">
              เบอร์โทรช่าง (สำหรับปุ่มโทรออกหน้าลูกค้า)
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="set-tech-phone"
                type="tel"
                inputMode="tel"
                required
                value={technicianPhone}
                onChange={(e) => setTechnicianPhone(e.target.value)}
                placeholder="08X-XXX-XXXX"
                className="w-full h-11 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono-tabular text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>
        </div>

        {/* Voice Thank-you Preview */}
        <div className="rounded-xl bg-sky-50/70 border border-sky-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-sky-900">ตัวอย่างเสียงหลังลูกค้ากดแจ้งซ่อม</p>
            <p className="text-xs sm:text-sm text-slate-700 mt-0.5">
              “ช่าง{technicianName.trim() || 'สมชาย'} ขอบคุณคับ จะรีบติดต่อกลับโดยเร็ว”
            </p>
          </div>
          <button
            type="button"
            onClick={handlePreviewVoice}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white border border-sky-200 text-sky-700 text-xs font-semibold hover:bg-sky-100 inline-flex items-center justify-center gap-1.5 shrink-0"
          >
            <Volume2 className="w-4 h-4" />
            ทดสอบเสียง
          </button>
        </div>

        {/* Password Change */}
        <div className="pt-2 border-t border-slate-100 space-y-3">
          <h3 className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
            <KeyRound className="w-4 h-4 text-slate-500" />
            เปลี่ยนรหัสผ่านเข้าหน้าสำหรับช่าง (เว้นว่างไว้หากไม่เปลี่ยน)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="password"
              autoComplete="new-password"
              value={newPasscode}
              onChange={(e) => setNewPasscode(e.target.value)}
              placeholder="รหัสผ่านใหม่ (อย่างน้อย 4 ตัว)"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <input
              type="password"
              autoComplete="new-password"
              value={confirmPasscode}
              onChange={(e) => setConfirmPasscode(e.target.value)}
              placeholder="ยืนยันรหัสผ่านใหม่อีกครั้ง"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>

        {message && (
          <div
            className={`rounded-xl px-3.5 py-2.5 text-xs font-medium border ${
              message.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            {message.text}
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 active:scale-[0.98] transition-all inline-flex items-center gap-2 disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          บันทึกการตั้งค่าช่าง
        </button>
      </form>
    </section>
  );
}
