import React, { useState } from 'react';
import { Download, Share, Smartphone, X, PlusSquare } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'primary' | 'subtle' | 'hero';
  label?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'subtle',
  label = 'Descargar App',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  const buttonClasses =
    variant === 'primary'
      ? 'inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#D4AF37] text-[#0A0A0A] text-sm font-semibold hover:bg-[#E2C258] active:scale-[0.99] transition-all whitespace-nowrap shrink-0 cursor-pointer'
      : variant === 'hero'
        ? 'inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-xl border border-[#D4AF37]/40 bg-[#161512] text-[#F5F2EB] text-sm font-medium hover:border-[#D4AF37] hover:text-[#D4AF37] transition-all whitespace-nowrap shrink-0 cursor-pointer'
        : 'inline-flex items-center justify-center gap-2 min-h-[40px] px-3.5 py-2 rounded-lg border border-[#D4AF37]/30 bg-[#141310] text-[#D4AF37] text-xs font-medium hover:bg-[#1E1B14] transition-colors whitespace-nowrap shrink-0 cursor-pointer';

  return (
    <>
      <button type="button" onClick={handleClick} className={buttonClasses}>
        <Download className="w-4 h-4 shrink-0" />
        <span>{isInstallable ? 'Instalar ahora' : label}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#D4AF37]/30 bg-[#121210] p-6 text-[#F5F2EB] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#D4AF37]">Instalación directa PWA</p>
                <h3
                  id="pwa-install-title"
                  className="mt-1 font-display text-2xl font-semibold text-[#F5F2EB]"
                >
                  Agregar Barbería Roser al celular
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Cerrar guía de instalación"
                className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-lg text-[#A8A297] hover:text-[#F5F2EB] hover:bg-[#1E1D19] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-[#A8A297]">
              Se guarda directamente en tu pantalla de inicio sin pasar por App Store ni Google Play.
            </p>

            {isIOS ? (
              <div className="mt-5 space-y-3 border-t border-[#26231D] pt-4 text-sm text-[#E5E0D5]">
                <div className="flex items-start gap-3">
                  <Share className="w-4 h-4 text-[#D4AF37] mt-0.5 shrink-0" />
                  <span>
                    1. Toca el botón <strong className="text-[#F5F2EB]">Compartir</strong> en la barra inferior de Safari.
                  </span>
                </div>
                <div className="flex items-start gap-3">
                  <PlusSquare className="w-4 h-4 text-[#D4AF37] mt-0.5 shrink-0" />
                  <span>
                    2. Desliza y elige <strong className="text-[#F5F2EB]">Agregar a pantalla de inicio</strong>.
                  </span>
                </div>
                <div className="flex items-start gap-3">
                  <Smartphone className="w-4 h-4 text-[#D4AF37] mt-0.5 shrink-0" />
                  <span>
                    3. Pulsa <strong className="text-[#F5F2EB]">Agregar</strong> para abrir Barbería Roser como una app nativa.
                  </span>
                </div>
              </div>
            ) : (
              <div className="mt-5 space-y-3 border-t border-[#26231D] pt-4 text-sm text-[#E5E0D5]">
                <div className="flex items-start gap-3">
                  <Download className="w-4 h-4 text-[#D4AF37] mt-0.5 shrink-0" />
                  <span>
                    1. En Chrome o Edge, abre el menú (<strong className="text-[#F5F2EB]">⋮</strong>) en la esquina superior derecha.
                  </span>
                </div>
                <div className="flex items-start gap-3">
                  <Smartphone className="w-4 h-4 text-[#D4AF37] mt-0.5 shrink-0" />
                  <span>
                    2. Toca <strong className="text-[#F5F2EB]">Instalar aplicación</strong> o{' '}
                    <strong className="text-[#F5F2EB]">Agregar a la pantalla principal</strong>.
                  </span>
                </div>
                <p className="pt-1 text-xs text-[#A8A297]">
                  Por seguridad, Android e iOS siempre piden un toque de confirmación antes de crear el ícono en el celular.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full min-h-[46px] rounded-xl bg-[#D4AF37] text-[#0A0A0A] text-sm font-semibold hover:bg-[#E2C258] transition-colors cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
};
