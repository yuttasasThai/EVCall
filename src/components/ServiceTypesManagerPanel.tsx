import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  LayoutGrid,
  Loader2,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  PRESET_JOB_CATEGORIES,
  SERVICE_ICON_LIBRARY,
  suggestIconMetaForLabel,
} from '../constants/serviceIcons';
import {
  getEffectiveServiceTypes,
  VEHICLE_OPTIONS,
  type VehicleOption,
} from '../constants/vehicles';
import type { PublicShopInfo, ServiceTypeItem } from '../types/repair';
import { apiUpdateTechSettings } from '../utils/apiClient';
import { ServiceIconOrb, ServiceIconThumb } from './ServiceIcon';

interface ServiceTypesManagerPanelProps {
  shopInfo: PublicShopInfo;
  authHeaders: Record<string, string>;
  onUpdated: (shop: PublicShopInfo) => void;
}

export function ServiceTypesManagerPanel({
  shopInfo,
  authHeaders,
  onUpdated,
}: ServiceTypesManagerPanelProps) {
  const [items, setItems] = useState<VehicleOption[]>(() =>
    getEffectiveServiceTypes(shopInfo.serviceTypes),
  );
  const [newLabel, setNewLabel] = useState('');
  const [selectedIconKey, setSelectedIconKey] = useState('car_radio');
  const [manualIconPicked, setManualIconPicked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setItems(getEffectiveServiceTypes(shopInfo.serviceTypes));
  }, [shopInfo.branchCode, shopInfo.serviceTypes]);

  const handleLabelChange = (val: string) => {
    setNewLabel(val);
    if (!manualIconPicked) {
      const suggested = suggestIconMetaForLabel(val);
      setSelectedIconKey(suggested.key);
    }
  };

  const persistList = async (nextItems: VehicleOption[], okMessage: string) => {
    if (nextItems.filter((i) => i.enabled !== false).length === 0) {
      setFeedback({ type: 'err', text: 'ต้องเปิดใช้งานชนิดงานอย่างน้อย 1 รายการครับ' });
      return;
    }
    if (nextItems.length > 40) {
      setFeedback({ type: 'err', text: 'รองรับชนิดงานสูงสุด 40 รายการต่อสาขาครับ' });
      return;
    }

    const prevItems = items;
    setItems(nextItems);
    setSaving(true);
    setFeedback(null);

    try {
      const payloadList: ServiceTypeItem[] = nextItems.map((i) => ({
        id: i.id,
        label: i.label,
        shortLabel: i.shortLabel || i.label,
        iconKey: i.iconKey,
        accentColor: i.accentColor,
        ...(i.imageUrl ? { imageUrl: i.imageUrl } : {}),
        enabled: i.enabled !== false,
      }));

      const updatedShop = await apiUpdateTechSettings(
        {
          branchCode: shopInfo.branchCode,
          serviceTypes: payloadList,
        },
        authHeaders,
      );
      onUpdated(updatedShop);
      setFeedback({ type: 'ok', text: okMessage });
    } catch (err) {
      setItems(prevItems);
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'ไม่สามารถบันทึกชนิดงานได้',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAddCustom = async (e: FormEvent) => {
    e.preventDefault();
    const clean = newLabel.trim().slice(0, 60);
    if (!clean) {
      setFeedback({ type: 'err', text: 'กรุณากรอกชื่อชนิดงานที่ต้องการเพิ่ม' });
      return;
    }
    if (items.some((i) => i.label.trim().toLowerCase() === clean.toLowerCase())) {
      setFeedback({ type: 'err', text: `มีชนิดงาน "${clean}" อยู่ในรายการแล้ว` });
      return;
    }
    if (items.length >= 40) {
      setFeedback({ type: 'err', text: 'เพิ่มชนิดงานครบ 40 รายการแล้ว' });
      return;
    }

    const iconMeta =
      SERVICE_ICON_LIBRARY.find((m) => m.key === selectedIconKey) ||
      suggestIconMetaForLabel(clean);
    const builtInPhoto = VEHICLE_OPTIONS.find((v) => v.id === iconMeta.key)?.imageUrl;

    const newItem: VehicleOption = {
      id: `job_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      label: clean,
      shortLabel: clean.slice(0, 32),
      iconKey: iconMeta.key,
      accentColor: iconMeta.defaultColor,
      ...(builtInPhoto ? { imageUrl: builtInPhoto } : {}),
      enabled: true,
    };

    setNewLabel('');
    setManualIconPicked(false);
    await persistList([...items, newItem], `เพิ่มชนิดงาน "${clean}" พร้อมไอคอนเรียบร้อยแล้ว`);
  };

  const handleAddPreset = async (preset: ServiceTypeItem) => {
    const existingIdx = items.findIndex(
      (i) => i.id === preset.id || i.label.trim() === preset.label.trim(),
    );
    if (existingIdx !== -1) {
      // If hidden, enable it instead
      if (items[existingIdx].enabled === false) {
        const next = items.map((item, idx) =>
          idx === existingIdx ? { ...item, enabled: true } : item,
        );
        await persistList(next, `เปิดใช้งาน "${preset.label}" เรียบร้อยแล้ว`);
      }
      return;
    }
    if (items.length >= 40) {
      setFeedback({ type: 'err', text: 'รองรับชนิดงานสูงสุด 40 รายการครับ' });
      return;
    }

    const next = [...items, { ...preset, enabled: true }];
    await persistList(next, `เพิ่ม "${preset.label}" เข้าหน้ารับแจ้งซ่อมเรียบร้อยแล้ว`);
  };

  const handleAddAllMissingPresets = async () => {
    const existingKeys = new Set(items.map((i) => i.id));
    const existingLabels = new Set(items.map((i) => i.label.trim().toLowerCase()));
    const missing = PRESET_JOB_CATEGORIES.filter(
      (p) => !existingKeys.has(p.id) && !existingLabels.has(p.label.trim().toLowerCase()),
    );
    if (missing.length === 0) {
      setFeedback({
        type: 'ok',
        text: `เพิ่มชนิดงานยอดนิยมครบทั้ง ${PRESET_JOB_CATEGORIES.length} งานเรียบร้อยแล้วครับ`,
      });
      return;
    }
    const availableSlots = Math.max(0, 40 - items.length);
    const toAdd = missing.slice(0, availableSlots).map((p) => ({ ...p, enabled: true }));
    if (toAdd.length === 0) {
      setFeedback({ type: 'err', text: 'รายการเต็ม 40 ชนิดงานแล้ว' });
      return;
    }
    await persistList(
      [...items, ...toAdd],
      `เพิ่มชนิดงานยอดนิยม ${toAdd.length} รายการพร้อมไอคอนเรียบร้อยแล้ว`,
    );
  };

  const handleToggleEnabled = async (id: string) => {
    const next = items.map((item) =>
      item.id === id ? { ...item, enabled: item.enabled === false } : item,
    );
    await persistList(next, 'อัปเดตสถานะการแสดงผลชนิดงานแล้ว');
  };

  const handleMove = async (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    await persistList(next, 'จัดเรียงลำดับชนิดงานเรียบร้อยแล้ว');
  };

  const handleDelete = async (item: VehicleOption) => {
    const next = items.filter((i) => i.id !== item.id);
    if (next.filter((i) => i.enabled !== false).length === 0) {
      setFeedback({ type: 'err', text: 'ต้องเหลือชนิดงานที่เปิดใช้งานอย่างน้อย 1 รายการ' });
      return;
    }
    await persistList(next, `ลบชนิดงาน "${item.label}" แล้ว`);
  };

  const handleResetDefaults = async () => {
    await persistList(VEHICLE_OPTIONS, 'คืนค่าชนิดงานเริ่มต้น (รถไฟฟ้า 4 ประเภท) เรียบร้อยแล้ว');
  };

  const enabledCount = items.filter((i) => i.enabled !== false).length;
  const existingLabelSet = new Set(items.map((i) => i.label.trim().toLowerCase()));
  const existingIdSet = new Set(items.map((i) => i.id));
  const missingPresetCount = PRESET_JOB_CATEGORIES.filter(
    (p) => !existingIdSet.has(p.id) && !existingLabelSet.has(p.label.trim().toLowerCase()),
  ).length;

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center shrink-0">
            <LayoutGrid className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              จัดการชนิดงานและสร้างไอคอนบริการ ({shopInfo.branchName})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              เปิดแสดงหน้าลูกค้า {enabledCount} จากทั้งหมด {items.length} ชนิดงาน (สูงสุด 40 รายการ)
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => void handleResetDefaults()}
          className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 inline-flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          คืนค่ารถไฟฟ้า 4 ชนิด
        </button>
      </div>

      {feedback && (
        <div
          className={`rounded-xl px-3.5 py-2.5 text-xs font-medium border ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Create Custom Job Type + Custom Icon Builder */}
      <form
        onSubmit={(e) => void handleAddCustom(e)}
        className="rounded-2xl border border-sky-200/80 bg-sky-50/40 p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-sky-600" />
              เพิ่มชนิดงานใหม่ &amp; เลือกไอคอน
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              พิมพ์ชื่องาน ระบบจะจับคู่ไอคอนให้อัตโนมัติ หรือแตะเลือกไอคอนด้านล่างได้ตามต้องการ
            </p>
          </div>
          <div className="flex items-center gap-3 self-start sm:self-center">
            <ServiceIconOrb
              iconKey={selectedIconKey}
              imageUrl={VEHICLE_OPTIONS.find((v) => v.id === selectedIconKey)?.imageUrl}
              label={newLabel || 'ตัวอย่างไอคอน'}
              size="md"
            />
            <div className="min-w-0">
              <span className="text-[11px] font-medium text-sky-700 block">ตัวอย่าง 3D</span>
              <span className="text-xs font-bold text-slate-800 truncate block max-w-[140px]">
                {newLabel.trim() ||
                  SERVICE_ICON_LIBRARY.find((m) => m.key === selectedIconKey)?.label ||
                  'ตัวอย่างไอคอน'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={newLabel}
            onChange={(e) => handleLabelChange(e.target.value)}
            maxLength={60}
            placeholder="พิมพ์ชื่อชนิดงาน เช่น วิทยุรถยนต์, เรือนไมล์, สวิทชิ่ง, เครื่อง Bitcoin..."
            className="flex-1 min-w-0 h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
          <button
            type="submit"
            disabled={saving}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 shrink-0 disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            เพิ่มชนิดงานนี้
          </button>
        </div>

        {/* Visual Icon Picker */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-700">
            เลือกไอคอนประจำชนิดงาน ({SERVICE_ICON_LIBRARY.length} แบบ 3D มีมิติ)
          </p>
          <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
            {SERVICE_ICON_LIBRARY.map((meta) => {
              const isSelected = selectedIconKey === meta.key;
              const builtInPhoto = VEHICLE_OPTIONS.find((v) => v.id === meta.key)?.imageUrl;
              return (
                <button
                  key={meta.key}
                  type="button"
                  onClick={() => {
                    setSelectedIconKey(meta.key);
                    setManualIconPicked(true);
                  }}
                  className={`flex flex-col items-center gap-1 p-2 rounded-xl border text-center transition-all ${
                    isSelected
                      ? 'border-sky-500 bg-white ring-2 ring-sky-500/20 shadow-xs'
                      : 'border-slate-200/80 bg-white/70 hover:bg-white hover:border-slate-300'
                  }`}
                >
                  <ServiceIconThumb
                    iconKey={meta.key}
                    imageUrl={builtInPhoto}
                    label={meta.label}
                    size="xs"
                  />
                  <span className="text-[10px] font-medium text-slate-700 leading-tight line-clamp-1 w-full">
                    {meta.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </form>

      {/* Quick-Add 17 Popular Presets */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              ชุดชนิดงานยอดนิยมพร้อมไอคอน ({PRESET_JOB_CATEGORIES.length} ประเภทงานช่าง อิเล็กทรอนิกส์ &amp; เกษตร)
            </h3>
            <p className="text-xs text-slate-500">
              แตะเพื่อเพิ่มเข้ารายการทันที หรือกดเพิ่มทั้งหมดในปุ่มเดียว
            </p>
          </div>
          {missingPresetCount > 0 && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleAddAllMissingPresets()}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors inline-flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-60"
            >
              <Plus className="w-3.5 h-3.5" />
              เพิ่มทั้งหมด ({missingPresetCount} งาน)
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
          {PRESET_JOB_CATEGORIES.map((preset) => {
            const added =
              existingIdSet.has(preset.id) ||
              existingLabelSet.has(preset.label.trim().toLowerCase());
            return (
              <button
                key={preset.id}
                type="button"
                disabled={saving || added}
                onClick={() => void handleAddPreset(preset)}
                className={`min-h-[52px] px-2.5 py-2 rounded-xl border text-left flex items-center gap-2.5 transition-all ${
                  added
                    ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900 cursor-default'
                    : 'border-slate-200 bg-white hover:border-sky-300 hover:bg-sky-50/50 active:scale-[0.98]'
                }`}
              >
                <ServiceIconThumb
                  iconKey={preset.iconKey}
                  label={preset.label}
                  size="xs"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-800 truncate">{preset.label}</p>
                  <p className="text-[10px] text-slate-500">
                    {added ? (
                      <span className="inline-flex items-center gap-0.5 text-emerald-700 font-semibold">
                        <Check className="w-3 h-3" /> เพิ่มแล้ว
                      </span>
                    ) : (
                      '+ แตะเพื่อเพิ่ม'
                    )}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Configured List */}
      <div className="space-y-2.5 pt-2 border-t border-slate-100">
        <h3 className="text-sm font-bold text-slate-900">
          รายการชนิดงานที่ลูกค้าจะเห็นในหน้าแจ้งซ่อม ({items.length})
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {items.map((item, idx) => {
            const isEnabled = item.enabled !== false;
            return (
              <div
                key={item.id}
                className={`rounded-xl border p-2.5 sm:p-3 flex items-center justify-between gap-2.5 transition-colors ${
                  isEnabled
                    ? 'border-slate-200 bg-white'
                    : 'border-slate-200 bg-slate-50/80 opacity-65'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <ServiceIconOrb
                    iconKey={item.iconKey}
                    imageUrl={item.imageUrl}
                    label={item.label}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{item.label}</p>
                    <p className="text-[11px] text-slate-500">
                      {isEnabled ? 'แสดงให้ลูกค้าเลือก' : 'ซ่อนอยู่'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={saving || idx === 0}
                    onClick={() => void handleMove(idx, -1)}
                    aria-label={`เลื่อน ${item.label} ขึ้น`}
                    className="w-8 h-8 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 flex items-center justify-center disabled:opacity-30"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={saving || idx === items.length - 1}
                    onClick={() => void handleMove(idx, 1)}
                    aria-label={`เลื่อน ${item.label} ลง`}
                    className="w-8 h-8 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 flex items-center justify-center disabled:opacity-30"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleToggleEnabled(item.id)}
                    aria-label={isEnabled ? `ซ่อน ${item.label}` : `แสดง ${item.label}`}
                    title={isEnabled ? 'ซ่อนจากหน้าลูกค้า' : 'เปิดแสดงหน้าลูกค้า'}
                    className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors ${
                      isEnabled
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-100'
                    }`}
                  >
                    {isEnabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleDelete(item)}
                    aria-label={`ลบ ${item.label}`}
                    className="w-8 h-8 rounded-lg border border-rose-200 bg-rose-50/70 text-rose-600 hover:bg-rose-100 flex items-center justify-center disabled:opacity-40"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
