import React from 'react';

interface BrandMarkProps {
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <rect x="2" y="2" width="60" height="60" rx="12" fill="#121210" stroke="#D4AF37" strokeWidth="1.75" strokeOpacity="0.65" />
    <path d="M32 14 L45 46 H39.5 L36.5 38 H27.5 L24.5 46 H19 Z M29.2 33.2 H34.8 L32 25.5 Z" fill="#F5F2EB" />
    <line x1="20" y1="50.5" x2="44" y2="50.5" stroke="#D4AF37" strokeWidth="2.2" strokeLinecap="round" />
    <circle cx="32" cy="11.5" r="2.2" fill="#D4AF37" />
  </svg>
);
