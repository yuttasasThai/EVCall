import {
  Camera,
  ImagePlus,
  KeyRound,
  Loader2,
  Phone,
  RotateCcw,
  Save,
  Type,
  User,
  UserCog,
  Volume2,
} from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import defaultTechAvatar from '../assets/images/tech_profile_avatar_1796963391458.jpg';
import {
  DEFAULT_COVER_IMAGE_URL,
  DEFAULT_VOICE_REPAIR_BUTTON_PROMPT,
  DEFAULT_VOICE_SELECT_ITEM_PROMPT,
} from '../constants/version';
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

async function resizeCoverImageToDataUrl(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์รูปหน้าปกได้'));
      el.src = objectUrl;
    });

    const maxWidth = 720;
    const maxHeight = 360;
    const scale = Math.min(maxWidth / img.width, maxHeight / img.height, 1);
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('เบราว์เซอร์ไม่รองรับการประมวลผลรูปภาพ');
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    for (const quality of [0.85, 0.72, 0.58, 0.45]) {
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= 170000) {
        return dataUrl;
      }
    }

    const compactScale = 0.7;
    canvas.width = Math.max(1, Math.round(targetW * compactScale));
    canvas.height = Math.max(1, Math.round(targetH * compactScale));
    const ctx2 = canvas.getContext('2d');
    if (!ctx2) {
      throw new Error('ไม่สามารถบีบอัดรูปหน้าปกได้');
    }
    ctx2.fillStyle = '#ffffff';
    ctx2.fillRect(0, 0, canvas.width, canvas.height);
    ctx2.drawImage(img, 0, 0, canvas.width, canvas.height);
    const fallbackUrl = canvas.toDataURL('image/jpeg', 0.5);
    if (fallbackUrl.length > 178000) {
      throw new Error('รูปหน้าปกมีขนาดใหญ่เกินไป กรุณาเลือกรูปอื่นที่มีขนาดเล็กลง');
    }
    return fallbackUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

const REPAIR_BUTTON_VOICE_PRESETS = [
  'กรุณากดปุ่ม เพื่อแจ้งซ่อม',
  'กรุณากดปุ่ม เพื่อแจ้งงานบริการ',
  'แตะปุ่มเพื่อเรียกช่างนอกสถานที่',
];

const SELECT_ITEM_VOICE_PRESETS = [
  'กรุณาเลือกชนิดรถที่จะแจ้ง',
  'กรุณาเลือกรายการที่ต้องการแจ้งซ่อม',
  'กรุณาเลือกประเภทงานบริการ',
];

export function TechnicianSettingsPanel({
  shopInfo,
  authHeaders,
  onUpdated,
}: TechnicianSettingsPanelProps) {
  const [technicianName, setTechnicianName] = useState(shopInfo.technicianName);
  const [technicianPhone, setTechnicianPhone] = useState(shopInfo.technicianPhone);
  const [technicianAvatar, setTechnicianAvatar] = useState(shopInfo.technicianAvatar || '');
  const [heroTitle, setHeroTitle] = useState(shopInfo.heroTitle || '');
  const [heroCoverImage, setHeroCoverImage] = useState(shopInfo.heroCoverImage || '');
  const [voiceRepairButtonPrompt, setVoiceRepairButtonPrompt] = useState(
    shopInfo.voiceRepairButtonPrompt || '',
  );
  const [voiceSelectItemPrompt, setVoiceSelectItemPrompt] = useState(
    shopInfo.voiceSelectItemPrompt || '',
  );
  const [newPasscode, setNewPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  const defaultHeroTitle =
    shopInfo.branchCode !== 'main'
      ? `ศูนย์รับแจ้งซ่อม\n${shopInfo.branchName}`
      : 'ศูนย์รับแจ้งซ่อม\nรถไฟฟ้า ประจำ อ.ชุมแพ';

  useEffect(() => {
    setTechnicianName(shopInfo.technicianName);
    setTechnicianPhone(shopInfo.technicianPhone);
    setTechnicianAvatar(shopInfo.technicianAvatar || '');
    setHeroTitle(shopInfo.heroTitle || '');
    setHeroCoverImage(shopInfo.heroCoverImage || '');
    setVoiceRepairButtonPrompt(shopInfo.voiceRepairButtonPrompt || '');
    setVoiceSelectItemPrompt(shopInfo.voiceSelectItemPrompt || '');
  }, [
    shopInfo.branchCode,
    shopInfo.technicianName,
    shopInfo.technicianPhone,
    shopInfo.technicianAvatar,
    shopInfo.heroTitle,
    shopInfo.heroCoverImage,
    shopInfo.voiceRepairButtonPrompt,
    shopInfo.voiceSelectItemPrompt,
  ]);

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

  const handleCoverFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setMessage(null);
    try {
      const dataUrl = await resizeCoverImageToDataUrl(file);
      setHeroCoverImage(dataUrl);
    } catch (err) {
      setMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'ไม่สามารถอ่านไฟล์รูปหน้าปกได้ กรุณาเลือกรูปอื่น',
      });
    }
  };

  const handlePreviewVoice = () => {
    const name = technicianName.trim() || 'สมชาย';
    speakThai(`ช่าง${name} ขอบคุณคับ จะรีบติดต่อกลับโดยเร็ว`, { force: true });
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
          heroTitle: heroTitle.trim().slice(0, 120),
          heroCoverImage,
          voiceRepairButtonPrompt: voiceRepairButtonPrompt.trim().slice(0, 200),
          voiceSelectItemPrompt: voiceSelectItemPrompt.trim().slice(0, 200),
          newPasscode: newPasscode.trim() || undefined,
        },
        authHeaders,
      );

      onUpdated(updatedShop);
      setNewPasscode('');
      setConfirmPasscode('');
      setMessage({
        type: 'ok',
        text: 'บันทึกการตั้งค่าเรียบร้อย หน้าปก ชื่อศูนย์ เสียงเตือน และโปรไฟล์ช่างถูกอัปเดตทันที',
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
            ตั้งค่าหน้าปก ชื่อศูนย์ และข้อมูลช่าง ({shopInfo.branchName})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            ปรับแต่งรูปหน้าปก ชื่อศูนย์รับแจ้งซ่อม ข้อความเสียงเตือนสำหรับงานซ่อมแต่ละประเภท พร้อมรูปโปรไฟล์ช่างและรหัสผ่าน
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="pt-4 space-y-4">
        {/* Branch / Shop Cover Image & Center Title Editor */}
        <div className="rounded-2xl border border-sky-200/90 bg-sky-50/40 p-3.5 sm:p-4 space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                หน้าปก &amp; ชื่อศูนย์รับแจ้งซ่อม (หน้าแรกของลิงก์นี้)
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                เปลี่ยนป้ายแบนเนอร์และหัวข้อด้านบนปุ่มแจ้งซ่อมเฉพาะสาขา {shopInfo.branchName} ได้ทันที
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <input
                ref={coverInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => void handleCoverFileChange(e)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 inline-flex items-center gap-1.5 shadow-xs"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                เลือกรูปหน้าปก
              </button>
              {heroCoverImage && (
                <button
                  type="button"
                  onClick={() => setHeroCoverImage('')}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-100 inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  ใช้รูปเริ่มต้น
                </button>
              )}
            </div>
          </div>

          <div className="w-full rounded-xl overflow-hidden bg-white border border-slate-200 p-2">
            <img
              src={heroCoverImage || DEFAULT_COVER_IMAGE_URL}
              alt={`ตัวอย่างหน้าปก ${shopInfo.branchName}`}
              className="w-full h-auto max-h-40 object-contain mx-auto block"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label htmlFor="set-hero-title" className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <Type className="w-3.5 h-3.5 text-sky-600" />
                ชื่อศูนย์รับแจ้งซ่อมบนหน้าแรก (ขึ้นบรรทัดใหม่ได้)
              </label>
              {heroTitle && (
                <button
                  type="button"
                  onClick={() => setHeroTitle('')}
                  className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  ใช้ชื่อเริ่มต้น
                </button>
              )}
            </div>
            <textarea
              id="set-hero-title"
              rows={2}
              maxLength={120}
              value={heroTitle}
              onChange={(e) => setHeroTitle(e.target.value)}
              placeholder={defaultHeroTitle}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 resize-none"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              หากเว้นว่าง ระบบจะแสดงเป็น “{defaultHeroTitle.replace('\n', ' ')}” ({heroTitle.length}/120)
            </p>
          </div>
        </div>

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
              ชื่อช่าง (ใช้ในเสียงแจ้งซ่อม &amp; หน้าลูกค้า)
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

        {/* Customizable Voice Prompts for Any Repair Type */}
        <div className="rounded-2xl border border-indigo-200/90 bg-indigo-50/40 p-3.5 sm:p-4 space-y-4">
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Volume2 className="w-4 h-4 text-indigo-600" />
              กำหนดเสียงเตือนหน้าลูกค้าเอง (ปรับใช้กับงานซ่อมอื่นได้)
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              แก้ไขข้อความเสียงพูดสำหรับปุ่มแจ้งซ่อมหน้าแรก และหน้าเลือกรายการแจ้งซ่อมได้ตามประเภทธุรกิจของคุณ
            </p>
          </div>

          {/* 1. Home repair button voice prompt */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="set-voice-repair-btn"
                className="text-xs font-semibold text-slate-800"
              >
                เสียงเตือนของปุ่มแจ้งซ่อม (หน้าแรก)
              </label>
              <div className="flex items-center gap-1.5 shrink-0">
                {voiceRepairButtonPrompt && (
                  <button
                    type="button"
                    onClick={() => setVoiceRepairButtonPrompt('')}
                    className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    ค่าเริ่มต้น
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    speakThai(
                      voiceRepairButtonPrompt.trim() || DEFAULT_VOICE_REPAIR_BUTTON_PROMPT,
                      { force: true },
                    )
                  }
                  className="min-h-[30px] px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-indigo-700 text-[11px] font-semibold hover:bg-indigo-100 inline-flex items-center gap-1"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  ทดสอบเสียง
                </button>
              </div>
            </div>
            <input
              id="set-voice-repair-btn"
              type="text"
              maxLength={200}
              value={voiceRepairButtonPrompt}
              onChange={(e) => setVoiceRepairButtonPrompt(e.target.value)}
              placeholder={DEFAULT_VOICE_REPAIR_BUTTON_PROMPT}
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {REPAIR_BUTTON_VOICE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setVoiceRepairButtonPrompt(preset)}
                  className="px-2.5 py-1 rounded-lg bg-white border border-indigo-200/80 text-[11px] font-medium text-indigo-800 hover:bg-indigo-100 transition-colors"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Category selection modal voice prompt */}
          <div className="space-y-1.5 pt-2 border-t border-indigo-200/60">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="set-voice-select-item"
                className="text-xs font-semibold text-slate-800"
              >
                เสียงเตือนของหน้าเลือกรายการแจ้ง
              </label>
              <div className="flex items-center gap-1.5 shrink-0">
                {voiceSelectItemPrompt && (
                  <button
                    type="button"
                    onClick={() => setVoiceSelectItemPrompt('')}
                    className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    ค่าเริ่มต้น
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    speakThai(
                      voiceSelectItemPrompt.trim() || DEFAULT_VOICE_SELECT_ITEM_PROMPT,
                      { force: true },
                    )
                  }
                  className="min-h-[30px] px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-indigo-700 text-[11px] font-semibold hover:bg-indigo-100 inline-flex items-center gap-1"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  ทดสอบเสียง
                </button>
              </div>
            </div>
            <input
              id="set-voice-select-item"
              type="text"
              maxLength={200}
              value={voiceSelectItemPrompt}
              onChange={(e) => setVoiceSelectItemPrompt(e.target.value)}
              placeholder={DEFAULT_VOICE_SELECT_ITEM_PROMPT}
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {SELECT_ITEM_VOICE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setVoiceSelectItemPrompt(preset)}
                  className="px-2.5 py-1 rounded-lg bg-white border border-indigo-200/80 text-[11px] font-medium text-indigo-800 hover:bg-indigo-100 transition-colors"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <p className="text-[11px] text-slate-500">
            หากเว้นว่างช่องใด ระบบจะใช้ข้อความเริ่มต้นอัตโนมัติ (สูงสุด 200 ตัวอักษรต่อช่อง)
          </p>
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
          บันทึกการตั้งค่าสาขาและช่าง
        </button>
      </form>
    </section>
  );
}
