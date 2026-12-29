import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Film,
  Image as ImageIcon,
  Scissors,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { FOUNDERS_TARGET_SHOPS, OWNER_WHATSAPP } from '../data/atelierData';
import { WhatsAppIcon } from './WhatsAppIcon';

interface PromoKitPanelProps {
  audience: 'owner' | 'barber';
  shopName?: string;
  barberName?: string;
  onOpenStories?: () => void;
}

interface PromoAssetItem {
  id: string;
  title: string;
  subtitle: string;
  type: 'video' | 'image';
  url: string;
  filename: string;
  sizeLabel: string;
  aspectClass: string;
}

const PROMO_ASSETS: PromoAssetItem[] = [
  {
    id: 'video-promo',
    title: 'Video promocional (9:16)',
    subtitle:
      '25,6 s con música ambiente suave. Ideal para Estados de WhatsApp, Instagram Reels y TikTok invitando a barberos y clientes.',
    type: 'video',
    url: '/video-promo-barberia-roser.mp4',
    filename: 'video-promo-barberia-roser.mp4',
    sizeLabel: '5,1 MB · MP4 · 1080×1920',
    aspectClass: 'aspect-[9/16] max-h-[460px]',
  },
  {
    id: 'afiche-promo',
    title: 'Afiche promocional con logotipo',
    subtitle:
      'Diseño oficial en negro y dorado con el logo R, beneficios clave, Fase 1 $0 COP hasta 50 barberías y contacto WhatsApp.',
    type: 'image',
    url: '/promo-barberia-roser.jpg',
    filename: 'promo-barberia-roser.jpg',
    sizeLabel: 'JPG · 1080×1440',
    aspectClass: 'aspect-[3/4] max-h-[460px]',
  },
  {
    id: 'imagen-app',
    title: 'Imagen oficial de la app',
    subtitle:
      'Presentación editorial del celular sobre mármol negro con el logotipo dorado R, botón RESERVAR y horarios disponibles.',
    type: 'image',
    url: '/imagen-app-barberia-roser.jpg',
    filename: 'imagen-app-barberia-roser.jpg',
    sizeLabel: 'JPG · 3:4',
    aspectClass: 'aspect-[3/4] max-h-[460px]',
  },
  {
    id: 'logotipo-oficial',
    title: 'Logotipo oficial Barbería Roser',
    subtitle:
      'Ícono dorado R sobre fondo negro mate listo para foto de perfil, volantes o historias.',
    type: 'image',
    url: '/pwa-512x512.png',
    filename: 'logo-barberia-roser.png',
    sizeLabel: 'PNG · 512×512',
    aspectClass: 'aspect-square max-h-[360px]',
  },
  {
    id: 'portada-whatsapp',
    title: 'Portada para WhatsApp',
    subtitle:
      'Imagen horizontal de presentación para enviar por chat o publicar como banner.',
    type: 'image',
    url: '/portada-barberia-roser.jpg',
    filename: 'portada-barberia-roser.jpg',
    sizeLabel: 'JPG · Portada',
    aspectClass: 'aspect-[4/3] max-h-[360px]',
  },
];

const BARBER_BENEFITS = [
  'Agenda automática sin choques de horario (09:00 a 19:00) y bloqueo manual cuando quieras.',
  'Confirmación mutua con el cliente y alertas al instante cuando entra una nueva reserva.',
  'Publicidad gratis en la sección Historias y visibilidad en el mapa de Medellín.',
  'Botón Disponible ahora para captar clientes del sector cuando tienes la silla libre.',
  'Catálogo propio con tus precios en COP, fotos de cortes y medios de pago visibles.',
  `Fase 1 Fundadores: $0 COP en todos los planes hasta completar ${FOUNDERS_TARGET_SHOPS} barberías.`,
];

const CLIENT_BENEFITS = [
  '100% gratis siempre: los clientes nunca pagan por usar Barbería Roser.',
  'Reserva desde el celular en 4 pasos, sin esperar respuesta por WhatsApp.',
  'Ve horarios libres reales y confirma su cita con Pase VIP único.',
  'Encuentra barberías cercanas en Medellín y revisa quién está disponible ahora.',
  'Explora fotos reales, promociones en Historias y precios claros antes de ir.',
  'Elige cómo pagar en la barbería (efectivo, Nequi, Daviplata, transferencia o tarjeta).',
];

export const PromoKitPanel: React.FC<PromoKitPanelProps> = ({
  audience,
  shopName,
  barberName,
  onOpenStories,
}) => {
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadedId, setDownloadedId] = useState<string | null>(null);
  const [copiedMsg, setCopiedMsg] = useState(false);

  const shareMessage =
    audience === 'barber' && shopName
      ? `¡Hola! Ya puedes agendar tu cita en ${shopName}${barberName ? ` con ${barberName}` : ''} desde Barbería Roser sin esperar mensajes. Elige servicio, día y hora libre en segundos (es gratis para clientes): https://barberia-roser.vercel.app`
      : `¡Barbería en Medellín! Organiza tus citas sin choques, publica tus cortes en Historias y dile a tus clientes que reserven directo en Barbería Roser. Fase 1 Fundadores $0 COP hasta completar ${FOUNDERS_TARGET_SHOPS} barberías: https://barberia-roser.vercel.app · Info WhatsApp: 304 348 3129`;

  const handleDownload = async (asset: PromoAssetItem) => {
    setDownloadingId(asset.id);
    try {
      const response = await fetch(asset.url);
      if (!response.ok) throw new Error('fetch-failed');
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = asset.filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
      setDownloadedId(asset.id);
      window.setTimeout(() => {
        setDownloadedId((prev) => (prev === asset.id ? null : prev));
      }, 2600);
    } catch {
      const fallbackLink = document.createElement('a');
      fallbackLink.href = asset.url;
      fallbackLink.download = asset.filename;
      document.body.appendChild(fallbackLink);
      fallbackLink.click();
      fallbackLink.remove();
    } finally {
      setDownloadingId(null);
    }
  };

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(shareMessage);
      setCopiedMsg(true);
      window.setTimeout(() => setCopiedMsg(false), 2400);
    } catch {
      setCopiedMsg(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header banner with official logo */}
      <div className="rounded-2xl border border-[#D4AF37]/40 bg-gradient-to-br from-[#17140D] via-[#12110E] to-[#0D0C0A] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4">
        <img
          src="/pwa-192x192.png"
          alt="Logotipo oficial Barbería Roser"
          className="h-16 w-16 rounded-2xl border border-[#D4AF37]/50 object-cover shrink-0 shadow-lg"
        />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-[#D4AF37]">
            Panel de publicidad oficial · Barbería Roser
          </p>
          <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#F5F2EB]">
            {audience === 'barber'
              ? 'Promociona la app e invita a tus clientes'
              : 'Video, imágenes y beneficios listos para compartir'}
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm text-[#C8C2B6] leading-relaxed">
            Reproduce el video aquí mismo, revisa el afiche y la imagen oficial con logotipo, y toca{' '}
            <strong className="text-[#F3E3B3]">Descargar</strong> en cada archivo para guardarlo en tu celular o computador.
          </p>
        </div>
        {onOpenStories && (
          <button
            type="button"
            onClick={onOpenStories}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 rounded-xl border border-[#D4AF37]/50 bg-[#0D0C0A] text-xs font-semibold text-[#F3E3B3] hover:bg-[#D4AF37] hover:text-[#0A0A0A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Ir a Historias</span>
          </button>
        )}
      </div>

      {/* Benefits: Barber vs Client */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#121210] p-5">
          <div className="flex items-center gap-2.5 text-[#D4AF37]">
            <div className="h-9 w-9 rounded-xl border border-[#D4AF37]/35 bg-[#1B1710] flex items-center justify-center shrink-0">
              <Scissors className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                Ventajas
              </p>
              <h3 className="font-display text-xl font-semibold text-[#F5F2EB]">
                Beneficios para el barbero
              </h3>
            </div>
          </div>
          <ul className="mt-4 space-y-2.5 text-xs text-[#DFD9CC] leading-relaxed">
            {BARBER_BENEFITS.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-[#D4AF37] mt-0.5 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-[#2C2820] bg-[#121210] p-5">
          <div className="flex items-center gap-2.5 text-[#F3E3B3]">
            <div className="h-9 w-9 rounded-xl border border-[#D4AF37]/30 bg-[#171510] flex items-center justify-center shrink-0">
              <UserCheck className="w-4 h-4 text-[#D4AF37]" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                Ventajas
              </p>
              <h3 className="font-display text-xl font-semibold text-[#F5F2EB]">
                Beneficios para el cliente
              </h3>
            </div>
          </div>
          <ul className="mt-4 space-y-2.5 text-xs text-[#DFD9CC] leading-relaxed">
            {CLIENT_BENEFITS.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF37] mt-0.5 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Ready-to-share WhatsApp invitation message */}
      <div className="rounded-2xl border border-[#26231D] bg-[#121210] p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#D4AF37]">
              Mensaje listo para enviar por WhatsApp
            </p>
            <p className="mt-1 text-xs text-[#C8C2B6]">
              {audience === 'barber'
                ? 'Compártelo con tus clientes para que reserven contigo desde la app.'
                : 'Úsalo para invitar a barberos y clientes de Medellín.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyMessage}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-xl border border-[#D4AF37]/45 bg-[#0E0D0A] text-xs font-semibold text-[#F3E3B3] hover:bg-[#D4AF37] hover:text-[#0A0A0A] transition-colors cursor-pointer"
            >
              {copiedMsg ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedMsg ? 'Mensaje copiado' : 'Copiar mensaje'}</span>
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(shareMessage)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-[#25D366] text-[#051A0D] text-xs font-bold hover:bg-[#32DE72] transition-colors"
            >
              <WhatsAppIcon className="w-3.5 h-3.5 shrink-0" />
              <span>Compartir</span>
            </a>
          </div>
        </div>
        <p className="mt-3 rounded-xl border border-[#242018] bg-[#0B0A08] p-3.5 text-xs text-[#E5DFD2] leading-relaxed select-all">
          {shareMessage}
        </p>
      </div>

      {/* Video, Images & Logo Download Grid */}
      <div>
        <div className="mb-3 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-[#D4AF37]">
              Material descargable oficial
            </p>
            <h3 className="font-display text-2xl font-semibold text-[#F5F2EB]">
              Video, imágenes y logotipo
            </h3>
          </div>
          {audience === 'owner' && (
            <p className="text-[11px] text-[#A8A297]">
              Soporte directo: WhatsApp {OWNER_WHATSAPP.slice(2)}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {PROMO_ASSETS.map((asset) => {
            const isDownloading = downloadingId === asset.id;
            const isDownloaded = downloadedId === asset.id;
            return (
              <div
                key={asset.id}
                className={`flex flex-col rounded-2xl border border-[#26231D] bg-[#121210] overflow-hidden ${
                  asset.id === 'video-promo' ? 'md:col-span-2 lg:col-span-1' : ''
                }`}
              >
                <div
                  className={`bg-[#090908] w-full flex items-center justify-center overflow-hidden border-b border-[#242018] p-2 ${asset.aspectClass}`}
                >
                  {asset.type === 'video' ? (
                    <video
                      src={asset.url}
                      controls
                      playsInline
                      preload="metadata"
                      poster="/promo-barberia-roser.jpg"
                      className="h-full w-full object-contain rounded-lg bg-black"
                    />
                  ) : (
                    <img
                      src={asset.url}
                      alt={asset.title}
                      className="h-full w-full object-contain rounded-lg"
                    />
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col">
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#D4AF37]">
                    {asset.type === 'video' ? (
                      <Film className="w-3.5 h-3.5" />
                    ) : (
                      <ImageIcon className="w-3.5 h-3.5" />
                    )}
                    <span>{asset.sizeLabel}</span>
                  </p>
                  <h4 className="mt-1 font-display text-xl font-semibold text-[#F5F2EB]">
                    {asset.title}
                  </h4>
                  <p className="mt-1.5 text-xs text-[#A8A297] leading-relaxed flex-1">
                    {asset.subtitle}
                  </p>

                  <div className="mt-4 pt-3 border-t border-[#242018]">
                    <button
                      type="button"
                      onClick={() => handleDownload(asset)}
                      disabled={isDownloading}
                      className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#D4AF37] text-[#0A0A0A] text-xs font-semibold hover:bg-[#E2C258] disabled:opacity-70 transition-colors cursor-pointer"
                    >
                      {isDownloaded ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>¡Descargado!</span>
                        </>
                      ) : (
                        <>
                          <Download className="w-4 h-4" />
                          <span>{isDownloading ? 'Preparando...' : 'Descargar'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
