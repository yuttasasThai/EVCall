import type { ServiceTypeItem } from '../types/repair';

export interface ServiceIconMeta {
  key: string;
  label: string;
  defaultColor: string;
  bgGradient: string;
  orbTint: string;
  ringColor: string;
  keywords: string[];
}

export const SERVICE_COLOR_PALETTES: Array<{
  id: string;
  label: string;
  hex: string;
  bgClass: string;
  textClass: string;
}> = [
  { id: 'sky', label: 'ฟ้า', hex: '#0284c7', bgClass: 'bg-sky-50', textClass: 'text-sky-600' },
  { id: 'amber', label: 'เหลือง/ทอง', hex: '#d97706', bgClass: 'bg-amber-50', textClass: 'text-amber-600' },
  { id: 'emerald', label: 'เขียว', hex: '#16a34a', bgClass: 'bg-emerald-50', textClass: 'text-emerald-600' },
  { id: 'rose', label: 'แดง', hex: '#dc2626', bgClass: 'bg-rose-50', textClass: 'text-rose-600' },
  { id: 'indigo', label: 'น้ำเงิน', hex: '#4f46e5', bgClass: 'bg-indigo-50', textClass: 'text-indigo-600' },
  { id: 'orange', label: 'ส้ม', hex: '#ea580c', bgClass: 'bg-orange-50', textClass: 'text-orange-600' },
  { id: 'teal', label: 'เขียวอมฟ้า', hex: '#0d9488', bgClass: 'bg-teal-50', textClass: 'text-teal-600' },
  { id: 'slate', label: 'เทาเข้ม', hex: '#475569', bgClass: 'bg-slate-100', textClass: 'text-slate-700' },
];

export const SERVICE_ICON_LIBRARY: ServiceIconMeta[] = [
  {
    key: 'car_radio',
    label: 'วิทยุรถยนต์',
    defaultColor: '#4f46e5',
    bgGradient: 'from-indigo-50 via-sky-50 to-slate-200',
    orbTint: 'rgba(99, 102, 241, 0.16)',
    ringColor: 'ring-indigo-200',
    keywords: ['วิทยุ', 'เครื่องเสียง', 'จอแอนดรอยด์', 'ลำโพงรถ', 'radio', 'audio', 'carplay'],
  },
  {
    key: 'car_cluster',
    label: 'เรือนไมล์รถยนต์',
    defaultColor: '#0284c7',
    bgGradient: 'from-sky-50 via-cyan-50 to-slate-200',
    orbTint: 'rgba(14, 165, 233, 0.18)',
    ringColor: 'ring-sky-200',
    keywords: ['เรือนไมล์', 'หน้าปัด', 'ไมล์รถ', 'เข็มไมล์', 'speedometer', 'cluster', 'odometer'],
  },
  {
    key: 'switching_psu',
    label: 'สวิทชิ่ง Power Supply',
    defaultColor: '#0d9488',
    bgGradient: 'from-teal-50 via-slate-100 to-cyan-100',
    orbTint: 'rgba(13, 148, 136, 0.16)',
    ringColor: 'ring-teal-200',
    keywords: ['สวิทชิ่ง', 'switching', 'power supply', 'psu', 'ซัพพลาย', 'หม้อแปลง', 'adapter'],
  },
  {
    key: 'bitcoin_miner',
    label: 'เครื่อง Bitcoin',
    defaultColor: '#d97706',
    bgGradient: 'from-amber-50 via-yellow-50 to-orange-100',
    orbTint: 'rgba(245, 158, 11, 0.18)',
    ringColor: 'ring-amber-200',
    keywords: ['bitcoin', 'บิทคอยน์', 'บิตคอยน์', 'เครื่องขุด', 'asic', 'miner', 'crypto', 'antminer'],
  },
  {
    key: 'cleaning',
    label: 'ทำความสะอาด',
    defaultColor: '#0284c7',
    bgGradient: 'from-cyan-50 via-sky-50 to-emerald-100',
    orbTint: 'rgba(6, 182, 212, 0.16)',
    ringColor: 'ring-cyan-200',
    keywords: ['ทำความสะอาด', 'ล้าง', 'ซัก', 'ดูดฝุ่น', 'clean', 'wash'],
  },
  {
    key: 'solar_install',
    label: 'ติดตั้งโซล่าเซลล์',
    defaultColor: '#ea580c',
    bgGradient: 'from-amber-50 via-sky-50 to-orange-100',
    orbTint: 'rgba(249, 115, 22, 0.16)',
    ringColor: 'ring-orange-200',
    keywords: ['ติดตั้งโซล่า', 'ติดตั้งโซลาร์', 'ติดแผง', 'เดินระบบโซล่า', 'solar install'],
  },
  {
    key: 'electrical',
    label: 'งานไฟฟ้า',
    defaultColor: '#d97706',
    bgGradient: 'from-amber-50 via-yellow-50 to-sky-100',
    orbTint: 'rgba(245, 158, 11, 0.16)',
    ringColor: 'ring-amber-200',
    keywords: ['ไฟฟ้า', 'ไฟ', 'สายไฟ', 'เบรกเกอร์', 'ตู้ไฟ', 'ปลั๊ก', 'electric'],
  },
  {
    key: 'solar',
    label: 'โซล่าเซลล์',
    defaultColor: '#0284c7',
    bgGradient: 'from-sky-50 via-amber-50 to-sky-100',
    orbTint: 'rgba(2, 132, 199, 0.16)',
    ringColor: 'ring-sky-200',
    keywords: ['โซล่า', 'โซลาร์', 'solar', 'แผง', 'แสงอาทิตย์'],
  },
  {
    key: 'inverter',
    label: 'อินเวอร์เตอร์',
    defaultColor: '#4f46e5',
    bgGradient: 'from-indigo-50 via-sky-50 to-slate-100',
    orbTint: 'rgba(79, 70, 229, 0.16)',
    ringColor: 'ring-indigo-200',
    keywords: ['อินเวอร์เตอร์', 'inverter', 'แปลงไฟ', 'คอนโทรล', 'ชาร์จเจอร์'],
  },
  {
    key: 'car',
    label: 'ซ่อมรถยนต์',
    defaultColor: '#dc2626',
    bgGradient: 'from-rose-50 via-slate-50 to-sky-100',
    orbTint: 'rgba(220, 38, 38, 0.14)',
    ringColor: 'ring-rose-200',
    keywords: ['รถยนต์', 'รถเก๋ง', 'กระบะ', 'รถev', 'car', 'auto'],
  },
  {
    key: 'motorcycle',
    label: 'ซ่อมรถมอเตอร์ไซค์',
    defaultColor: '#0284c7',
    bgGradient: 'from-sky-50 via-white to-blue-100',
    orbTint: 'rgba(2, 132, 199, 0.15)',
    ringColor: 'ring-sky-200',
    keywords: ['มอเตอร์ไซค์', 'มอไซ', 'จักรยานยนต์', 'สกู๊ตเตอร์', 'moto'],
  },
  {
    key: 'plumbing',
    label: 'งานประปา',
    defaultColor: '#0d9488',
    bgGradient: 'from-cyan-50 via-sky-50 to-teal-100',
    orbTint: 'rgba(13, 148, 136, 0.16)',
    ringColor: 'ring-cyan-200',
    keywords: ['ประปา', 'ท่อ', 'ปั๊มน้ำ', 'ก๊อก', 'น้ำรั่ว', 'plumb', 'water'],
  },
  {
    key: 'welding',
    label: 'งานเชื่อม',
    defaultColor: '#ea580c',
    bgGradient: 'from-orange-50 via-amber-50 to-rose-100',
    orbTint: 'rgba(234, 88, 12, 0.16)',
    ringColor: 'ring-orange-200',
    keywords: ['เชื่อม', 'เหล็ก', 'อ๊อก', 'เจียร', 'weld'],
  },
  {
    key: 'construction',
    label: 'งานก่อสร้าง',
    defaultColor: '#d97706',
    bgGradient: 'from-amber-50 via-orange-50 to-stone-100',
    orbTint: 'rgba(217, 119, 6, 0.16)',
    ringColor: 'ring-amber-200',
    keywords: ['ก่อสร้าง', 'ต่อเติม', 'ปูน', 'หลังคา', 'ช่างไม้', 'build', 'construct'],
  },
  {
    key: 'mowing',
    label: 'งานตัดหญ้า',
    defaultColor: '#16a34a',
    bgGradient: 'from-emerald-50 via-lime-50 to-green-100',
    orbTint: 'rgba(22, 163, 74, 0.15)',
    ringColor: 'ring-emerald-200',
    keywords: ['ตัดหญ้า', 'หญ้า', 'สวน', 'ตัดแต่ง', 'mow', 'lawn'],
  },
  {
    key: 'rice_farming',
    label: 'งานทำนา',
    defaultColor: '#ca8a04',
    bgGradient: 'from-yellow-50 via-amber-50 to-emerald-100',
    orbTint: 'rgba(202, 138, 4, 0.16)',
    ringColor: 'ring-yellow-200',
    keywords: ['ทำนา', 'นา', 'ข้าว', 'รถเกี่ยว', 'ไถนา', 'rice'],
  },
  {
    key: 'agriculture',
    label: 'งานเกษตร',
    defaultColor: '#16a34a',
    bgGradient: 'from-green-50 via-emerald-50 to-lime-100',
    orbTint: 'rgba(22, 163, 74, 0.15)',
    ringColor: 'ring-green-200',
    keywords: ['เกษตร', 'ไร่', 'สวน', 'พ่นยา', 'รดน้ำ', 'agri', 'farm'],
  },
  {
    key: 'cctv',
    label: 'งานกล้องวงจรปิด',
    defaultColor: '#475569',
    bgGradient: 'from-slate-100 via-sky-50 to-indigo-100',
    orbTint: 'rgba(71, 85, 105, 0.15)',
    ringColor: 'ring-slate-300',
    keywords: ['กล้อง', 'วงจรปิด', 'cctv', 'camera', 'security'],
  },
  {
    key: 'phone',
    label: 'งานซ่อมโทรศัพท์',
    defaultColor: '#4f46e5',
    bgGradient: 'from-indigo-50 via-violet-50 to-sky-100',
    orbTint: 'rgba(79, 70, 229, 0.15)',
    ringColor: 'ring-indigo-200',
    keywords: ['โทรศัพท์', 'มือถือ', 'สมาร์ทโฟน', 'จอแตก', 'phone', 'mobile'],
  },
  {
    key: 'it',
    label: 'งานซ่อม IT',
    defaultColor: '#0284c7',
    bgGradient: 'from-sky-50 via-indigo-50 to-slate-100',
    orbTint: 'rgba(2, 132, 199, 0.15)',
    ringColor: 'ring-sky-200',
    keywords: ['it', 'ไอที', 'คอม', 'คอมพิวเตอร์', 'โน้ตบุ๊ค', 'เน็ต', 'wifi', 'printer'],
  },
  {
    key: 'onsite',
    label: 'งาน Service นอกสถานที่',
    defaultColor: '#0d9488',
    bgGradient: 'from-teal-50 via-sky-50 to-emerald-100',
    orbTint: 'rgba(13, 148, 136, 0.15)',
    ringColor: 'ring-teal-200',
    keywords: ['service', 'นอกสถานที่', 'บริการ', 'ฉุกเฉิน', 'เคลื่อนที่', 'onsite'],
  },
  {
    key: 'maintenance',
    label: 'งานซ่อมบำรุง',
    defaultColor: '#0284c7',
    bgGradient: 'from-sky-50 via-slate-50 to-teal-100',
    orbTint: 'rgba(2, 132, 199, 0.15)',
    ringColor: 'ring-sky-200',
    keywords: ['ซ่อมบำรุง', 'บำรุงรักษา', 'เช็คระยะ', 'ล้างแอร์', 'แอร์', 'maintenance'],
  },
  {
    key: 'other',
    label: 'งานอื่นๆ',
    defaultColor: '#475569',
    bgGradient: 'from-slate-50 via-amber-50 to-slate-100',
    orbTint: 'rgba(71, 85, 105, 0.14)',
    ringColor: 'ring-slate-200',
    keywords: ['อื่นๆ', 'ทั่วไป', 'เบ็ดเตล็ด', 'other'],
  },
  {
    key: 'ebike',
    label: 'จักรยานไฟฟ้า',
    defaultColor: '#16a34a',
    bgGradient: 'from-emerald-50 via-white to-sky-100',
    orbTint: 'rgba(22, 163, 74, 0.14)',
    ringColor: 'ring-emerald-200',
    keywords: ['จักรยานไฟฟ้า', 'ebike'],
  },
  {
    key: 'etrike',
    label: 'สามล้อไฟฟ้า',
    defaultColor: '#dc2626',
    bgGradient: 'from-rose-50 via-white to-amber-100',
    orbTint: 'rgba(220, 38, 38, 0.14)',
    ringColor: 'ring-rose-200',
    keywords: ['สามล้อ', 'etrike'],
  },
  {
    key: 'emoto',
    label: 'มอไซไฟฟ้า',
    defaultColor: '#0284c7',
    bgGradient: 'from-sky-50 via-white to-blue-100',
    orbTint: 'rgba(2, 132, 199, 0.14)',
    ringColor: 'ring-sky-200',
    keywords: ['มอไซไฟฟ้า', 'emoto'],
  },
  {
    key: 'eother',
    label: 'รถไฟฟ้าอื่นๆ',
    defaultColor: '#ca8a04',
    bgGradient: 'from-amber-50 via-white to-yellow-100',
    orbTint: 'rgba(202, 138, 4, 0.14)',
    ringColor: 'ring-amber-200',
    keywords: ['รถไฟฟ้า', 'eother'],
  },
];

export const PRESET_JOB_CATEGORIES: ServiceTypeItem[] = [
  { id: 'car_radio', label: 'วิทยุรถยนต์', shortLabel: 'วิทยุรถยนต์', iconKey: 'car_radio', accentColor: '#4f46e5', enabled: true },
  { id: 'car_cluster', label: 'เรือนไมล์รถยนต์', shortLabel: 'เรือนไมล์รถยนต์', iconKey: 'car_cluster', accentColor: '#0284c7', enabled: true },
  { id: 'switching_psu', label: 'สวิทชิ่ง Power Supply', shortLabel: 'สวิทชิ่ง PSU', iconKey: 'switching_psu', accentColor: '#0d9488', enabled: true },
  { id: 'bitcoin_miner', label: 'เครื่อง Bitcoin', shortLabel: 'เครื่อง Bitcoin', iconKey: 'bitcoin_miner', accentColor: '#d97706', enabled: true },
  { id: 'cleaning', label: 'ทำความสะอาด', shortLabel: 'ทำความสะอาด', iconKey: 'cleaning', accentColor: '#0284c7', enabled: true },
  { id: 'solar_install', label: 'ติดตั้งโซล่าเซลล์', shortLabel: 'ติดตั้งโซล่าเซลล์', iconKey: 'solar_install', accentColor: '#ea580c', enabled: true },
  { id: 'electrical', label: 'งานไฟฟ้า', shortLabel: 'งานไฟฟ้า', iconKey: 'electrical', accentColor: '#d97706', enabled: true },
  { id: 'solar', label: 'โซล่าเซลล์', shortLabel: 'โซล่าเซลล์', iconKey: 'solar', accentColor: '#0284c7', enabled: true },
  { id: 'inverter', label: 'อินเวอร์เตอร์', shortLabel: 'อินเวอร์เตอร์', iconKey: 'inverter', accentColor: '#4f46e5', enabled: true },
  { id: 'car_repair', label: 'ซ่อมรถยนต์', shortLabel: 'ซ่อมรถยนต์', iconKey: 'car', accentColor: '#dc2626', enabled: true },
  { id: 'moto_repair', label: 'ซ่อมรถมอเตอร์ไซค์', shortLabel: 'ซ่อมมอเตอร์ไซค์', iconKey: 'motorcycle', accentColor: '#0284c7', enabled: true },
  { id: 'plumbing', label: 'งานประปา', shortLabel: 'งานประปา', iconKey: 'plumbing', accentColor: '#0d9488', enabled: true },
  { id: 'welding', label: 'งานเชื่อม', shortLabel: 'งานเชื่อม', iconKey: 'welding', accentColor: '#ea580c', enabled: true },
  { id: 'construction', label: 'งานก่อสร้าง', shortLabel: 'งานก่อสร้าง', iconKey: 'construction', accentColor: '#d97706', enabled: true },
  { id: 'mowing', label: 'งานตัดหญ้า', shortLabel: 'งานตัดหญ้า', iconKey: 'mowing', accentColor: '#16a34a', enabled: true },
  { id: 'rice_farming', label: 'งานทำนา', shortLabel: 'งานทำนา', iconKey: 'rice_farming', accentColor: '#ca8a04', enabled: true },
  { id: 'agriculture', label: 'งานเกษตร', shortLabel: 'งานเกษตร', iconKey: 'agriculture', accentColor: '#16a34a', enabled: true },
  { id: 'cctv', label: 'งานกล้องวงจรปิด', shortLabel: 'กล้องวงจรปิด', iconKey: 'cctv', accentColor: '#475569', enabled: true },
  { id: 'phone_repair', label: 'งานซ่อมโทรศัพท์', shortLabel: 'ซ่อมโทรศัพท์', iconKey: 'phone', accentColor: '#4f46e5', enabled: true },
  { id: 'it_repair', label: 'งานซ่อม IT', shortLabel: 'งานซ่อม IT', iconKey: 'it', accentColor: '#0284c7', enabled: true },
  { id: 'onsite_service', label: 'งาน Service นอกสถานที่', shortLabel: 'Service นอกสถานที่', iconKey: 'onsite', accentColor: '#0d9488', enabled: true },
  { id: 'maintenance', label: 'งานซ่อมบำรุง', shortLabel: 'งานซ่อมบำรุง', iconKey: 'maintenance', accentColor: '#0284c7', enabled: true },
  { id: 'other_job', label: 'งานอื่นๆ', shortLabel: 'งานอื่นๆ', iconKey: 'other', accentColor: '#475569', enabled: true },
];

export function suggestIconMetaForLabel(label: string): ServiceIconMeta {
  const q = label.trim().toLowerCase();
  if (!q) {
    return SERVICE_ICON_LIBRARY.find((m) => m.key === 'other') || SERVICE_ICON_LIBRARY[0];
  }
  for (const meta of SERVICE_ICON_LIBRARY) {
    if (meta.keywords.some((kw) => q.includes(kw))) {
      return meta;
    }
  }
  return SERVICE_ICON_LIBRARY.find((m) => m.key === 'maintenance') || SERVICE_ICON_LIBRARY[0];
}

export function getIconMeta(iconKey?: string): ServiceIconMeta {
  return (
    SERVICE_ICON_LIBRARY.find((m) => m.key === iconKey) ||
    SERVICE_ICON_LIBRARY.find((m) => m.key === 'other') ||
    SERVICE_ICON_LIBRARY[0]
  );
}
