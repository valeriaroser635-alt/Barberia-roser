import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 z-50 flex items-center gap-2.5 rounded-xl border border-[#D4AF37]/40 bg-[#1A1711] px-4 py-2.5 text-xs font-medium text-[#F3E3B3] shadow-xl"
    >
      <WifiOff className="w-4 h-4 text-[#D4AF37] shrink-0" />
      <span>Modo sin conexión — Mostrando datos guardados en el dispositivo.</span>
    </div>
  );
};
