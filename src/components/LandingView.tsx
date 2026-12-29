import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Clock,
  MapPin,
  Scissors,
  ShieldCheck,
  User,
} from 'lucide-react';
import heroBarberToolsBg from '../assets/images/hero_barber_tools_bg_1798438295415.jpg';
import heroBarberTopPhoto from '../assets/images/hero_barber_top_photo_1798439842939.jpg';
import roserMedellinSkyline from '../assets/images/roser_medellin_skyline_1798504628740.jpg';
import roserRitualDetail from '../assets/images/roser_ritual_detail_1798504628206.jpg';
import roserVipExperience from '../assets/images/roser_vip_experience_1798504628623.jpg';
import {
  EXECUTIVE_PITCH,
  FOUNDERS_TARGET_SHOPS,
  formatCOP,
  MEDELLIN_SECTORS,
  OWNER_EMAIL,
  OWNER_NAME,
  PLAN_TIERS,
  SERVICES,
} from '../data/atelierData';
import {
  BarberAccount,
  LaunchPhaseId,
  OwnerBankAccount,
  OwnerPaymentMethod,
  PlanId,
  SessionAccount,
} from '../types';
import { PaymentMethodsBand } from './PaymentMethodsBand';
import { PWAInstallButton } from './PWAInstallButton';

interface LandingViewProps {
  barbers: BarberAccount[];
  barberCount: number;
  storyCount: number;
  launchPhase: LaunchPhaseId;
  session: SessionAccount | null;
  paymentMethods: OwnerPaymentMethod[];
  bankAccount: OwnerBankAccount;
  onExploreNearby: () => void;
  onOpenStories: () => void;
  onStartBooking: () => void;
  onEnterPlan: (planId: PlanId) => void;
  onOpenRegisterClient: () => void;
  onOpenRegisterBarber: () => void;
  onOpenLogin: () => void;
  onOpenPlans: () => void;
  onConfigurePayments: () => void;
}

const BOOKING_STEPS = [
  {
    num: '01',
    title: 'Ubica tu sede en Medellín',
    description:
      'Explora barberías por sector o usa tu ubicación para encontrar la opción más cercana con disponibilidad hoy.',
  },
  {
    num: '02',
    title: 'Elige barbero, servicio y hora',
    description:
      'Revisa duración, precios en COP y bloques libres entre 09:00 y 19:00 con bloqueo estricto que evita cruces.',
  },
  {
    num: '03',
    title: 'Confirmación mutua en vivo',
    description:
      'Tanto tú como el barbero confirman la asistencia desde la app, con aviso automático minutos antes del turno.',
  },
  {
    num: '04',
    title: 'Pase VIP y pago al terminar',
    description:
      'Llega con tu código único RSR-MDE y paga directamente al finalizar tu corte en el medio que prefieras.',
  },
];

const FAQ_ITEMS = [
  {
    id: 'faq-gratis',
    question: '¿Realmente es gratis registrar mi barbería ahora?',
    answer: `Sí. Durante la Fase 1 Fundadores todos los planes están en $0 COP hasta alcanzar las primeras ${FOUNDERS_TARGET_SHOPS} barberías registradas. Cuando se active el cobro te avisaremos por escrito con 30 días de anticipación y sin cláusulas de permanencia.`,
  },
  {
    id: 'faq-pago',
    question: '¿Cuándo y cómo se paga cada corte?',
    answer:
      'El cliente nunca paga por adelantado dentro de la app. El pago se realiza directamente en la barbería al terminar el servicio, usando los medios que acepte cada barbero (efectivo, Nequi, Daviplata, transferencia o tarjeta).',
  },
  {
    id: 'faq-disponible',
    question: '¿Cómo saben los clientes si ya estoy disponible?',
    answer:
      'Cada barbero tiene un botón directo en su panel para marcarse como disponible o con la barbería abierta en tiempo real. Ese estado aparece de inmediato ante los clientes.',
  },
  {
    id: 'faq-cancelar',
    question: '¿Qué pasa si necesito cancelar o reprogramar una cita?',
    answer:
      'Puedes cancelar tu turno desde Mi Cuenta en cualquier momento y el bloque horario se libera automáticamente para que otro cliente pueda tomarlo.',
  },
  {
    id: 'faq-instalar',
    question: '¿Hay que descargar algo pesado desde la tienda?',
    answer:
      'No. Barbería Roser funciona como aplicación web instalable (PWA): puedes abrirla desde Safari o Chrome y agregarla a la pantalla de inicio en iPhone o Android en segundos.',
  },
];

export const LandingView: React.FC<LandingViewProps> = ({
  barbers,
  barberCount,
  storyCount,
  launchPhase,
  session,
  paymentMethods,
  bankAccount,
  onExploreNearby,
  onOpenStories,
  onStartBooking,
  onEnterPlan,
  onOpenRegisterClient,
  onOpenRegisterBarber,
  onOpenLogin,
  onOpenPlans,
  onConfigurePayments,
}) => {
  const [openFaqId, setOpenFaqId] = useState<string>(FAQ_ITEMS[0].id);

  const activePaymentNames = paymentMethods
    .filter((m) => m.enabled)
    .map((m) => m.name.split(' / ')[0]);

  const uniqueShopsCount = useMemo(() => {
    const keys = new Set(
      barbers.map((b) => (b.shopId || b.shopName || b.id).trim().toLowerCase())
    );
    return keys.size;
  }, [barbers]);

  const availableNowCount = useMemo(
    () => barbers.filter((b) => b.isAvailable).length,
    [barbers]
  );

  const spotlightBarbers = useMemo(() => {
    return [...barbers]
      .sort((a, b) => Number(Boolean(b.isAvailable)) - Number(Boolean(a.isAvailable)))
      .slice(0, 4);
  }, [barbers]);

  const foundersProgressPct = Math.min(
    100,
    Math.round((uniqueShopsCount / FOUNDERS_TARGET_SHOPS) * 100)
  );

  return (
    <div className="animate-fade-up">
      {/* 1. FLAGSHIP EDITORIAL HERO */}
      <section className="relative overflow-hidden border-b border-[#242018] bg-[#0A0A0A]">
        <img
          src={heroBarberToolsBg}
          alt="Herramientas de alta barbería en negro y dorado sobre superficie oscura"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-55 animate-hero-motion"
        />
        <div
          className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#D4AF37]/22 blur-[96px] animate-urban-glow"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 right-0 h-96 w-96 rounded-full bg-[#38BDF8]/14 blur-[110px] animate-urban-glow"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -inset-y-16 -inset-x-1/4 bg-gradient-to-r from-transparent via-[#D4AF37]/18 to-transparent animate-gold-sweep"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(10,10,10,0.68) 0%, rgba(10,10,10,0.58) 45%, rgba(10,10,10,0.97) 100%)',
          }}
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 pb-16 sm:pt-10 sm:pb-24">
          {/* Featured Architectural Interior Frame (No people) */}
          <div className="relative overflow-hidden rounded-3xl border border-[#D4AF37]/40 bg-[#121210] shadow-2xl">
            <img
              src={heroBarberTopPhoto}
              alt="Interior de barbería de lujo en Medellín al atardecer con espejos dorados y vista al valle"
              referrerPolicy="no-referrer"
              className="h-60 sm:h-80 lg:h-[400px] w-full object-cover object-center"
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(to top, rgba(10,10,10,0.94) 0%, rgba(10,10,10,0.44) 48%, rgba(10,10,10,0.12) 100%)',
              }}
            />
            <div className="absolute inset-x-0 bottom-0 p-5 sm:p-9 lg:p-11 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="max-w-3xl">
                <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#D4AF37]">
                  Medellín, Colombia · Alta barbería digital
                </p>
                <h1 className="mt-2 font-display text-[clamp(2rem,4.6vw,3.75rem)] font-normal leading-[1.03] tracking-[-0.02em] text-[#F5F2EB] text-balance drop-shadow-md">
                  Reserva desde cualquier lugar{' '}
                  <span className="atelier-gold-text">en tu lugar favorito.</span>
                </h1>
              </div>
              {!session && (
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="self-start sm:self-end min-h-[42px] px-5 rounded-xl border border-[#D4AF37]/55 bg-[#0A0A0A]/80 backdrop-blur-sm text-xs font-semibold text-[#F3E3B3] hover:bg-[#D4AF37] hover:text-[#0A0A0A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Iniciar sesión
                </button>
              )}
            </div>
          </div>

          {/* Lead Copy & Focused Actions */}
          <div className="mt-8 sm:mt-10 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-2xl">
              <p className="text-base sm:text-lg leading-relaxed text-[#E5DFD2]">
                Encuentra barberías cercanas en Medellín, consulta quién está disponible en vivo y asegura tu turno entre 09:00 y 19:00. Confirmación mutua, Pase VIP en tu celular y pago directo al terminar tu corte.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onExploreNearby}
                  className="inline-flex items-center justify-center gap-2 min-h-[52px] px-7 rounded-xl bg-[#D4AF37] text-[#0A0A0A] text-sm font-bold hover:bg-[#E2C258] active:scale-[0.99] transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-lg"
                >
                  <MapPin className="w-4 h-4 shrink-0" />
                  <span>Ver barberías cercanas</span>
                </button>
                <button
                  type="button"
                  onClick={onStartBooking}
                  className="inline-flex items-center justify-center gap-2 min-h-[52px] px-6 rounded-xl border border-[#D4AF37]/50 bg-[#0A0A0A]/75 backdrop-blur-sm text-[#F5F2EB] text-sm font-semibold hover:border-[#D4AF37] hover:text-[#F3E3B3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Reservar cita</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
                <PWAInstallButton variant="hero" label="Instalar en celular" />
              </div>
            </div>

            <div className="flex flex-wrap items-center lg:justify-end gap-x-3 gap-y-1.5 text-xs text-[#C8C2B6] lg:pb-2">
              <span>
                Dirigida por <strong className="text-[#F5F2EB] font-semibold">{OWNER_NAME}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>Tarifas en COP</span>
              <span aria-hidden="true">·</span>
              <span>iOS y Android</span>
            </div>
          </div>

          {/* 4-column Key Highlights Strip */}
          <div className="mt-14 grid grid-cols-2 lg:grid-cols-4 gap-8 border-t border-[#242018] pt-8">
            <div>
              <p className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-[#D4AF37]">
                4 pasos
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#A8A297]">
                Sede, barbero, confirmación y Pase VIP
              </p>
            </div>
            <div>
              <p className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-[#F5F2EB]">
                09:00–19:00
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#A8A297]">
                Bloqueo estricto que evita cruces
              </p>
            </div>
            <div>
              <p className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-[#D4AF37]">
                {barberCount} activos
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#A8A297]">
                {availableNowCount > 0
                  ? `${availableNowCount} ${availableNowCount === 1 ? 'disponible' : 'disponibles'} ahora mismo`
                  : 'Maestros barberos registrados'}
              </p>
            </div>
            <div>
              <p className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-[#F5F2EB]">
                {launchPhase === 'fase1' ? `${uniqueShopsCount}/${FOUNDERS_TARGET_SHOPS}` : '$0 inicial'}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#A8A297]">
                {launchPhase === 'fase1'
                  ? 'Barberías fundadoras gratis antes de cobrar'
                  : 'Planes mensuales transparentes en COP'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* STORIES & ADVERTISING STRIP (immediately after hero cover, not on the cover) */}
      <section className="border-b border-[#242018] bg-[#0F0E0B]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#D4AF37]">
              Vitrina y publicidad de barberías
            </p>
            <h2 className="mt-1.5 font-display text-2xl sm:text-3xl text-[#F5F2EB]">
              Historias de barberos en vivo
            </h2>
            <p className="mt-1.5 text-sm text-[#A8A297]">
              {storyCount > 0
                ? `Explora ${storyCount} ${storyCount === 1 ? 'historia activa' : 'historias activas'} con cortes recientes, promociones y turnos abiertos publicados por las barberías.`
                : 'Mira fotos reales de cortes, promociones y agenda abierta que suben las barberías para darse a conocer en Medellín.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenStories}
            className="self-start sm:self-center inline-flex items-center justify-center gap-2 min-h-[46px] px-6 rounded-xl border border-[#D4AF37]/60 bg-[#17150F] text-sm font-semibold text-[#F3E3B3] hover:bg-[#D4AF37] hover:text-[#0A0A0A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Ver historias y publicidad</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </section>

      {/* 2. HOW IT WORKS — EDITORIAL CHAPTER GRID + RITUAL PHOTO */}
      <section
        id="como-funciona"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-b border-[#242018]"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <div className="lg:col-span-6">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#D4AF37]">
              Sin esperas ni malentendidos
            </p>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl lg:text-[42px] leading-[1.08] tracking-[-0.02em] text-[#F5F2EB] text-balance">
              Cómo funciona tu reserva en 4 pasos
            </h2>
            <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#A8A297] max-w-xl">
              Pensada para celular y hecha para el ritmo real de las barberías en Medellín. Cada turno queda protegido para ti y tu barbero.
            </p>

            <div className="mt-10 divide-y divide-[#242018] border-t border-b border-[#242018]">
              {BOOKING_STEPS.map((step) => (
                <div key={step.num} className="py-5 flex items-start gap-5">
                  <span className="font-mono tabular-nums text-sm font-semibold text-[#D4AF37] pt-0.5 shrink-0">
                    {step.num}.
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-[#F5F2EB]">{step.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#A8A297]">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={onStartBooking}
              className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-[#D4AF37] hover:text-[#F3E3B3] transition-colors cursor-pointer"
            >
              <span>Agendar mi próximo corte</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="lg:col-span-6">
            <figure>
              <div className="overflow-hidden rounded-3xl border border-[#26231D] bg-[#121210] shadow-2xl">
                <img
                  src={roserRitualDetail}
                  alt="Navaja negra con dorado, toalla caliente negra, aceite de barba ámbar y tijeras sobre mármol oscuro"
                  referrerPolicy="no-referrer"
                  className="aspect-[4/3] w-full object-cover object-center"
                />
              </div>
              <figcaption className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#9C9588]">
                <span>Ritual de precisión y atención puntual</span>
                <span className="font-mono tabular-nums text-[#D4AF37]">Pago al terminar</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* 3. MEDELLÍN COVERAGE — ATMOSPHERIC FULL-WIDTH SHOWCASE */}
      <section className="relative overflow-hidden border-b border-[#242018] bg-[#0A0A0A]">
        <img
          src={roserMedellinSkyline}
          alt="Panorámica nocturna de El Poblado y el Valle de Aburrá en Medellín iluminado en tonos dorados"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-45"
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(10,10,10,0.92) 0%, rgba(10,10,10,0.72) 48%, rgba(10,10,10,0.95) 100%)',
          }}
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#D4AF37]">
              Cobertura metropolitana
            </p>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl lg:text-[42px] leading-[1.08] tracking-[-0.02em] text-[#F5F2EB] text-balance">
              Tu barbería cerca en todo Medellín
            </h2>
            <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#D5CFC2]">
              Consulta en el mapa las sedes activas, su distancia real desde tu punto actual y los horarios libres disponibles para hoy.
            </p>
          </div>

          {/* Interactive sector buttons (hairline style, zero pills) */}
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 border-t border-b border-[#D4AF37]/25 divide-y sm:divide-y-0 sm:divide-x divide-[#D4AF37]/20">
            {MEDELLIN_SECTORS.map((sector) => (
              <button
                key={sector.id}
                type="button"
                onClick={onExploreNearby}
                className="group py-5 sm:px-5 first:sm:pl-0 last:sm:pr-0 text-left hover:bg-[#D4AF37]/8 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-base font-semibold text-[#F5F2EB] group-hover:text-[#D4AF37] transition-colors">
                    {sector.name}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#D4AF37] opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all shrink-0" />
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#C2BCB0]">{sector.subtitle}</p>
              </button>
            ))}
          </div>

          {/* Real Live Barbers Spotlight (only real active accounts, zero mock entries) */}
          {spotlightBarbers.length > 0 && (
            <div className="mt-14">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[#D4AF37]">
                    Directorio en vivo
                  </p>
                  <h3 className="mt-1 font-display text-2xl sm:text-3xl text-[#F5F2EB]">
                    Barberos activos ahora
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={onExploreNearby}
                  className="self-start sm:self-end inline-flex items-center gap-1.5 text-xs font-semibold text-[#F3E3B3] hover:text-[#D4AF37] transition-colors cursor-pointer"
                >
                  <span>Explorar mapa completo</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
                {spotlightBarbers.map((barber) => (
                  <div
                    key={barber.id}
                    className="flex flex-col rounded-2xl border border-[#D4AF37]/25 bg-[#0F0E0B]/88 backdrop-blur-sm p-5 hover:border-[#D4AF37]/60 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-2 font-medium text-[#E5DFD2]">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            barber.isAvailable
                              ? 'bg-emerald-400 animate-pulse'
                              : 'bg-[#5A5346]'
                          }`}
                          aria-hidden="true"
                        />
                        {barber.isAvailable ? 'Disponible ahora' : '09:00–19:00'}
                      </span>
                      <span className="text-[#9C9588] truncate">{barber.sector}</span>
                    </div>
                    <h4 className="mt-3 text-base font-bold text-[#F5F2EB] truncate">
                      {barber.name}
                    </h4>
                    <p className="text-xs text-[#D4AF37] truncate">{barber.shopName}</p>
                    <p className="mt-2 text-xs leading-relaxed text-[#A8A297] flex-1">
                      {barber.specialty}
                    </p>
                    <button
                      type="button"
                      onClick={onStartBooking}
                      className="mt-4 pt-3 border-t border-[#26231D] inline-flex items-center justify-between text-xs font-semibold text-[#F3E3B3] hover:text-[#D4AF37] transition-colors cursor-pointer"
                    >
                      <span>Reservar turno</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 4. DUAL ACCOUNTS SPLIT + VIP EXPERIENCE PHOTO */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-b border-[#242018]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Editorial photo anchor */}
          <div className="lg:col-span-5 flex flex-col">
            <div className="overflow-hidden rounded-3xl border border-[#26231D] bg-[#121210] shadow-2xl h-full min-h-[260px]">
              <img
                src={roserVipExperience}
                alt="Silla de barbería minimalista en cuero negro junto a un espejo arqueado dorado y lámparas cálidas"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-center"
              />
            </div>
          </div>

          {/* Client vs Barber split */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-6">
            <div>
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#D4AF37]">
                Una plataforma, dos experiencias
              </p>
              <h2 className="mt-3 font-display text-3xl sm:text-4xl leading-[1.08] tracking-[-0.02em] text-[#F5F2EB] text-balance">
                Crea tu cuenta según cómo uses Barbería Roser
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-stretch">
              {/* Client card */}
              <div className="flex flex-col rounded-2xl border border-[#26231D] bg-[#121210] p-6 hover:border-[#D4AF37]/40 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D4AF37]/30 bg-[#1A1711] text-[#D4AF37] shrink-0">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[11px] text-[#A8A297]">Gratis para clientes</p>
                    <h3 className="text-lg font-bold text-[#F5F2EB]">Usuario</h3>
                  </div>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-[#C2BCB0] flex-1">
                  Ubica barberías cercanas, guarda tus Pases VIP y recibe recordatorios antes de cada corte.
                </p>
                <ul className="mt-4 space-y-2 text-xs text-[#A8A297]">
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                    <span>Historial y Pases VIP en tu celular</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                    <span>Cancelación instantánea y sin costo</span>
                  </li>
                </ul>
                <button
                  type="button"
                  onClick={onOpenRegisterClient}
                  className="mt-6 min-h-[46px] w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/45 bg-[#0A0A0A] text-xs font-semibold text-[#F3E3B3] hover:bg-[#D4AF37] hover:text-[#0A0A0A] transition-colors cursor-pointer"
                >
                  <span>Registrarme como usuario</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Barber card */}
              <div className="flex flex-col rounded-2xl border border-[#D4AF37]/50 bg-[#17150F] p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D4AF37] text-[#0A0A0A] shrink-0">
                    <Scissors className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[11px] text-[#D4AF37]">
                      {launchPhase === 'fase1' ? '$0 COP Fase Fundadores' : 'Estaciones y sedes'}
                    </p>
                    <h3 className="text-lg font-bold text-[#F5F2EB]">Barbero / Sede</h3>
                  </div>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-[#E0D9CA] flex-1">
                  Publica tu barbería, sube tus fotos y servicios, activa tu disponibilidad en vivo y ordena tu agenda diaria.
                </p>
                <ul className="mt-4 space-y-2 text-xs text-[#C8C2B6]">
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                    <span>Botón en vivo de barbería abierta</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                    <span>Agenda propia protegida anti-choques</span>
                  </li>
                </ul>
                <button
                  type="button"
                  onClick={onOpenRegisterBarber}
                  className="mt-6 min-h-[46px] w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#D4AF37] text-xs font-semibold text-[#0A0A0A] hover:bg-[#E2C258] transition-colors cursor-pointer"
                >
                  <span>Registrarme como barbero</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. REFERENCE SERVICES LEDGER */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-b border-[#242018]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#D4AF37]">
              Carta de referencia
            </p>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl leading-[1.08] tracking-[-0.02em] text-[#F5F2EB] text-balance">
              Servicios clásicos y modernos en COP
            </h2>
            <p className="mt-3 text-sm text-[#A8A297]">
              Valores de referencia en Medellín. Cada barbería puede ajustar sus tarifas, duración y catálogo de fotos desde su perfil.
            </p>
          </div>
          <button
            type="button"
            onClick={onStartBooking}
            className="self-start sm:self-end inline-flex items-center gap-1.5 text-xs font-semibold text-[#D4AF37] hover:text-[#F3E3B3] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Ver horarios disponibles</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-x-12 divide-y divide-[#242018] border-t border-b border-[#242018]">
          {SERVICES.map((svc) => (
            <div key={svc.id} className="py-5 flex items-start justify-between gap-6">
              <div>
                <h3 className="text-base font-semibold text-[#F5F2EB]">{svc.name}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#A8A297]">{svc.description}</p>
                <p className="mt-2 inline-flex items-center gap-1.5 font-mono tabular-nums text-[11px] text-[#8F897D]">
                  <Clock className="w-3 h-3 text-[#D4AF37]" />
                  <span>{svc.durationMin} min</span>
                  <span aria-hidden="true">·</span>
                  <span>{svc.category}</span>
                </p>
              </div>
              <span className="font-mono tabular-nums text-sm font-semibold text-[#D4AF37] whitespace-nowrap shrink-0">
                {formatCOP(svc.priceCop)}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* 6. PLANS SECTION (COP + FASE 1 FREE UNTIL 50 BARBERSHOPS) */}
      <section
        id="planes-inicio"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-b border-[#242018]"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#D4AF37]">
              Planes mensuales · Pesos colombianos (COP)
            </p>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl lg:text-5xl leading-[1.06] tracking-[-0.02em] text-[#F5F2EB] text-balance">
              {launchPhase === 'fase1'
                ? 'Entra hoy gratis como fundador'
                : 'Elige tu plan y entra ahora'}
            </h2>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#A8A297]">
              {launchPhase === 'fase1'
                ? `Hoy todos los planes están en $0 COP hasta completar las primeras ${FOUNDERS_TARGET_SHOPS} barberías registradas. Después aplican estas tarifas mensuales con aviso previo de 30 días.`
                : 'Precios cerrados con comisiones de pasarela en Colombia incluidas y cancelación libre antes de cada corte.'}
            </p>
          </div>

          <div className="flex flex-col sm:items-end gap-3 shrink-0">
            {launchPhase === 'fase1' && (
              <div className="w-full sm:w-64">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-[#C8C2B6]">Cupos Fundadores</span>
                  <span className="font-mono tabular-nums font-semibold text-[#D4AF37]">
                    {uniqueShopsCount} / {FOUNDERS_TARGET_SHOPS}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#242018]">
                  <div
                    className="h-full rounded-full bg-[#D4AF37] transition-all duration-500"
                    style={{ width: `${Math.max(4, foundersProgressPct)}%` }}
                  />
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={onOpenPlans}
              className="text-xs font-semibold text-[#D4AF37] hover:text-[#F3E3B3] hover:underline whitespace-nowrap cursor-pointer"
            >
              Ver simulador de comisiones →
            </button>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
          {PLAN_TIERS.map((plan) => (
            <div
              key={plan.id}
              className={`flex flex-col rounded-2xl border p-6 transition-colors ${
                plan.popular
                  ? 'border-[#D4AF37] bg-[#17150F]'
                  : 'border-[#26231D] bg-[#121210] hover:border-[#D4AF37]/45'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-medium text-[#D4AF37]">{plan.capacityLabel}</p>
                {plan.badge && (
                  <span className="text-[11px] font-semibold text-[#F3E3B3]">{plan.badge}</span>
                )}
              </div>
              <h3 className="mt-2 font-display text-2xl font-semibold text-[#F5F2EB]">
                {plan.name}
              </h3>
              {plan.idealFor && (
                <p className="mt-1 text-[11px] text-[#C8C2B6]">{plan.idealFor}</p>
              )}
              <p className="mt-3 font-mono tabular-nums text-lg font-semibold text-[#D4AF37]">
                {launchPhase === 'fase1' ? 'Hoy: $0 COP' : plan.priceDisplay}
              </p>
              {launchPhase === 'fase1' && (
                <p className="mt-0.5 text-[11px] text-[#C8C2B6]">
                  Después: {plan.priceDisplay}
                </p>
              )}
              <p className="mt-3 text-xs leading-relaxed text-[#A8A297]">
                {plan.summary}
              </p>

              <ul className="mt-4 space-y-2 text-xs text-[#C8C2B6] flex-1">
                {plan.features.slice(0, 4).map((feat) => (
                  <li key={feat} className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-[#D4AF37] mt-0.5 shrink-0" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              {activePaymentNames.length > 0 && launchPhase !== 'fase1' && (
                <p className="mt-4 pt-3 border-t border-[#26231D] text-[11px] text-[#C8C2B6]">
                  Pagos: <span className="text-[#D4AF37]">{activePaymentNames.join(' · ')}</span>
                </p>
              )}

              <button
                type="button"
                onClick={() => onEnterPlan(plan.id)}
                className={`mt-6 min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  plan.popular
                    ? 'bg-[#D4AF37] text-[#0A0A0A] hover:bg-[#E2C258]'
                    : 'border border-[#D4AF37]/40 text-[#F3E3B3] hover:bg-[#D4AF37] hover:text-[#0A0A0A]'
                }`}
              >
                <span>{launchPhase === 'fase1' ? 'Entrar gratis al plan' : 'Entrar al plan'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>

        <PaymentMethodsBand
          methods={paymentMethods}
          bankAccount={bankAccount}
          onConfigure={onConfigurePayments}
          title="Medios de pago y cuenta oficial (COP)"
        />
      </section>

      {/* 7. FAQ + FOUNDER PRESENTATION + CLOSING CTA */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Interactive FAQ */}
          <div className="lg:col-span-7">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#D4AF37]">
              Preguntas frecuentes
            </p>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl leading-[1.08] tracking-[-0.02em] text-[#F5F2EB]">
              Todo claro antes de entrar
            </h2>

            <div className="mt-8 divide-y divide-[#242018] border-t border-b border-[#242018]">
              {FAQ_ITEMS.map((item) => {
                const isOpen = openFaqId === item.id;
                return (
                  <div key={item.id}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqId(isOpen ? '' : item.id)}
                      className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer group"
                    >
                      <span className="text-sm sm:text-base font-semibold text-[#F5F2EB] group-hover:text-[#D4AF37] transition-colors">
                        {item.question}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#D4AF37] shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="pb-5 text-sm leading-relaxed text-[#A8A297] max-w-2xl">
                        {item.answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Official Founder Statement */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-[#D4AF37]/35 bg-[#121210] p-7 sm:p-8">
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#D4AF37]">
                Presentación oficial
              </p>
              <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#F5F2EB]">
                «{EXECUTIVE_PITCH}»
              </p>
              <div className="mt-6 pt-5 border-t border-[#26231D] flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-[#F5F2EB]">{OWNER_NAME}</p>
                  <p className="text-xs text-[#9C9588]">Creadora y Propietaria · Medellín</p>
                  <a
                    href={`mailto:${OWNER_EMAIL}`}
                    className="mt-1 inline-block text-xs text-[#D4AF37] hover:underline"
                  >
                    {OWNER_EMAIL}
                  </a>
                </div>
                <ShieldCheck className="w-5 h-5 text-[#D4AF37] shrink-0" />
              </div>
            </div>
          </div>
        </div>

        {/* Closing Conversion Band */}
        <div className="mt-16 rounded-3xl border border-[#D4AF37]/40 bg-gradient-to-br from-[#17150F] via-[#121210] to-[#0D0C0A] p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#D4AF37]">
              Barbería Roser · Medellín
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl leading-[1.08] text-[#F5F2EB] text-balance">
              ¿Listo para tu próximo corte o sumar tu barbería?
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#C8C2B6]">
              Agenda en segundos o activa tu perfil de barbero hoy mismo sin costo durante la fase de fundadores.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onExploreNearby}
              className="inline-flex items-center justify-center gap-2 min-h-[50px] px-6 rounded-xl bg-[#D4AF37] text-[#0A0A0A] text-sm font-bold hover:bg-[#E2C258] transition-colors whitespace-nowrap cursor-pointer"
            >
              <MapPin className="w-4 h-4 shrink-0" />
              <span>Buscar barberías</span>
            </button>
            <button
              type="button"
              onClick={onOpenRegisterBarber}
              className="inline-flex items-center justify-center gap-2 min-h-[50px] px-6 rounded-xl border border-[#D4AF37]/50 text-[#F3E3B3] text-sm font-semibold hover:bg-[#D4AF37] hover:text-[#0A0A0A] transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Registrar mi barbería</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
