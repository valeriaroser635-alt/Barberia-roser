import React, { useEffect, useState } from 'react';
import { Download, Mail, MapPin, Phone, Scissors, X } from 'lucide-react';
import {
  DEFAULT_ACCEPTED_PAYMENTS,
  formatCOP,
  getClientPaymentLabel,
  PLAN_TIERS,
  SERVICES,
} from '../data/atelierData';
import { fetchBarberPhotosFromCloud } from '../hooks/useAtelierStore';
import { BarberAccount, BarberCatalogPhoto } from '../types';
import { BarberLocationMap } from './BarberLocationMap';

interface BarberProfileModalProps {
  barber: BarberAccount | null;
  onClose: () => void;
  showOwnerDetails?: boolean;
}

export const BarberProfileModal: React.FC<BarberProfileModalProps> = ({
  barber,
  onClose,
  showOwnerDetails = false,
}) => {
  const [previewPhoto, setPreviewPhoto] = useState<BarberCatalogPhoto | null>(null);
  const [cloudPhotos, setCloudPhotos] = useState<BarberCatalogPhoto[]>([]);
  const [loadingPhotos, setLoadingPhotos] = useState(false);

  useEffect(() => {
    if (!barber) {
      setCloudPhotos([]);
      return;
    }
    const existing = (barber.catalogPhotos ?? []).filter((p) => p.dataUrl);
    if (existing.length > 0) {
      setCloudPhotos(existing);
      return;
    }
    let active = true;
    setLoadingPhotos(true);
    void fetchBarberPhotosFromCloud(barber.id).then((list) => {
      if (!active) return;
      setCloudPhotos(list);
      setLoadingPhotos(false);
    });
    return () => {
      active = false;
    };
  }, [barber]);

  if (!barber) return null;

  const services =
    barber.customServices && barber.customServices.length > 0
      ? barber.customServices
      : SERVICES;
  const photos = cloudPhotos;
  const plan = PLAN_TIERS.find((p) => p.id === barber.planId);

  const safeFilename = (title: string, idx: number) => {
    const clean = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-|-$/g, '');
    return `${barber.name.toLowerCase().replace(/\s+/g, '-')}-${clean || `foto-${idx + 1}`}.jpg`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="barber-profile-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-[#D4AF37]/35 bg-[#121210] p-6 sm:p-7 text-[#F5F2EB] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#26231D] pb-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#D4AF37]">
              {barber.shopName} · {barber.stationLabel}
            </p>
            <h2
              id="barber-profile-title"
              className="mt-1 font-display text-2xl sm:text-3xl text-[#F5F2EB] tracking-tight"
            >
              {barber.name}
            </h2>
            <p className="mt-1 text-xs text-[#A8A297]">
              {barber.specialty} · {barber.experienceYears} años exp. · {barber.sector}
            </p>
            <div className="mt-2 inline-flex items-center gap-2 text-xs font-semibold">
              <span
                className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                  barber.isAvailable
                    ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)] animate-pulse'
                    : 'bg-[#6E685C]'
                }`}
                aria-hidden="true"
              />
              <span className={barber.isAvailable ? 'text-emerald-300' : 'text-[#8F897D]'}>
                {barber.isAvailable
                  ? 'Disponible ahora · Barbería abierta'
                  : 'No disponible · Barbería cerrada'}
              </span>
              {barber.availabilityUpdatedAt && (
                <span className="font-mono text-[10px] font-normal text-[#8F897D]">
                  ({barber.availabilityUpdatedAt})
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar perfil"
            className="min-h-[42px] min-w-[42px] -mr-2 -mt-2 flex items-center justify-center rounded-lg text-[#A8A297] hover:text-[#F5F2EB] hover:bg-[#1E1D19] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contact & Owner details */}
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#C8C2B6]">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#D4AF37]" />
            {barber.shopAddress || `${barber.sector}, Medellín`}
          </span>
          {barber.phone && (
            <span className="inline-flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-[#D4AF37]" />
              {barber.phone}
            </span>
          )}
          {showOwnerDetails && (
            <span className="inline-flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-[#D4AF37]" />
              {barber.email}
            </span>
          )}
          {showOwnerDetails && plan && (
            <span className="text-[#F3E3B3]">
              Plan: {plan.name} (
              {barber.planStatus === 'active'
                ? 'Activo'
                : barber.planStatus === 'pending_payment'
                  ? 'Por aprobar'
                  : 'Pausado'}
              )
            </span>
          )}
        </div>

        {showOwnerDetails && barber.paymentReference && (
          <p className="mt-3 rounded-lg border border-[#D4AF37]/30 bg-[#17150F] px-3 py-2 text-xs text-[#E5E0D5]">
            Comprobante / Referencia de pago:{' '}
            <span className="font-mono text-[#D4AF37]">{barber.paymentReference}</span>
          </p>
        )}

        {barber.bio && (
          <p className="mt-4 text-sm leading-relaxed text-[#D5CFC2]">{barber.bio}</p>
        )}

        <p className="mt-3 text-xs text-[#C8C2B6]">
          <span className="font-semibold text-[#D4AF37]">Pagos al terminar el corte:</span>{' '}
          {(barber.acceptedPaymentMethods && barber.acceptedPaymentMethods.length > 0
            ? barber.acceptedPaymentMethods
            : DEFAULT_ACCEPTED_PAYMENTS
          )
            .map((m) => getClientPaymentLabel(m))
            .join(' · ')}
          {barber.barberPaymentDetail ? ` (${barber.barberPaymentDetail})` : ''}
        </p>

        {/* Interactive Google Maps Location & Travel Minutes */}
        <BarberLocationMap barber={barber} />

        {barber.teamMembers && barber.teamMembers.length > 0 && (
          <div className="mt-6">
            <p className="text-xs font-semibold text-[#D4AF37] mb-3">
              Equipo de barberos de esta sede ({barber.teamMembers.length})
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {barber.teamMembers.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-[#26231D] bg-[#0D0C0A] p-3"
                >
                  <p className="font-mono text-[10px] text-[#D4AF37]">{m.stationLabel}</p>
                  <p className="text-xs font-semibold text-[#F5F2EB] truncate">{m.name}</p>
                  <p className="text-[11px] text-[#8F897D] truncate">{m.specialty}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Services offered */}
        <div className="mt-6">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF37] mb-3">
            <Scissors className="w-3.5 h-3.5" />
            <span>Servicios ofrecidos ({services.length})</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {services.map((svc) => (
              <div
                key={svc.id}
                className="rounded-xl border border-[#26231D] bg-[#0D0C0A] p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-semibold text-[#F5F2EB]">{svc.name}</p>
                  <span className="font-mono tabular-nums text-xs font-semibold text-[#D4AF37] whitespace-nowrap shrink-0">
                    {formatCOP(svc.priceCop)}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#A8A297] leading-relaxed">
                  {svc.description}
                </p>
                <p className="mt-1.5 text-[11px] font-mono text-[#8F897D]">
                  {svc.durationMin} min · {svc.category}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Photo catalog with download button */}
        <div className="mt-6">
          <div className="flex items-center justify-between gap-2 mb-3">
            <p className="text-xs font-semibold text-[#D4AF37]">
              Catálogo de fotos ({photos.length})
            </p>
            {photos.length > 0 && (
              <p className="text-[11px] text-[#8F897D]">
                Toca una foto para ampliarla o «Descargar» para guardarla.
              </p>
            )}
          </div>

          {loadingPhotos ? (
            <div className="rounded-xl border border-[#26231D] bg-[#0D0C0A] p-6 text-center text-xs text-[#A8A297]">
              Cargando catálogo de fotos...
            </div>
          ) : photos.length === 0 ? (
            <div className="rounded-xl border border-[#26231D] bg-[#0D0C0A] p-6 text-center text-xs text-[#8F897D]">
              Este barbero aún no ha subido fotos a su catálogo.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {photos.map((photo, idx) => (
                <div
                  key={photo.id}
                  className="overflow-hidden rounded-xl border border-[#26231D] bg-[#0D0C0A] flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => setPreviewPhoto(photo)}
                    className="relative aspect-square w-full overflow-hidden bg-[#17150F] cursor-pointer"
                  >
                    <img
                      src={photo.dataUrl}
                      alt={photo.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover hover:scale-[1.03] transition-transform"
                    />
                  </button>
                  <div className="p-2.5 flex items-center justify-between gap-2">
                    <p className="text-[11px] font-medium text-[#E5E0D5] truncate">
                      {photo.title}
                    </p>
                    <a
                      href={photo.dataUrl}
                      download={safeFilename(photo.title, idx)}
                      aria-label={`Descargar ${photo.title}`}
                      className="inline-flex items-center justify-center min-h-[30px] min-w-[30px] rounded-lg border border-[#D4AF37]/40 text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#0A0A0A] transition-colors shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Fullscreen lightbox preview */}
      {previewPhoto && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/95 p-4"
          onClick={(e) => {
            e.stopPropagation();
            setPreviewPhoto(null);
          }}
        >
          <div
            className="max-w-2xl w-full space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={previewPhoto.dataUrl}
              alt={previewPhoto.title}
              className="w-full max-h-[75vh] object-contain rounded-2xl border border-[#D4AF37]/30"
            />
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-[#F5F2EB] truncate">
                {previewPhoto.title}
              </p>
              <div className="flex items-center gap-2">
                <a
                  href={previewPhoto.dataUrl}
                  download={safeFilename(previewPhoto.title, 0)}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-xl bg-[#D4AF37] text-[#0A0A0A] text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Descargar</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewPhoto(null)}
                  className="min-h-[38px] px-4 rounded-xl border border-[#2C2820] text-xs text-[#E5E0D5] cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
