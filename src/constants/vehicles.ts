import type { ServiceTypeItem, VehicleTypeId } from '../types/repair';
import { PRESET_JOB_CATEGORIES, suggestIconMetaForLabel } from './serviceIcons';

export interface VehicleOption extends ServiceTypeItem {
  id: VehicleTypeId;
}

export const VEHICLE_OPTIONS: VehicleOption[] = [
  {
    id: 'ebike',
    label: 'จักรยานไฟฟ้า',
    shortLabel: 'จักรยานไฟฟ้า',
    iconKey: 'ebike',
    imageUrl: '/src/assets/images/ev_bicycle_3d_1794886751383.jpg',
    accentColor: '#16a34a',
    enabled: true,
  },
  {
    id: 'etrike',
    label: 'สามล้อไฟฟ้า',
    shortLabel: 'สามล้อไฟฟ้า',
    iconKey: 'etrike',
    imageUrl: '/src/assets/images/ev_tricycle_3d_1794886751306.jpg',
    accentColor: '#dc2626',
    enabled: true,
  },
  {
    id: 'emoto',
    label: 'มอไซไฟฟ้า',
    shortLabel: 'มอไซไฟฟ้า',
    iconKey: 'emoto',
    imageUrl: '/src/assets/images/ev_motorcycle_3d_1794886751564.jpg',
    accentColor: '#0284c7',
    enabled: true,
  },
  {
    id: 'eother',
    label: 'รถไฟฟ้าอื่นๆ',
    shortLabel: 'รถไฟฟ้าอื่นๆ',
    iconKey: 'eother',
    imageUrl: '/src/assets/images/ev_other_3d_1794886751220.jpg',
    accentColor: '#ca8a04',
    enabled: true,
  },
];

export const QUICK_ISSUES: string[] = [
  'แบตไม่เก็บไฟ / ชาร์จไม่เข้า',
  'เปิดไม่ติด / ไฟดับ',
  'เครื่องสะดุด / ทำงานผิดปกติ',
  'สายไฟขาด / ปลั๊กหลวม / น้ำรั่ว',
  'ตรวจเช็คสภาพ / ซ่อมบำรุงทั่วไป',
];

export function getEffectiveServiceTypes(customList?: ServiceTypeItem[]): VehicleOption[] {
  if (Array.isArray(customList) && customList.length > 0) {
    return customList
      .filter((item) => item && item.id && item.label)
      .map((item) => {
        const builtIn = VEHICLE_OPTIONS.find((v) => v.id === item.id);
        return {
          id: item.id,
          label: item.label,
          shortLabel: item.shortLabel || item.label,
          iconKey: item.iconKey || builtIn?.iconKey || suggestIconMetaForLabel(item.label).key,
          accentColor: item.accentColor || builtIn?.accentColor || '#0284c7',
          imageUrl: item.imageUrl ?? builtIn?.imageUrl,
          enabled: item.enabled !== false,
        };
      });
  }
  return VEHICLE_OPTIONS;
}

export function getActiveCustomerServiceTypes(customList?: ServiceTypeItem[]): VehicleOption[] {
  const all = getEffectiveServiceTypes(customList);
  const enabled = all.filter((item) => item.enabled !== false);
  return enabled.length > 0 ? enabled : VEHICLE_OPTIONS;
}

export function resolveServiceOption(
  typeId: string,
  customList?: ServiceTypeItem[],
  fallbackLabel?: string,
): VehicleOption {
  const fromCustom = customList?.find((item) => item.id === typeId);
  const fromBuiltIn = VEHICLE_OPTIONS.find((item) => item.id === typeId);
  const fromPreset = PRESET_JOB_CATEGORIES.find((item) => item.id === typeId);

  if (fromCustom) {
    return {
      ...fromCustom,
      imageUrl: fromCustom.imageUrl ?? fromBuiltIn?.imageUrl,
    };
  }
  if (fromBuiltIn) return fromBuiltIn;
  if (fromPreset) return fromPreset;

  const label = fallbackLabel || 'งานบริการ';
  const meta = suggestIconMetaForLabel(label);
  return {
    id: typeId || 'other_job',
    label,
    shortLabel: label,
    iconKey: meta.key,
    accentColor: meta.defaultColor,
    enabled: true,
  };
}
