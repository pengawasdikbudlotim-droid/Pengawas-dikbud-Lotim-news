import { useState } from 'react';

interface BrandMarkProps {
  size?: 'sm' | 'lg';
}

export function LenteraLogo({ size = 'lg' }: BrandMarkProps) {
  const dimensions = size === 'lg' ? 'w-20 h-16 md:w-[92px] md:h-[74px]' : 'w-12 h-10';
  return (
    <svg
      viewBox="0 0 120 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${dimensions} shrink-0`}
      aria-hidden="true"
    >
      {/* Radiating light rays behind lantern */}
      <g stroke="#F8C924" strokeWidth="3.2" strokeLinecap="round">
        <line x1="60" y1="6" x2="60" y2="14" />
        <line x1="36" y1="13" x2="41" y2="20" />
        <line x1="84" y1="13" x2="79" y2="20" />
        <line x1="20" y1="29" x2="28" y2="33" />
        <line x1="100" y1="29" x2="92" y2="33" />
        <line x1="14" y1="48" x2="23" y2="48" />
        <line x1="106" y1="48" x2="97" y2="48" />
      </g>
      {/* Soft golden aura */}
      <circle cx="60" cy="40" r="24" fill="#FDE68A" fillOpacity="0.55" />
      {/* Lantern handle */}
      <path d="M51 23C51 17 69 17 69 23" stroke="#083675" strokeWidth="3" strokeLinecap="round" />
      {/* Lantern roof */}
      <path d="M46 27L60 20L74 27H46Z" fill="#083675" />
      {/* Lantern glass body */}
      <rect x="46" y="29" width="28" height="27" rx="3" fill="#FFF7D1" stroke="#083675" strokeWidth="3" />
      {/* Inner flame */}
      <path
        d="M60 34C64 40 67 44 67 48C67 52 63.8 54.5 60 54.5C56.2 54.5 53 52 53 48C53 44 56 40 60 34Z"
        fill="#F59E0B"
      />
      <path
        d="M60 40C62.4 43.5 63.8 45.8 63.8 48.2C63.8 50.5 62.1 52.2 60 52.2C57.9 52.2 56.2 50.5 56.2 48.2C56.2 45.8 57.6 43.5 60 40Z"
        fill="#FEF08A"
      />
      {/* Lantern base */}
      <path d="M43 56H77L74 62H46L43 56Z" fill="#083675" />
      {/* Open book left wing */}
      <path
        d="M60 71C47 64 28 63 14 66V79C29 76 47 77 60 85V71Z"
        fill="#0F5FBE"
      />
      {/* Open book right wing */}
      <path
        d="M60 71C73 64 92 63 106 66V79C91 76 73 77 60 85V71Z"
        fill="#0A4086"
      />
      {/* Inner page accents */}
      <path
        d="M60 75C46 69 27 69 10 73"
        stroke="#083675"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M60 75C74 69 93 69 110 73"
        stroke="#083675"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
      {/* Base swoosh */}
      <path
        d="M8 80C32 82 48 86 60 91C72 86 88 82 112 80"
        stroke="#F59E0B"
        strokeWidth="3.2"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

export function LotimEmblem({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const [imgError, setImgError] = useState(false);
  const dims =
    size === 'sm'
      ? 'w-9 h-10 sm:w-10 sm:h-12 md:w-11 md:h-[52px]'
      : 'w-12 h-14 md:w-14 md:h-16';

  if (imgError) {
    return (
      <div className={`${dims} rounded-b-xl border-2 border-[#7C1D1D] bg-gradient-to-r from-[#F8C924] via-[#F8C924] to-[#111827] flex flex-col items-center justify-between overflow-hidden shrink-0`}>
        <div className="w-full bg-white text-[7px] font-extrabold text-[#7C1D1D] text-center py-0.5 tracking-tight">
          LOTIM
        </div>
        <div className="w-5 h-5 rounded-full bg-[#0E7138] border border-white mb-1.5" />
      </div>
    );
  }

  return (
    <img
      src="/assets/lentera/lotim_emblem.png"
      alt="Lambang Kabupaten Lombok Timur"
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      className={`${dims} object-contain shrink-0 drop-shadow-xs`}
    />
  );
}
