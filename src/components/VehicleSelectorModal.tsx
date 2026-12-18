import { Search, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { VEHICLE_OPTIONS, type VehicleOption } from '../constants/vehicles';
import { RippleButton, RippleLayer, useInkRipple } from './InkRipple';
import { ServiceIconOrb } from './ServiceIcon';

interface VehicleSelectorModalProps {
  serviceTypes: VehicleOption[];
  onSelect: (vehicle: VehicleOption) => void;
  onClose: () => void;
}

function ServiceOrbButton({
  vehicle,
  compact,
  onSelect,
}: {
  vehicle: VehicleOption;
  compact: boolean;
  onSelect: (vehicle: VehicleOption) => void;
}) {
  const { ripples, isPressed, triggerRipple, releaseRipple } = useInkRipple();

  return (
    <button
      type="button"
      data-pressed={isPressed ? 'true' : undefined}
      onPointerDown={triggerRipple}
      onPointerUp={releaseRipple}
      onPointerLeave={releaseRipple}
      onPointerCancel={releaseRipple}
      onClick={() => onSelect(vehicle)}
      aria-label={`เลือก ${vehicle.label}`}
      className="group min-w-0 w-full flex flex-col items-center gap-2 py-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-2xl relative"
    >
      <div className="relative flex items-center justify-center rounded-full overflow-hidden">
        <ServiceIconOrb
          iconKey={vehicle.iconKey}
          imageUrl={vehicle.imageUrl}
          label={vehicle.label}
          size={compact ? 'md' : 'lg'}
        />
        <RippleLayer ripples={ripples} tone="brand" />
      </div>

      <span className="w-full text-xs sm:text-sm font-semibold text-slate-800 group-hover:text-sky-700 text-center leading-snug transition-colors line-clamp-2 px-1">
        {vehicle.shortLabel || vehicle.label}
      </span>
    </button>
  );
}

export function VehicleSelectorModal({
  serviceTypes,
  onSelect,
  onClose,
}: VehicleSelectorModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const items = serviceTypes.length > 0 ? serviceTypes : VEHICLE_OPTIONS;

  const isOnlyBuiltInEv = useMemo(() => {
    const builtInIds = new Set(VEHICLE_OPTIONS.map((v) => v.id));
    return items.every((item) => builtInIds.has(item.id));
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        i.shortLabel.toLowerCase().includes(q),
    );
  }, [items, searchQuery]);

  const isExpanded = items.length > 4;
  const compact = items.length > 6;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vehicle-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.98 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className={`w-full ${
          isExpanded ? 'sm:max-w-2xl' : 'sm:max-w-lg'
        } max-h-[90dvh] flex flex-col bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden`}
      >
        <div className="sm:hidden w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-2.5 shrink-0" />

        <div className="flex items-center justify-between gap-2 px-4 sm:px-6 pt-3.5 pb-3 border-b border-slate-100 shrink-0">
          <div className="min-w-0">
            <h2
              id="vehicle-modal-title"
              className="text-base sm:text-lg font-semibold text-slate-900 truncate"
            >
              {isOnlyBuiltInEv
                ? 'เลือกชนิดรถไฟฟ้าที่ต้องการซ่อม'
                : 'เลือกชนิดงานที่ต้องการแจ้งซ่อม / บริการ'}
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
              แตะที่ไอคอนวงกลมเพื่อกรอกอาการและปักหมุด ({items.length} ประเภท)
            </p>
          </div>
          <RippleButton
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </RippleButton>
        </div>

        {items.length > 8 && (
          <div className="px-4 sm:px-6 pt-3 pb-1 shrink-0">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาชนิดงาน เช่น ไฟฟ้า, โซล่าเซลล์, รถยนต์..."
                className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>
        )}

        <div className="px-4 py-5 sm:p-6 overflow-y-auto">
          {filteredItems.length === 0 ? (
            <div className="py-10 text-center text-xs sm:text-sm text-slate-500">
              ไม่พบชนิดงานที่ค้นหา
            </div>
          ) : (
            <div
              className={`grid ${
                isExpanded
                  ? 'grid-cols-3 sm:grid-cols-4 gap-x-3 gap-y-4 sm:gap-5'
                  : 'grid-cols-2 gap-x-4 gap-y-5 sm:gap-6 max-w-sm sm:max-w-md mx-auto'
              } w-full`}
            >
              {filteredItems.map((vehicle) => (
                <ServiceOrbButton
                  key={vehicle.id}
                  vehicle={vehicle}
                  compact={compact}
                  onSelect={onSelect}
                />
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
