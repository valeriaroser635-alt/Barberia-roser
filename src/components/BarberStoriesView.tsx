import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Plus,
  Scissors,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { MEDELLIN_SECTORS, OWNER_NAME } from '../data/atelierData';
import { BarberAccount, BarberStory, SessionAccount } from '../types';

interface BarberStoriesViewProps {
  stories: BarberStory[];
  barbers: BarberAccount[];
  session: SessionAccount | null;
  onCreateStory: (payload: {
    barberId: string;
    barberName: string;
    shopName: string;
    sector: string;
    title: string;
    caption: string;
    promoTag?: string;
    imageDataUrl: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onDeleteStory: (storyId: string) => void;
  onBookBarber: (barberId: string) => void;
  onExploreNearby: () => void;
  onOpenRegisterBarber: () => void;
}

const PROMO_TAGS = ['Promoción', 'Nuevo corte', 'Agenda abierta', 'Barba', 'Combo'];
const STORY_DURATION_MS = 6000;
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_DATA_URL_LEN = 560000;

function formatRelativeTime(createdAtMs: number, nowMs: number): string {
  const diffMin = Math.max(0, Math.floor((nowMs - createdAtMs) / 60000));
  if (diffMin < 1) return 'Hace un momento';
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `Hace ${diffHours} h`;
  const diffDays = Math.floor(diffHours / 24);
  return diffDays === 1 ? 'Hace 1 día' : `Hace ${diffDays} días`;
}

async function compressStoryImage(file: File): Promise<string> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Formato de imagen no compatible.'));
    el.src = rawUrl;
  });

  const passes: { maxW: number; quality: number }[] = [
    { maxW: 960, quality: 0.78 },
    { maxW: 780, quality: 0.62 },
    { maxW: 620, quality: 0.48 },
    { maxW: 520, quality: 0.36 },
  ];

  for (const pass of passes) {
    const scale = Math.min(1, pass.maxW / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No se pudo procesar la foto.');
    ctx.drawImage(img, 0, 0, width, height);
    const out = canvas.toDataURL('image/jpeg', pass.quality);
    if (out.length <= MAX_DATA_URL_LEN) return out;
  }

  throw new Error('La foto sigue siendo muy pesada. Prueba con otra imagen.');
}

export const BarberStoriesView: React.FC<BarberStoriesViewProps> = ({
  stories,
  barbers,
  session,
  onCreateStory,
  onDeleteStory,
  onBookBarber,
  onExploreNearby,
  onOpenRegisterBarber,
}) => {
  const [sectorFilter, setSectorFilter] = useState<string>('Todos');
  const [windowFilter, setWindowFilter] = useState<'all' | '24h'>('all');
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [progressPct, setProgressPct] = useState(0);
  const [uploadOpen, setUploadOpen] = useState(false);

  // Upload form state
  const [selectedBarberId, setSelectedBarberId] = useState('');
  const [customShopName, setCustomShopName] = useState('');
  const [customSector, setCustomSector] = useState(MEDELLIN_SECTORS[0].name);
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [promoTag, setPromoTag] = useState<string>('Promoción');
  const [imageDataUrl, setImageDataUrl] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 60000);
    return () => window.clearInterval(id);
  }, []);

  const canPublish = session?.role === 'barber' || session?.role === 'owner';

  const barberAvailabilityById = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const b of barbers) map.set(b.id, Boolean(b.isAvailable));
    return map;
  }, [barbers]);

  const activeStories = useMemo(() => {
    return stories.filter((s) => {
      if (s.expiresAtMs && s.expiresAtMs < nowMs) return false;
      if (windowFilter === '24h' && nowMs - s.createdAtMs > DAY_MS) return false;
      if (sectorFilter !== 'Todos' && s.sector !== sectorFilter) return false;
      return true;
    });
  }, [stories, nowMs, windowFilter, sectorFilter]);

  const shopRings = useMemo(() => {
    const groups = new Map<
      string,
      {
        shopKey: string;
        barberId: string;
        shopName: string;
        barberName: string;
        sector: string;
        coverUrl: string;
        count: number;
        firstIndex: number;
        isAvailable: boolean;
      }
    >();

    activeStories.forEach((story, idx) => {
      const key = (story.barberId || story.shopName).toLowerCase();
      const existing = groups.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        groups.set(key, {
          shopKey: key,
          barberId: story.barberId,
          shopName: story.shopName,
          barberName: story.barberName,
          sector: story.sector,
          coverUrl: story.imageDataUrl,
          count: 1,
          firstIndex: idx,
          isAvailable: Boolean(barberAvailabilityById.get(story.barberId)),
        });
      }
    });

    return Array.from(groups.values());
  }, [activeStories, barberAvailabilityById]);

  const currentStory = viewerIndex !== null ? activeStories[viewerIndex] ?? null : null;

  // Auto-advance progress inside vertical story viewer
  useEffect(() => {
    if (viewerIndex === null || !currentStory) return;
    setProgressPct(0);
    const start = Date.now();
    const tick = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min(100, (elapsed / STORY_DURATION_MS) * 100);
      setProgressPct(pct);
      if (elapsed >= STORY_DURATION_MS) {
        if (viewerIndex + 1 < activeStories.length) {
          setViewerIndex(viewerIndex + 1);
        } else {
          setViewerIndex(null);
        }
      }
    }, 80);
    return () => window.clearInterval(tick);
  }, [viewerIndex, activeStories.length, currentStory?.id]);

  // Keyboard navigation for story viewer
  useEffect(() => {
    if (viewerIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setViewerIndex(null);
      if (e.key === 'ArrowRight') {
        setViewerIndex((i) => (i !== null && i + 1 < activeStories.length ? i + 1 : null));
      }
      if (e.key === 'ArrowLeft') {
        setViewerIndex((i) => (i !== null && i > 0 ? i - 1 : 0));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewerIndex, activeStories.length]);

  const handleOpenPublish = () => {
    if (!canPublish) {
      onOpenRegisterBarber();
      return;
    }
    setUploadError('');
    setTitle('');
    setCaption('');
    setImageDataUrl('');
    setPromoTag('Promoción');
    if (session?.role === 'barber') {
      setSelectedBarberId(session.id);
      setCustomShopName(session.shopName);
      setCustomSector(session.sector);
    } else {
      setSelectedBarberId(barbers[0]?.id || 'barber-roser-oficial');
      setCustomShopName(barbers[0]?.shopName || 'Barbería Roser · Medellín');
      setCustomSector(barbers[0]?.sector || MEDELLIN_SECTORS[0].name);
    }
    setUploadOpen(true);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    try {
      const compressed = await compressStoryImage(file);
      setImageDataUrl(compressed);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'No se pudo cargar la foto.');
    }
  };

  const handleSubmitStory = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError('');
    if (!imageDataUrl) {
      setUploadError('Selecciona una foto de tu trabajo o promoción.');
      return;
    }
    if (!title.trim()) {
      setUploadError('Escribe un título corto para tu historia.');
      return;
    }

    setUploading(true);
    let barberId = 'barber-roser-oficial';
    let barberName = OWNER_NAME;
    let shopName = customShopName.trim() || 'Barbería Roser · Medellín';
    let sector = customSector;

    if (session?.role === 'barber') {
      barberId = session.id;
      barberName = session.name;
      shopName = session.shopName;
      sector = session.sector;
    } else if (selectedBarberId) {
      const picked = barbers.find((b) => b.id === selectedBarberId);
      if (picked) {
        barberId = picked.id;
        barberName = picked.name;
        shopName = picked.shopName;
        sector = picked.sector;
      }
    }

    const res = await onCreateStory({
      barberId,
      barberName,
      shopName,
      sector,
      title: title.trim(),
      caption: caption.trim(),
      promoTag,
      imageDataUrl,
    });
    setUploading(false);

    if (!res.ok) {
      setUploadError(res.error || 'No se pudo publicar la historia.');
      return;
    }
    setUploadOpen(false);
    setTitle('');
    setCaption('');
    setImageDataUrl('');
  };

  const canDeleteStory = (story: BarberStory) => {
    if (!session) return false;
    if (session.role === 'owner') return true;
    return session.role === 'barber' && (story.ownerUid === session.ownerUid || story.barberId === session.id);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 border-b border-[#242018] pb-7">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#D4AF37]">
            Publicidad y vitrina real · Medellín
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-5xl leading-[1.05] tracking-[-0.02em] text-[#F5F2EB]">
            Historias de Barberías
          </h1>
          <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#A8A297]">
            Descubre cortes recientes, promociones y turnos abiertos publicados directamente por las barberías registradas para darse a conocer ante los clientes.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenPublish}
          className="self-start sm:self-end inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-xl bg-[#D4AF37] text-[#0A0A0A] text-sm font-bold hover:bg-[#E2C258] active:scale-[0.99] transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-lg"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>{canPublish ? 'Publicar historia' : 'Subir mi barbería'}</span>
        </button>
      </div>

      {/* Story Rings Rail (Instagram Stories style) */}
      {shopRings.length > 0 && (
        <section className="mt-7" aria-label="Historias activas">
          <p className="text-xs font-medium text-[#C8C2B6] mb-3.5">
            Toca una barbería para ver sus historias en pantalla completa
          </p>
          <div className="flex items-start gap-4 overflow-x-auto pb-3">
            {shopRings.map((ring) => (
              <button
                key={ring.shopKey}
                type="button"
                onClick={() => setViewerIndex(ring.firstIndex)}
                className="group flex flex-col items-center gap-2 shrink-0 w-20 text-center cursor-pointer"
              >
                <div className="relative p-[2.5px] rounded-full bg-gradient-to-tr from-[#9A7A1F] via-[#F3E3B3] to-[#D4AF37] group-hover:scale-105 transition-transform">
                  <div className="h-16 w-16 rounded-full overflow-hidden border-2 border-[#0A0A0A] bg-[#17150F]">
                    <img
                      src={ring.coverUrl}
                      alt={`Historia de ${ring.shopName}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  {ring.isAvailable && (
                    <span
                      title="Barbería disponible ahora"
                      className="absolute bottom-0.5 right-0.5 h-3.5 w-3.5 rounded-full bg-emerald-400 border-2 border-[#0A0A0A]"
                    />
                  )}
                </div>
                <span className="text-[11px] font-medium text-[#E5E0D5] leading-tight line-clamp-2 group-hover:text-[#D4AF37] transition-colors">
                  {ring.shopName}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Filters */}
      <div className="mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#242018] pb-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {['Todos', ...MEDELLIN_SECTORS.map((s) => s.name)].map((sec) => {
            const active = sectorFilter === sec;
            return (
              <button
                key={sec}
                type="button"
                onClick={() => setSectorFilter(sec)}
                className={`min-h-[36px] px-3.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#F3E3B3]'
                    : 'border-[#26231D] text-[#A8A297] hover:text-[#F5F2EB]'
                }`}
              >
                {sec}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 shrink-0 text-xs">
          <button
            type="button"
            onClick={() => setWindowFilter('all')}
            className={`min-h-[34px] px-3 rounded-lg transition-colors cursor-pointer ${
              windowFilter === 'all'
                ? 'bg-[#17150F] text-[#D4AF37] font-semibold'
                : 'text-[#8F897D] hover:text-[#F5F2EB]'
            }`}
          >
            Últimos 7 días
          </button>
          <button
            type="button"
            onClick={() => setWindowFilter('24h')}
            className={`min-h-[34px] px-3 rounded-lg transition-colors cursor-pointer ${
              windowFilter === '24h'
                ? 'bg-[#17150F] text-[#D4AF37] font-semibold'
                : 'text-[#8F897D] hover:text-[#F5F2EB]'
            }`}
          >
            Últimas 24 h
          </button>
        </div>
      </div>

      {/* Editorial Advertising Grid */}
      {activeStories.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-[#26231D] bg-[#121210] px-6 py-14 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#D4AF37]/35 bg-[#17150F] text-[#D4AF37]">
            <Scissors className="w-6 h-6" />
          </div>
          <h2 className="mt-5 font-display text-2xl sm:text-3xl text-[#F5F2EB]">
            Aún no hay historias publicadas aquí
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#A8A297]">
            Este espacio es la vitrina de publicidad gratuita para que las barberías muestren fotos reales de sus cortes, promociones y horarios abiertos en Medellín.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleOpenPublish}
              className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 rounded-xl bg-[#D4AF37] text-[#0A0A0A] text-sm font-bold hover:bg-[#E2C258] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{canPublish ? 'Publicar primera historia' : 'Registrar mi barbería y publicar'}</span>
            </button>
            <button
              type="button"
              onClick={onExploreNearby}
              className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 rounded-xl border border-[#D4AF37]/45 text-sm font-semibold text-[#F3E3B3] hover:bg-[#D4AF37] hover:text-[#0A0A0A] transition-colors cursor-pointer"
            >
              <MapPin className="w-4 h-4" />
              <span>Ver barberías cercanas</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {activeStories.map((story, idx) => {
            const isOnline = Boolean(barberAvailabilityById.get(story.barberId));
            return (
              <article
                key={story.id}
                className="group flex flex-col overflow-hidden rounded-3xl border border-[#26231D] bg-[#121210] hover:border-[#D4AF37]/50 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setViewerIndex(idx)}
                  className="relative aspect-[4/5] w-full overflow-hidden bg-[#0D0C0A] text-left cursor-pointer"
                >
                  <img
                    src={story.imageDataUrl}
                    alt={`${story.title} — ${story.shopName}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                  />
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(to top, rgba(10,10,10,0.92) 0%, rgba(10,10,10,0.22) 48%, rgba(10,10,10,0.4) 100%)',
                    }}
                  />
                  <div className="absolute top-4 inset-x-4 flex items-center justify-between gap-2 text-[11px] font-semibold">
                    <span className="text-[#F3E3B3] drop-shadow">
                      {story.promoTag || 'Historia'}
                    </span>
                    <span className="text-[#E5DFD2] drop-shadow">
                      {formatRelativeTime(story.createdAtMs, nowMs)}
                    </span>
                  </div>
                  <div className="absolute bottom-4 inset-x-4">
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#D4AF37]">
                      {isOnline && (
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      )}
                      <span>
                        {story.shopName} · {story.sector}
                      </span>
                    </p>
                    <h2 className="mt-1 font-display text-xl leading-snug text-[#F5F2EB]">
                      {story.title}
                    </h2>
                  </div>
                </button>

                <div className="p-5 flex flex-col flex-1 gap-4">
                  {story.caption && (
                    <p className="text-xs leading-relaxed text-[#C2BCB0] flex-1">
                      {story.caption}
                    </p>
                  )}
                  <div className="pt-3 border-t border-[#242018] flex items-center justify-between gap-3">
                    <div className="min-w-0 text-[11px] text-[#8F897D] truncate">
                      Por <span className="text-[#E5DFD2] font-medium">{story.barberName}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {canDeleteStory(story) && (
                        <button
                          type="button"
                          onClick={() => onDeleteStory(story.id)}
                          aria-label="Eliminar historia"
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-[#2C2820] text-[#A8A297] hover:border-red-500/60 hover:text-red-300 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onBookBarber(story.barberId)}
                        className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-lg bg-[#D4AF37] text-[#0A0A0A] text-xs font-semibold hover:bg-[#E2C258] transition-colors cursor-pointer"
                      >
                        <span>Reservar</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* FULL-SCREEN VERTICAL STORY VIEWER */}
      {currentStory && viewerIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-md p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Historia de ${currentStory.shopName}`}
          onClick={() => setViewerIndex(null)}
        >
          <div
            className="relative w-full h-full sm:h-[88vh] sm:max-w-[460px] overflow-hidden sm:rounded-3xl border-0 sm:border sm:border-[#D4AF37]/40 bg-[#0A0A0A] shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Progress bars */}
            <div className="absolute top-3 inset-x-3 z-20 flex items-center gap-1">
              {activeStories.map((s, idx) => (
                <div key={s.id} className="h-1 flex-1 overflow-hidden rounded-full bg-white/25">
                  <div
                    className="h-full bg-[#D4AF37] transition-[width] duration-75"
                    style={{
                      width:
                        idx < viewerIndex
                          ? '100%'
                          : idx === viewerIndex
                            ? `${progressPct}%`
                            : '0%',
                    }}
                  />
                </div>
              ))}
            </div>

            {/* Viewer Header */}
            <div className="absolute top-7 inset-x-4 z-20 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#F5F2EB] truncate drop-shadow">
                  {currentStory.shopName}
                </p>
                <p className="text-[11px] text-[#E5DFD2] drop-shadow">
                  {currentStory.barberName} · {currentStory.sector} ·{' '}
                  {formatRelativeTime(currentStory.createdAtMs, nowMs)}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {canDeleteStory(currentStory) && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteStory(currentStory.id);
                      setViewerIndex(null);
                    }}
                    aria-label="Eliminar historia"
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-full bg-black/55 text-[#F5F2EB] hover:bg-red-600/80 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setViewerIndex(null)}
                  aria-label="Cerrar historia"
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-full bg-black/55 text-[#F5F2EB] hover:bg-black/80 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Main Image */}
            <img
              src={currentStory.imageDataUrl}
              alt={currentStory.title}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(to bottom, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.08) 28%, rgba(0,0,0,0.16) 58%, rgba(0,0,0,0.92) 100%)',
              }}
            />

            {/* Tap navigation zones */}
            <button
              type="button"
              aria-label="Historia anterior"
              onClick={() => setViewerIndex(Math.max(0, viewerIndex - 1))}
              className="absolute inset-y-20 left-0 w-1/3 z-10 cursor-pointer"
            />
            <button
              type="button"
              aria-label="Siguiente historia"
              onClick={() =>
                setViewerIndex(viewerIndex + 1 < activeStories.length ? viewerIndex + 1 : null)
              }
              className="absolute inset-y-20 right-0 w-1/3 z-10 cursor-pointer"
            />

            {/* Desktop side arrows */}
            {viewerIndex > 0 && (
              <button
                type="button"
                aria-label="Anterior"
                onClick={() => setViewerIndex(viewerIndex - 1)}
                className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-20 h-9 w-9 items-center justify-center rounded-full bg-black/55 text-[#F5F2EB] hover:bg-[#D4AF37] hover:text-[#0A0A0A] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}
            {viewerIndex + 1 < activeStories.length && (
              <button
                type="button"
                aria-label="Siguiente"
                onClick={() => setViewerIndex(viewerIndex + 1)}
                className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-20 h-9 w-9 items-center justify-center rounded-full bg-black/55 text-[#F5F2EB] hover:bg-[#D4AF37] hover:text-[#0A0A0A] transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}

            {/* Viewer Footer Overlay */}
            <div className="absolute bottom-0 inset-x-0 z-20 p-5 sm:p-6">
              {currentStory.promoTag && (
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4AF37]">
                  {currentStory.promoTag}
                </p>
              )}
              <h3 className="mt-1 font-display text-2xl leading-tight text-[#F5F2EB]">
                {currentStory.title}
              </h3>
              {currentStory.caption && (
                <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#E5DFD2]">
                  {currentStory.caption}
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  const targetBarberId = currentStory.barberId;
                  setViewerIndex(null);
                  onBookBarber(targetBarberId);
                }}
                className="mt-5 w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#D4AF37] text-[#0A0A0A] text-sm font-bold hover:bg-[#E2C258] transition-colors cursor-pointer shadow-lg"
              >
                <span>Reservar en esta barbería</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* UPLOAD STORY MODAL */}
      {uploadOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/82 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Publicar historia de barbería"
          onClick={() => setUploadOpen(false)}
        >
          <div
            className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-[#D4AF37]/35 bg-[#121210] p-6 text-[#F5F2EB] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#D4AF37]">
                  Publicidad gratuita · 7 días visible
                </p>
                <h2 className="mt-1 font-display text-2xl text-[#F5F2EB]">
                  Publicar nueva historia
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setUploadOpen(false)}
                aria-label="Cerrar"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#A8A297] hover:text-[#F5F2EB] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmitStory(e)} className="mt-5 space-y-4">
              {session?.role === 'owner' && (
                <div className="space-y-3 rounded-xl border border-[#26231D] bg-[#0D0C0A] p-3.5">
                  <label className="block text-[11px] font-medium text-[#D4AF37]">
                    Barbería que promocionas
                  </label>
                  {barbers.length > 0 ? (
                    <select
                      value={selectedBarberId}
                      onChange={(e) => {
                        setSelectedBarberId(e.target.value);
                        const found = barbers.find((b) => b.id === e.target.value);
                        if (found) {
                          setCustomShopName(found.shopName);
                          setCustomSector(found.sector);
                        }
                      }}
                      className="w-full min-h-[42px] rounded-lg border border-[#2C2820] bg-[#0A0A0A] px-3 text-xs text-[#F5F2EB]"
                    >
                      {barbers.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.shopName} ({b.name})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={customShopName}
                        onChange={(e) => setCustomShopName(e.target.value)}
                        placeholder="Nombre de la barbería"
                        className="w-full min-h-[40px] rounded-lg border border-[#2C2820] bg-[#0A0A0A] px-3 text-xs text-[#F5F2EB]"
                      />
                      <select
                        value={customSector}
                        onChange={(e) => setCustomSector(e.target.value)}
                        className="w-full min-h-[40px] rounded-lg border border-[#2C2820] bg-[#0A0A0A] px-3 text-xs text-[#F5F2EB]"
                      >
                        {MEDELLIN_SECTORS.map((s) => (
                          <option key={s.id} value={s.name}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              )}

              {/* Photo uploader */}
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleFileChange(e)}
                  className="hidden"
                />
                {imageDataUrl ? (
                  <div className="relative overflow-hidden rounded-2xl border border-[#D4AF37]/40 bg-[#0A0A0A]">
                    <img
                      src={imageDataUrl}
                      alt="Vista previa de historia"
                      className="max-h-72 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="absolute bottom-3 right-3 min-h-[34px] px-3 rounded-lg bg-black/75 border border-[#D4AF37]/40 text-[11px] font-semibold text-[#F3E3B3] cursor-pointer"
                    >
                      Cambiar foto
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-10 rounded-2xl border border-dashed border-[#D4AF37]/50 bg-[#17150F]/60 hover:bg-[#17150F] flex flex-col items-center justify-center gap-2 text-xs text-[#E5DFD2] transition-colors cursor-pointer"
                  >
                    <Upload className="w-5 h-5 text-[#D4AF37]" />
                    <span className="font-semibold">Subir foto del corte o promoción</span>
                    <span className="text-[11px] text-[#8F897D]">
                      Se ajusta automáticamente para cargar rápido en celulares
                    </span>
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A8A297] mb-1.5">
                  Etiqueta
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {PROMO_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setPromoTag(tag)}
                      className={`min-h-[34px] px-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                        promoTag === tag
                          ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#F3E3B3]'
                          : 'border-[#2C2820] text-[#A8A297] hover:text-[#F5F2EB]'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A8A297] mb-1.5">
                  Título llamativo
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej: Skin fade + barba con toalla caliente"
                  className="w-full min-h-[44px] rounded-xl border border-[#2C2820] bg-[#0A0A0A] px-3.5 text-sm text-[#F5F2EB] placeholder:text-[#6E685C] focus:border-[#D4AF37] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A8A297] mb-1.5">
                  Mensaje o promoción (opcional)
                </label>
                <textarea
                  rows={2}
                  maxLength={280}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Ej: Hoy turnos disponibles de 2pm a 7pm en El Poblado. Reserva directo aquí."
                  className="w-full rounded-xl border border-[#2C2820] bg-[#0A0A0A] px-3.5 py-2.5 text-sm text-[#F5F2EB] placeholder:text-[#6E685C] focus:border-[#D4AF37] focus:outline-none resize-none"
                />
              </div>

              {uploadError && (
                <p className="rounded-xl border border-red-500/40 bg-red-950/35 px-3 py-2 text-xs text-red-200">
                  {uploadError}
                </p>
              )}

              <button
                type="submit"
                disabled={uploading}
                className="w-full min-h-[48px] rounded-xl bg-[#D4AF37] text-[#0A0A0A] text-sm font-bold hover:bg-[#E2C258] transition-colors cursor-pointer disabled:opacity-60"
              >
                {uploading ? 'Publicando...' : 'Publicar historia ahora'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
