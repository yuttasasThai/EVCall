import { useId, useState } from 'react';
import { getIconMeta } from '../constants/serviceIcons';

interface ServiceIconGraphicProps {
  iconKey?: string;
  imageUrl?: string;
  label?: string;
  accentColor?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

function CustomCraftVector({ iconKey }: { iconKey: string }) {
  const uid = useId().replace(/:/g, '');
  const id = (name: string) => `${uid}-${name}`;

  switch (iconKey) {
    case 'car_radio':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={id('chassis')} x1="8" y1="14" x2="56" y2="50" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#475569" />
              <stop offset="50%" stopColor="#1E293B" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>
            <linearGradient id={id('screen')} x1="18" y1="18" x2="50" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0F172A" />
              <stop offset="55%" stopColor="#1E1B4B" />
              <stop offset="100%" stopColor="#0C4A6E" />
            </linearGradient>
            <linearGradient id={id('eq')} x1="25" y1="22" x2="46" y2="38" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#818CF8" />
            </linearGradient>
            <radialGradient id={id('knob')} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="55%" stopColor="#94A3B8" />
              <stop offset="100%" stopColor="#334155" />
            </radialGradient>
          </defs>
          <ellipse cx="32" cy="53" rx="22" ry="3.5" fill="#0F172A" fillOpacity="0.16" />
          <rect x="7" y="15" width="50" height="34" rx="7" fill={`url(#${id('chassis')})`} stroke="#94A3B8" strokeWidth="1.6" />
          <rect x="9" y="16.5" width="46" height="2" rx="1" fill="#FFFFFF" fillOpacity="0.22" />
          {/* 2-DIN OLED Screen */}
          <rect x="19" y="19" width="33" height="24" rx="4" fill={`url(#${id('screen')})`} stroke="#38BDF8" strokeOpacity="0.55" strokeWidth="1.4" />
          {/* Diagonal glass glare */}
          <path d="M21 21H37L25 39H21V21Z" fill="#FFFFFF" fillOpacity="0.08" />
          {/* Glowing Audio Equalizer & Wave */}
          <rect x="24" y="29" width="3" height="9" rx="1.5" fill={`url(#${id('eq')})`} />
          <rect x="29" y="24" width="3" height="14" rx="1.5" fill="#38BDF8" />
          <rect x="34" y="27" width="3" height="11" rx="1.5" fill="#22D3EE" />
          <rect x="39" y="22" width="3" height="16" rx="1.5" fill="#818CF8" />
          <rect x="44" y="28" width="3" height="10" rx="1.5" fill="#38BDF8" />
          {/* Rotary Volume Knob */}
          <circle cx="13.5" cy="27" r="4.2" fill={`url(#${id('knob')})`} stroke="#0F172A" strokeWidth="1.2" />
          <circle cx="13.5" cy="27" r="2.2" fill="#1E293B" />
          <circle cx="14.4" cy="25.8" r="0.8" fill="#38BDF8" />
          {/* Tactile illuminated dock buttons */}
          <rect x="11" y="35" width="5" height="2.4" rx="1.2" fill="#38BDF8" />
          <rect x="11" y="39.5" width="5" height="2.4" rx="1.2" fill="#A5B4FC" />
          <circle cx="25" cy="46" r="1.3" fill="#38BDF8" />
          <circle cx="31" cy="46" r="1.3" fill="#94A3B8" />
          <circle cx="37" cy="46" r="1.3" fill="#94A3B8" />
        </svg>
      );

    case 'car_cluster':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={id('hood')} x1="8" y1="14" x2="56" y2="50" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="50%" stopColor="#0F172A" />
              <stop offset="100%" stopColor="#020617" />
            </linearGradient>
            <radialGradient id={id('dial')} cx="50%" cy="45%" r="55%">
              <stop offset="0%" stopColor="#0C4A6E" />
              <stop offset="70%" stopColor="#0F172A" />
              <stop offset="100%" stopColor="#020617" />
            </radialGradient>
            <linearGradient id={id('arc')} x1="12" y1="22" x2="34" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#22D3EE" />
              <stop offset="60%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#818CF8" />
            </linearGradient>
          </defs>
          <ellipse cx="32" cy="52" rx="23" ry="3.5" fill="#0F172A" fillOpacity="0.16" />
          {/* Curved 3D Dashboard Hood */}
          <path d="M8 39C8 24 17 16 32 16C47 16 56 24 56 39C56 44 52 48 47 48H17C12 48 8 44 8 39Z" fill={`url(#${id('hood')})`} stroke="#94A3B8" strokeWidth="1.6" />
          <path d="M16 20C21 17.5 43 17.5 48 20" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1.5" strokeLinecap="round" />
          {/* Left Speedometer Dial */}
          <circle cx="21" cy="34" r="10.5" fill={`url(#${id('dial')})`} stroke="#475569" strokeWidth="1.5" />
          <path d="M13.8 39A8.5 8.5 0 1 1 28.2 39" stroke={`url(#${id('arc')})`} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M21 34L26.5 27.5" stroke="#FB7185" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="21" cy="34" r="2.1" fill="#F8FAFC" />
          {/* Right Tachometer Dial */}
          <circle cx="43" cy="34" r="10.5" fill={`url(#${id('dial')})`} stroke="#475569" strokeWidth="1.5" />
          <path d="M35.8 39A8.5 8.5 0 1 1 50.2 39" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M47 26.8A8.5 8.5 0 0 1 50.2 39" stroke="#F43F5E" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M43 34L48 30" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
          <circle cx="43" cy="34" r="2" fill="#F8FAFC" />
          {/* Center OLED Trip Display */}
          <rect x="27" y="25" width="10" height="16" rx="2.5" fill="#020617" stroke="#38BDF8" strokeOpacity="0.7" strokeWidth="1.2" />
          <path d="M29.5 30H34.5M30 34H34" stroke="#22D3EE" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="32" cy="38" r="1.1" fill="#10B981" />
        </svg>
      );

    case 'switching_psu':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={id('metal')} x1="10" y1="12" x2="52" y2="50" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="45%" stopColor="#CBD5E1" />
              <stop offset="100%" stopColor="#64748B" />
            </linearGradient>
            <linearGradient id={id('side')} x1="48" y1="16" x2="56" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#94A3B8" />
              <stop offset="100%" stopColor="#334155" />
            </linearGradient>
            <radialGradient id={id('fan')} cx="45%" cy="40%" r="55%">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="100%" stopColor="#0F172A" />
            </radialGradient>
          </defs>
          <ellipse cx="32" cy="54" rx="21" ry="3.2" fill="#0F172A" fillOpacity="0.16" />
          {/* 3D Side Extrusion */}
          <path d="M47 13L54 17V47L47 51V13Z" fill={`url(#${id('side')})`} stroke="#334155" strokeWidth="1.4" strokeLinejoin="round" />
          {/* Brushed Aluminum Front Case */}
          <rect x="10" y="13" width="38" height="38" rx="4" fill={`url(#${id('metal')})`} stroke="#334155" strokeWidth="1.8" />
          {/* Perforated Honeycomb Vent Slots */}
          <circle cx="15" cy="18" r="1.2" fill="#475569" />
          <circle cx="20" cy="18" r="1.2" fill="#475569" />
          <circle cx="25" cy="18" r="1.2" fill="#475569" />
          <circle cx="30" cy="18" r="1.2" fill="#475569" />
          {/* Turbine Cooling Fan Cutout */}
          <circle cx="26" cy="31" r="10" fill={`url(#${id('fan')})`} stroke="#475569" strokeWidth="1.6" />
          <path d="M26 23C29 24.5 29.5 28 26 31C22.5 28 23 24.5 26 23Z" fill="#64748B" />
          <path d="M34 31C32.5 34 29 34.5 26 31C29 27.5 32.5 28 34 31Z" fill="#94A3B8" />
          <path d="M26 39C23 37.5 22.5 34 26 31C29.5 34 29 37.5 26 39Z" fill="#64748B" />
          <path d="M18 31C19.5 28 23 27.5 26 31C23 34.5 19.5 34 18 31Z" fill="#94A3B8" />
          <circle cx="26" cy="31" r="2.6" fill="#0EA5E9" stroke="#E0F2FE" strokeWidth="1" />
          {/* Screw Terminal Block */}
          <rect x="13" y="44" width="26" height="5" rx="1.5" fill="#0F766E" stroke="#134E4A" strokeWidth="1.2" />
          <circle cx="17.5" cy="46.5" r="1.3" fill="#FDE047" />
          <circle cx="23" cy="46.5" r="1.3" fill="#FDE047" />
          <circle cx="28.5" cy="46.5" r="1.3" fill="#FDE047" />
          <circle cx="34" cy="46.5" r="1.3" fill="#FDE047" />
          {/* LED Status & Voltage Bolt */}
          <circle cx="42" cy="19" r="2.2" fill="#10B981" stroke="#ECFDF5" strokeWidth="1" />
          <path d="M43 26L38 33H42L40.5 39L46 31.5H42.3L43 26Z" fill="#0EA5E9" stroke="#0C4A6E" strokeWidth="1" strokeLinejoin="round" />
        </svg>
      );

    case 'bitcoin_miner':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={id('rig')} x1="8" y1="16" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E2E8F0" />
              <stop offset="50%" stopColor="#94A3B8" />
              <stop offset="100%" stopColor="#334155" />
            </linearGradient>
            <linearGradient id={id('coin')} x1="33" y1="27" x2="55" y2="51" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="45%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>
          <ellipse cx="30" cy="54" rx="22" ry="3.2" fill="#0F172A" fillOpacity="0.16" />
          {/* Top Cooling Heatsink Fins */}
          <path d="M14 14V18M20 13V18M26 13V18M32 13V18M38 14V18" stroke="#475569" strokeWidth="2.6" strokeLinecap="round" />
          {/* ASIC Miner Aluminum Body */}
          <rect x="8" y="18" width="38" height="30" rx="5" fill={`url(#${id('rig')})`} stroke="#1E293B" strokeWidth="1.8" />
          <rect x="10" y="19.5" width="34" height="2" rx="1" fill="#FFFFFF" fillOpacity="0.55" />
          {/* High-RPM Turbine Fan */}
          <circle cx="24" cy="33" r="10.5" fill="#0F172A" stroke="#475569" strokeWidth="1.8" />
          <circle cx="24" cy="33" r="7.5" stroke="#F59E0B" strokeOpacity="0.6" strokeWidth="1.2" strokeDasharray="3 2" />
          <path d="M24 25.5C27 27 27 30 24 33C21 30 21 27 24 25.5Z" fill="#94A3B8" />
          <path d="M31.5 33C30 36 27 36 24 33C27 30 30 30 31.5 33Z" fill="#CBD5E1" />
          <path d="M24 40.5C21 39 21 36 24 33C27 36 27 39 24 40.5Z" fill="#94A3B8" />
          <path d="M16.5 33C18 30 21 30 24 33C21 36 18 36 16.5 33Z" fill="#CBD5E1" />
          <circle cx="24" cy="33" r="2.4" fill="#F59E0B" />
          {/* Status LEDs */}
          <circle cx="39" cy="24" r="1.8" fill="#10B981" />
          <circle cx="39" cy="29" r="1.8" fill="#F59E0B" />
          {/* 3D Gold Bitcoin Coin Medallion */}
          <circle cx="44" cy="40" r="12" fill={`url(#${id('coin')})`} stroke="#78350F" strokeWidth="1.8" />
          <circle cx="44" cy="40" r="9.2" stroke="#FEF9C3" strokeOpacity="0.7" strokeWidth="1.2" />
          <path
            d="M42.2 33.5V46.5M45.5 33.5V46.5M40.5 35.5H45.2C46.8 35.5 47.8 36.4 47.8 37.7C47.8 38.9 46.9 39.7 45.6 39.9C47.2 40.1 48.2 41 48.2 42.4C48.2 43.9 47 44.8 45.2 44.8H40.5"
            stroke="#78350F"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'cleaning':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={id('bottle')} x1="17" y1="24" x2="39" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#67E8F9" />
              <stop offset="45%" stopColor="#0EA5E9" />
              <stop offset="100%" stopColor="#0369A1" />
            </linearGradient>
            <linearGradient id={id('head')} x1="19" y1="10" x2="38" y2="21" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#CBD5E1" />
            </linearGradient>
            <radialGradient id={id('bubble')} cx="35%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <stop offset="65%" stopColor="#A5F3FC" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#06B6D4" stopOpacity="0.7" />
            </radialGradient>
          </defs>
          <ellipse cx="29" cy="54" rx="15" ry="3" fill="#0F172A" fillOpacity="0.14" />
          {/* Nozzle & Ergonomic Trigger */}
          <path d="M23 19V14C23 11.8 24.8 10 27 10H38L41 14H32V19H23Z" fill={`url(#${id('head')})`} stroke="#334155" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M33 15L37 21" stroke="#0284C7" strokeWidth="2.5" strokeLinecap="round" />
          {/* Translucent 3D Spray Bottle */}
          <path d="M21 21H33L39 30C40.5 32.5 41 35 41 38V48C41 51.3 38.3 53 35 53H20C16.7 53 14 51.3 14 48V38C14 35 15 32 17 29L21 21Z" fill={`url(#${id('bottle')})`} stroke="#0C4A6E" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M18 33C22 31 32 35 38 32" stroke="#E0F2FE" strokeOpacity="0.7" strokeWidth="2" strokeLinecap="round" />
          <path d="M19 26L17.5 47" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="2.4" strokeLinecap="round" />
          {/* Floating 3D Soap Bubbles */}
          <circle cx="48" cy="24" r="5.5" fill={`url(#${id('bubble')})`} stroke="#0284C7" strokeOpacity="0.5" strokeWidth="1.2" />
          <circle cx="51" cy="36" r="4" fill={`url(#${id('bubble')})`} stroke="#0284C7" strokeOpacity="0.5" strokeWidth="1.2" />
          {/* Crisp 4-point Sparkles */}
          <path d="M46 11L47.3 14.2L50.5 15.5L47.3 16.8L46 20L44.7 16.8L41.5 15.5L44.7 14.2L46 11Z" fill="#FACC15" stroke="#D97706" strokeWidth="0.9" />
          <path d="M53 44L53.8 46L55.8 46.8L53.8 47.6L53 49.6L52.2 47.6L50.2 46.8L52.2 46L53 44Z" fill="#38BDF8" />
        </svg>
      );

    case 'solar_install':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none" aria-hidden="true">
          <defs>
            <radialGradient id={id('sun')} cx="35%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="55%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#EA580C" />
            </radialGradient>
            <linearGradient id={id('panel')} x1="12" y1="22" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0284C7" />
              <stop offset="55%" stopColor="#1E3A8A" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>
            <linearGradient id={id('wrench')} x1="38" y1="34" x2="56" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="100%" stopColor="#94A3B8" />
            </linearGradient>
          </defs>
          <ellipse cx="30" cy="54" rx="22" ry="3" fill="#0F172A" fillOpacity="0.14" />
          {/* Radiant Sun Sphere */}
          <circle cx="48" cy="15" r="8.5" fill={`url(#${id('sun')})`} stroke="#B45309" strokeWidth="1.4" />
          <path d="M48 3.5V5.5M48 24.5V26.5M36.5 15H38.5M57.5 15H59.5M40 7L41.5 8.5M54.5 21.5L56 23M56 7L54.5 8.5" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
          {/* Aluminum Roof Mounting Stand */}
          <path d="M18 46L15 53M40 46L43 53M12 53H46" stroke="#64748B" strokeWidth="2.8" strokeLinecap="round" />
          {/* 3D Tilted Monocrystalline Solar Panel */}
          <path d="M13 22H45L51 45H7L13 22Z" fill={`url(#${id('panel')})`} stroke="#E2E8F0" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M23.5 22L20 45M34.5 22L38 45M10.5 33.5H47.5" stroke="#7DD3FC" strokeOpacity="0.85" strokeWidth="1.6" />
          <path d="M14 23.5H28L18 39H10L14 23.5Z" fill="#FFFFFF" fillOpacity="0.14" />
          {/* Installation Wrench Badge */}
          <circle cx="47" cy="44" r="10.5" fill="#0F172A" fillOpacity="0.2" />
          <circle cx="46" cy="43" r="10" fill="#EA580C" stroke="#FFFFFF" strokeWidth="1.8" />
          <path d="M42.5 46.5L48.5 40.5M47.2 38.5C48.5 38 50 38.7 50.5 40C51 41.3 50.3 42.8 49 43.3" stroke={`url(#${id('wrench')})`} strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'electrical':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={id('box')} x1="10" y1="12" x2="54" y2="52" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEF3C7" />
              <stop offset="55%" stopColor="#FDE68A" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
            <linearGradient id={id('bolt')} x1="25" y1="15" x2="40" y2="49" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="40%" stopColor="#FACC15" />
              <stop offset="100%" stopColor="#EA580C" />
            </linearGradient>
          </defs>
          <ellipse cx="32" cy="54" rx="19" ry="3" fill="#0F172A" fillOpacity="0.14" />
          <rect x="10" y="12" width="44" height="40" rx="11" fill={`url(#${id('box')})`} stroke="#B45309" strokeWidth="2" />
          <rect x="13" y="14" width="38" height="3" rx="1.5" fill="#FFFFFF" fillOpacity="0.65" />
          <path d="M35 16L21 34H31.5L27.5 48L43 29H32.5L35 16Z" fill={`url(#${id('bolt')})`} stroke="#78350F" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="17" cy="20" r="2.6" fill="#0284C7" stroke="#FFFFFF" strokeWidth="1" />
          <circle cx="47" cy="44" r="2.6" fill="#0284C7" stroke="#FFFFFF" strokeWidth="1" />
        </svg>
      );

    case 'solar':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none" aria-hidden="true">
          <defs>
            <radialGradient id={id('sun')} cx="35%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="100%" stopColor="#F59E0B" />
            </radialGradient>
            <linearGradient id={id('cell')} x1="12" y1="23" x2="48" y2="47" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0EA5E9" />
              <stop offset="50%" stopColor="#0284C7" />
              <stop offset="100%" stopColor="#1E3A8A" />
            </linearGradient>
          </defs>
          <ellipse cx="30" cy="55" rx="18" ry="2.8" fill="#0F172A" fillOpacity="0.14" />
          <circle cx="48" cy="16" r="8" fill={`url(#${id('sun')})`} stroke="#D97706" strokeWidth="1.8" />
          <path d="M48 4V6M48 26V28M36 16H38M58 16H60M40 8L41.5 9.5M54.5 22.5L56 24M56 8L54.5 9.5" stroke="#D97706" strokeWidth="2" strokeLinecap="round" />
          <path d="M12 24H44L52 46H8L12 24Z" fill={`url(#${id('cell')})`} stroke="#0F172A" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M22.5 24L20.5 46M33.5 24L35.5 46M10.5 34.5H48" stroke="#BAE6FD" strokeWidth="1.8" />
          <path d="M14 25.5H27L19 39H11L14 25.5Z" fill="#FFFFFF" fillOpacity="0.16" />
          <path d="M26 46V54M20 54H36" stroke="#334155" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );

    case 'inverter':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={id('body')} x1="13" y1="10" x2="51" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#EEF2FF" />
              <stop offset="55%" stopColor="#C7D2FE" />
              <stop offset="100%" stopColor="#6366F1" />
            </linearGradient>
            <linearGradient id={id('oled')} x1="19" y1="16" x2="45" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0F172A" />
              <stop offset="100%" stopColor="#1E1B4B" />
            </linearGradient>
          </defs>
          <ellipse cx="32" cy="56" rx="18" ry="2.8" fill="#0F172A" fillOpacity="0.14" />
          <rect x="13" y="10" width="38" height="44" rx="7" fill={`url(#${id('body')})`} stroke="#3730A3" strokeWidth="2.1" />
          <rect x="16" y="12" width="32" height="2" rx="1" fill="#FFFFFF" fillOpacity="0.7" />
          <rect x="19" y="16" width="26" height="14" rx="3.5" fill={`url(#${id('oled')})`} stroke="#4338CA" strokeWidth="1.2" />
          <path d="M22 23C24 19 27 19 29 23C31 27 34 27 36 23C37.5 20 39 20 41 23" stroke="#38BDF8" strokeWidth="2.3" strokeLinecap="round" />
          <circle cx="23" cy="38" r="2.7" fill="#10B981" stroke="#FFFFFF" strokeWidth="0.9" />
          <circle cx="32" cy="38" r="2.7" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="0.9" />
          <circle cx="41" cy="38" r="2.7" fill="#EF4444" stroke="#FFFFFF" strokeWidth="0.9" />
          <path d="M21 47H43" stroke="#312E81" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M22 54V58M42 54V58" stroke="#334155" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );

    case 'car':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={id('paint')} x1="12" y1="16" x2="52" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FB7185" />
              <stop offset="45%" stopColor="#EF4444" />
              <stop offset="100%" stopColor="#991B1B" />
            </linearGradient>
            <linearGradient id={id('glass')} x1="20" y1="20" x2="44" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E0F2FE" />
              <stop offset="100%" stopColor="#38BDF8" />
            </linearGradient>
          </defs>
          <ellipse cx="32" cy="51" rx="22" ry="3.2" fill="#0F172A" fillOpacity="0.16" />
          <path d="M13 33L18 20C19.2 17 21.8 15.5 25 15.5H39C42.2 15.5 44.8 17 46 20L51 33H13Z" fill={`url(#${id('paint')})`} stroke="#7F1D1D" strokeWidth="2" strokeLinejoin="round" />
          <path d="M20 29L22.5 20.5H41.5L44 29H20Z" fill={`url(#${id('glass')})`} />
          <rect x="9" y="31" width="46" height="13" rx="5.5" fill={`url(#${id('paint')})`} stroke="#7F1D1D" strokeWidth="2" />
          <path d="M14 33H50" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="17" cy="37.5" r="2.8" fill="#FEF08A" stroke="#F59E0B" strokeWidth="1" />
          <circle cx="47" cy="37.5" r="2.8" fill="#FEF08A" stroke="#F59E0B" strokeWidth="1" />
          <circle cx="19" cy="46" r="5.5" fill="#0F172A" stroke="#F8FAFC" strokeWidth="2" />
          <circle cx="45" cy="46" r="5.5" fill="#0F172A" stroke="#F8FAFC" strokeWidth="2" />
          <circle cx="19" cy="46" r="2" fill="#94A3B8" />
          <circle cx="45" cy="46" r="2" fill="#94A3B8" />
        </svg>
      );

    case 'motorcycle':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={id('tank')} x1="24" y1="22" x2="40" y2="33" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#7DD3FC" />
              <stop offset="55%" stopColor="#0284C7" />
              <stop offset="100%" stopColor="#0C4A6E" />
            </linearGradient>
          </defs>
          <ellipse cx="32" cy="52" rx="22" ry="3" fill="#0F172A" fillOpacity="0.14" />
          <circle cx="16" cy="43" r="8.2" fill="#0F172A" stroke="#94A3B8" strokeWidth="2.5" />
          <circle cx="48" cy="43" r="8.2" fill="#0F172A" stroke="#94A3B8" strokeWidth="2.5" />
          <circle cx="16" cy="43" r="3" fill="#E2E8F0" />
          <circle cx="48" cy="43" r="3" fill="#E2E8F0" />
          <path d="M16 43L25 27H37L44 20H50M34 27L48 43M23 27L19 23H14" stroke="#0284C7" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M26 24H37L40 31H24L26 24Z" fill={`url(#${id('tank')})`} stroke="#0369A1" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="49" cy="24" r="2.8" fill="#FEF08A" stroke="#EAB308" strokeWidth="1" />
        </svg>
      );

    case 'plumbing':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={id('pipe')} x1="12" y1="20" x2="48" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#2DD4BF" />
              <stop offset="55%" stopColor="#0D9488" />
              <stop offset="100%" stopColor="#115E59" />
            </linearGradient>
            <radialGradient id={id('drop')} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#BAE6FD" />
              <stop offset="60%" stopColor="#0EA5E9" />
              <stop offset="100%" stopColor="#0369A1" />
            </radialGradient>
          </defs>
          <path d="M12 24H34C39.5 24 44 28.5 44 34V42" stroke={`url(#${id('pipe')})`} strokeWidth="9.5" strokeLinecap="round" />
          <path d="M12 22.5H34C39.5 22.5 45.2 27.5 45.2 34V42" stroke="#CCFBF1" strokeOpacity="0.65" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="8" y="18" width="6" height="12" rx="2" fill="#0F766E" stroke="#134E4A" strokeWidth="1.4" />
          <rect x="38" y="40" width="12" height="6" rx="2" fill="#0F766E" stroke="#134E4A" strokeWidth="1.4" />
          <path d="M44 49C44 49 39 54 39 56.5C39 59 41.2 61 44 61C46.8 61 49 59 49 56.5C49 54 44 49 44 49Z" fill={`url(#${id('drop')})`} stroke="#0369A1" strokeWidth="1.4" />
          <path d="M28 13H40M34 13V20" stroke="#334155" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );

    case 'welding':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={id('plate')} x1="12" y1="44" x2="52" y2="52" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#64748B" />
              <stop offset="100%" stopColor="#1E293B" />
            </linearGradient>
            <radialGradient id={id('arc')} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="45%" stopColor="#FEF08A" />
              <stop offset="100%" stopColor="#F97316" />
            </radialGradient>
          </defs>
          <rect x="12" y="44" width="40" height="8" rx="3" fill={`url(#${id('plate')})`} stroke="#0F172A" strokeWidth="1.8" />
          <path d="M18 14L34 30L29 35L13 19L18 14Z" fill="#EA580C" stroke="#7C2D12" strokeWidth="2" strokeLinejoin="round" />
          <path d="M32 32L39 39" stroke="#CBD5E1" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="41" cy="41" r="5" fill={`url(#${id('arc')})`} stroke="#EA580C" strokeWidth="1.5" />
          <path d="M41 28V33M49 33L46 36M53 41H48M48 25L45 28M34 36L31 39" stroke="#F97316" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'construction':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={id('helmet')} x1="18" y1="15" x2="46" y2="35" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDE047" />
              <stop offset="55%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>
          <ellipse cx="32" cy="54" rx="20" ry="2.8" fill="#0F172A" fillOpacity="0.14" />
          <path d="M16 32C16 22 23 15 32 15C41 15 48 22 48 32H16Z" fill={`url(#${id('helmet')})`} stroke="#92400E" strokeWidth="2.1" />
          <path d="M32 15V28M24 17V29M40 17V29" stroke="#FEF9C3" strokeWidth="2" strokeLinecap="round" />
          <rect x="12" y="31" width="40" height="5.5" rx="2.75" fill="#D97706" stroke="#92400E" strokeWidth="1.8" />
          <rect x="16" y="42" width="14" height="10" rx="2.5" fill="#F43F5E" stroke="#881337" strokeWidth="1.8" />
          <rect x="34" y="42" width="14" height="10" rx="2.5" fill="#E11D48" stroke="#881337" strokeWidth="1.8" />
        </svg>
      );

    case 'mowing':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={id('deck')} x1="28" y1="33" x2="50" y2="45" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FB7185" />
              <stop offset="50%" stopColor="#DC2626" />
              <stop offset="100%" stopColor="#7F1D1D" />
            </linearGradient>
          </defs>
          <path d="M10 52C12 43 16 39 18 52C21 40 26 42 27 52C30 41 34 40 36 52C39 42 43 40 45 52C48 43 52 41 54 52" stroke="#16A34A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M16 14L27 25L40 38" stroke="#334155" strokeWidth="3.2" strokeLinecap="round" />
          <rect x="28" y="33" width="22" height="12" rx="6" fill={`url(#${id('deck')})`} stroke="#7F1D1D" strokeWidth="2" />
          <circle cx="31" cy="46" r="5" fill="#0F172A" stroke="#F8FAFC" strokeWidth="1.8" />
          <circle cx="48" cy="46" r="5" fill="#0F172A" stroke="#F8FAFC" strokeWidth="1.8" />
        </svg>
      );

    case 'rice_farming':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={id('grain')} x1="16" y1="15" x2="48" y2="45" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="100%" stopColor="#CA8A04" />
            </linearGradient>
          </defs>
          <path d="M10 49C18 44 46 44 54 49" stroke="#16A34A" strokeWidth="3.8" strokeLinecap="round" />
          <path d="M25 50C25 36 22 25 17 16M33 50C33 34 35 23 41 13M41 50C43 39 47 30 51 23" stroke="#A16207" strokeWidth="2.6" strokeLinecap="round" />
          <ellipse cx="18" cy="21" rx="3.2" ry="5.5" transform="rotate(-25 18 21)" fill={`url(#${id('grain')})`} stroke="#854D0E" strokeWidth="1.4" />
          <ellipse cx="22" cy="30" rx="3.2" ry="5.5" transform="rotate(-15 22 30)" fill={`url(#${id('grain')})`} stroke="#854D0E" strokeWidth="1.4" />
          <ellipse cx="38" cy="19" rx="3.2" ry="5.5" transform="rotate(20 38 19)" fill={`url(#${id('grain')})`} stroke="#854D0E" strokeWidth="1.4" />
          <ellipse cx="35" cy="29" rx="3.2" ry="5.5" transform="rotate(15 35 29)" fill={`url(#${id('grain')})`} stroke="#854D0E" strokeWidth="1.4" />
          <ellipse cx="48" cy="29" rx="3" ry="5" transform="rotate(28 48 29)" fill="#FDE047" stroke="#854D0E" strokeWidth="1.4" />
        </svg>
      );

    case 'agriculture':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={id('leaf1')} x1="16" y1="17" x2="32" y2="32" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#86EFAC" />
              <stop offset="100%" stopColor="#16A34A" />
            </linearGradient>
            <linearGradient id={id('leaf2')} x1="32" y1="12" x2="48" y2="27" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#BBF7D0" />
              <stop offset="100%" stopColor="#22C55E" />
            </linearGradient>
          </defs>
          <path d="M12 50C20 44 44 44 52 50" stroke="#92400E" strokeWidth="4.2" strokeLinecap="round" />
          <path d="M32 47V25" stroke="#15803D" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M32 32C22 32 16 25 16 17C24 17 31 22 32 32Z" fill={`url(#${id('leaf1')})`} stroke="#14532D" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M32 27C42 27 48 20 48 12C40 12 33 17 32 27Z" fill={`url(#${id('leaf2')})`} stroke="#14532D" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="17" cy="40" r="3" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1" />
          <circle cx="48" cy="39" r="2.6" fill="#FACC15" stroke="#FFFFFF" strokeWidth="0.9" />
        </svg>
      );

    case 'cctv':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={id('cam')} x1="14" y1="15" x2="50" y2="39" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="65%" stopColor="#E2E8F0" />
              <stop offset="100%" stopColor="#94A3B8" />
            </linearGradient>
          </defs>
          <path d="M12 46H22V35" stroke="#334155" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M14 23L44 15L50 31L20 39L14 23Z" fill={`url(#${id('cam')})`} stroke="#1E293B" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M44 18L53 16L56 26L48 29" fill="#1E293B" stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="49.5" cy="22" r="2.4" fill="#EF4444" stroke="#FECACA" strokeWidth="0.9" />
          <circle cx="27" cy="28" r="3.2" fill="#0EA5E9" stroke="#E0F2FE" strokeWidth="1" />
        </svg>
      );

    case 'phone':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={id('glass')} x1="22" y1="14" x2="42" y2="47" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#EEF2FF" />
              <stop offset="100%" stopColor="#C7D2FE" />
            </linearGradient>
          </defs>
          <ellipse cx="32" cy="56" rx="14" ry="2.6" fill="#0F172A" fillOpacity="0.14" />
          <rect x="19" y="9" width="26" height="46" rx="6" fill="#0F172A" stroke="#475569" strokeWidth="1.8" />
          <rect x="22" y="14" width="20" height="33" rx="2.5" fill={`url(#${id('glass')})`} />
          <circle cx="32" cy="51" r="2" fill="#94A3B8" />
          <path d="M27 33L36 24M33 23L38 28M26 31L30 35" stroke="#4F46E5" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="43" cy="18" r="6.2" fill="#0EA5E9" stroke="#FFFFFF" strokeWidth="1.8" />
          <path d="M40.5 18L42.3 19.8L45.8 16.3" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'it':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={id('screen')} x1="17" y1="18" x2="47" y2="36" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E0F2FE" />
              <stop offset="100%" stopColor="#BAE6FD" />
            </linearGradient>
            <linearGradient id={id('deck')} x1="8" y1="44" x2="56" y2="50" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E2E8F0" />
              <stop offset="100%" stopColor="#64748B" />
            </linearGradient>
          </defs>
          <ellipse cx="32" cy="52" rx="22" ry="2.8" fill="#0F172A" fillOpacity="0.14" />
          <rect x="13" y="14" width="38" height="26" rx="4.5" fill="#0F172A" stroke="#475569" strokeWidth="1.8" />
          <rect x="17" y="18" width="30" height="18" rx="2.5" fill={`url(#${id('screen')})`} />
          <path d="M8 44H56L52 50H12L8 44Z" fill={`url(#${id('deck')})`} stroke="#334155" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M24 27L28 23L32 27L38 21" stroke="#0284C7" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="38" cy="21" r="2.2" fill="#4F46E5" />
        </svg>
      );

    case 'onsite':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={id('pin')} x1="15" y1="10" x2="49" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#2DD4BF" />
              <stop offset="55%" stopColor="#0D9488" />
              <stop offset="100%" stopColor="#115E59" />
            </linearGradient>
          </defs>
          <ellipse cx="32" cy="56" rx="12" ry="2.5" fill="#0F172A" fillOpacity="0.16" />
          <path d="M32 10C22.6 10 15 17.4 15 26.5C15 39 32 54 32 54C32 54 49 39 49 26.5C49 17.4 41.4 10 32 10Z" fill={`url(#${id('pin')})`} stroke="#134E4A" strokeWidth="2" />
          <circle cx="32" cy="26" r="9.5" fill="#FFFFFF" stroke="#CCFBF1" strokeWidth="1.5" />
          <path d="M28 30L36 22M33.5 21.5L36.5 24.5" stroke="#0284C7" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case 'maintenance':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none" aria-hidden="true">
          <defs>
            <radialGradient id={id('gear')} cx="35%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#BAE6FD" />
            </radialGradient>
          </defs>
          <circle cx="32" cy="32" r="15" fill={`url(#${id('gear')})`} stroke="#0284C7" strokeWidth="2.5" strokeDasharray="5 3" />
          <path d="M21 43L41 23M24 22L42 40" stroke="#0F172A" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="42" cy="22" r="5" fill="#38BDF8" stroke="#0369A1" strokeWidth="2" />
          <circle cx="22" cy="22" r="4" fill="#F59E0B" stroke="#92400E" strokeWidth="2" />
        </svg>
      );

    case 'ebike':
    case 'etrike':
    case 'emoto':
    case 'eother':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none" aria-hidden="true">
          <defs>
            <radialGradient id={id('orb')} cx="35%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#BAE6FD" />
            </radialGradient>
            <linearGradient id={id('flash')} x1="25" y1="16" x2="40" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
          </defs>
          <circle cx="32" cy="32" r="22" fill={`url(#${id('orb')})`} stroke="#0284C7" strokeWidth="2.2" />
          <path d="M35 16L22 33H32L28 48L42 29H32.5L35 16Z" fill={`url(#${id('flash')})`} stroke="#0369A1" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={id('box')} x1="12" y1="22" x2="52" y2="50" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#64748B" />
              <stop offset="100%" stopColor="#1E293B" />
            </linearGradient>
          </defs>
          <ellipse cx="32" cy="52" rx="19" ry="2.8" fill="#0F172A" fillOpacity="0.14" />
          <rect x="12" y="22" width="40" height="28" rx="6" fill={`url(#${id('box')})`} stroke="#0F172A" strokeWidth="2" />
          <path d="M24 22V16C24 14.3 25.3 13 27 13H37C38.7 13 40 14.3 40 16V22" stroke="#1E293B" strokeWidth="2.6" />
          <path d="M12 33H52" stroke="#CBD5E1" strokeWidth="2.2" />
          <rect x="28" y="30" width="8" height="7" rx="2" fill="#FBBF24" stroke="#92400E" strokeWidth="1.2" />
        </svg>
      );
  }
}

export function ServiceIconOrb({
  iconKey = 'other',
  imageUrl,
  label = 'บริการ',
  size = 'lg',
  className = '',
}: ServiceIconGraphicProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const meta = getIconMeta(iconKey);

  const sizeClass =
    size === 'xs'
      ? 'w-9 h-9'
      : size === 'sm'
        ? 'w-12 h-12'
        : size === 'md'
          ? 'w-20 h-20'
          : 'w-24 h-24 sm:w-28 sm:h-28';

  const usePhoto = Boolean(imageUrl) && !imgFailed;

  return (
    <div
      className={`vehicle-orb-3d relative rounded-full overflow-hidden flex items-center justify-center shrink-0 ${sizeClass} ${className}`}
    >
      {/* Inner Dimensional Color Aura Dome (keeps custom gradient distinct from outer metallic rim) */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-[2px] rounded-full ${
          usePhoto ? 'bg-gradient-to-br from-white via-slate-50 to-sky-100' : `bg-gradient-to-br ${meta.bgGradient}`
        }`}
      />
      {/* Soft inner specular highlight crescent */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1.5 left-1/2 -translate-x-1/2 w-[58%] h-3 rounded-full bg-white/85 blur-[1px] z-10"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-[2px] rounded-full ring-1 ring-inset ring-white/80 z-10"
      />
      {usePhoto ? (
        <img
          src={imageUrl}
          alt={label}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="relative z-10 w-[74%] h-[74%] object-contain select-none transition-transform duration-150 group-hover:scale-105 drop-shadow-[0_6px_12px_rgba(15,23,42,0.18)]"
        />
      ) : (
        <div className="relative z-10 w-[68%] h-[68%] flex items-center justify-center transition-transform duration-150 group-hover:scale-105 drop-shadow-[0_6px_10px_rgba(15,23,42,0.16)]">
          <CustomCraftVector iconKey={iconKey} />
        </div>
      )}
    </div>
  );
}

export function ServiceIconThumb({
  iconKey = 'other',
  imageUrl,
  label = 'บริการ',
  size = 'md',
  className = '',
}: ServiceIconGraphicProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const meta = getIconMeta(iconKey);
  const usePhoto = Boolean(imageUrl) && !imgFailed;

  const boxClass =
    size === 'xs'
      ? 'w-9 h-9 rounded-xl p-1'
      : size === 'sm'
        ? 'w-10 h-10 rounded-xl p-1'
        : size === 'lg'
          ? 'w-14 h-14 rounded-2xl p-1.5'
          : 'w-12 h-12 sm:w-14 sm:h-14 rounded-xl p-1.5';

  return (
    <div
      className={`service-thumb-3d relative border border-white/90 shrink-0 flex items-center justify-center overflow-hidden ${
        usePhoto ? 'bg-gradient-to-br from-white to-slate-100' : `bg-gradient-to-br ${meta.bgGradient}`
      } ${boxClass} ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0.5 left-1.5 right-1.5 h-1.5 rounded-full bg-white/65"
      />
      {usePhoto ? (
        <img
          src={imageUrl}
          alt={label}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="relative z-10 w-full h-full object-contain drop-shadow-xs"
        />
      ) : (
        <div className="relative z-10 w-full h-full flex items-center justify-center drop-shadow-[0_2px_4px_rgba(15,23,42,0.12)]">
          <CustomCraftVector iconKey={iconKey} />
        </div>
      )}
    </div>
  );
}
