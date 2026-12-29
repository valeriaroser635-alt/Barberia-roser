import {
  Appointment,
  BarberAccount,
  ClientPaymentMethod,
  LaunchPhase,
  MedellínSector,
  OwnerBankAccount,
  OwnerPaymentMethod,
  PaymentGateway,
  PlanComparisonRow,
  PlanTier,
  ServiceItem,
} from '../types';

export const WORK_START_MIN = 9 * 60; // 09:00
export const WORK_END_MIN = 19 * 60; // 19:00
export const SLOT_STEP_MIN = 30;

export const CLIENT_PAYMENT_OPTIONS: {
  id: ClientPaymentMethod;
  label: string;
  shortLabel: string;
}[] = [
  { id: 'efectivo', label: 'Efectivo en la barbería', shortLabel: 'Efectivo' },
  { id: 'nequi', label: 'Nequi', shortLabel: 'Nequi' },
  { id: 'daviplata', label: 'Daviplata', shortLabel: 'Daviplata' },
  { id: 'transferencia', label: 'Transferencia / Bre-B', shortLabel: 'Transferencia' },
  { id: 'tarjeta', label: 'Tarjeta / Datáfono', shortLabel: 'Tarjeta' },
];

export const DEFAULT_ACCEPTED_PAYMENTS: ClientPaymentMethod[] = ['efectivo', 'nequi'];

export function getClientPaymentLabel(method?: ClientPaymentMethod): string {
  const found = CLIENT_PAYMENT_OPTIONS.find((o) => o.id === method);
  return found ? found.label : 'Efectivo en la barbería';
}

export const OWNER_NAME = 'Jazmín Valeria Ortiz Roser';
export const OWNER_EMAIL = 'valeriaroser635@gmail.com';
export const OWNER_NEQUI = '3043483129';
export const OWNER_WHATSAPP = '573043483129';
export const FOUNDERS_TARGET_SHOPS = 50;

export const MEDELLIN_SECTORS: MedellínSector[] = [
  {
    id: 'poblado',
    name: 'El Poblado',
    subtitle: 'Provenza · Parque Lleras · Milla de Oro',
    lat: 6.2088,
    lng: -75.5681,
  },
  {
    id: 'laureles',
    name: 'Laureles',
    subtitle: 'Primer Parque · La 70 · Nutibara',
    lat: 6.2442,
    lng: -75.5955,
  },
  {
    id: 'envigado',
    name: 'Envigado',
    subtitle: 'Parque Principal · Buena Mesa',
    lat: 6.1715,
    lng: -75.5877,
  },
  {
    id: 'sabaneta',
    name: 'Sabaneta',
    subtitle: 'Parque de Sabaneta · Av. Las Vegas',
    lat: 6.1515,
    lng: -75.6166,
  },
  {
    id: 'centro',
    name: 'Centro',
    subtitle: 'La Candelaria · Junín · Alpujarra',
    lat: 6.2518,
    lng: -75.5636,
  },
];

export const SERVICES: ServiceItem[] = [
  {
    id: 'corte-sastreria',
    name: 'Corte Sastrería',
    description: 'Diagnóstico morfológico, tijera y máquina de precisión, lavado y styling.',
    durationMin: 45,
    priceCop: 45000,
    category: 'Cabello',
  },
  {
    id: 'ritual-barba',
    name: 'Ritual de Barba',
    description: 'Toalla caliente aromática, afeitado a navaja, bálsamo e hidratación.',
    durationMin: 30,
    priceCop: 30000,
    category: 'Barba',
  },
  {
    id: 'corte-barba-atelier',
    name: 'Corte & Barba Roser',
    description: 'Experiencia integral de alta barbería con perfilado a navaja y masaje capilar.',
    durationMin: 75,
    priceCop: 68000,
    category: 'Integral',
  },
  {
    id: 'degradado-pro',
    name: 'Degradado de Precisión',
    description: 'Skin fade, mid fade o taper con transiciones limpias y acabado en navaja.',
    durationMin: 45,
    priceCop: 48000,
    category: 'Cabello',
  },
  {
    id: 'perfilado-cejas',
    name: 'Perfilado & Cejas',
    description: 'Diseño geométrico discreto, contornos y limpieza facial rápida.',
    durationMin: 20,
    priceCop: 22000,
    category: 'Detalle',
  },
  {
    id: 'tratamiento-vapor',
    name: 'Tratamiento Capilar & Vapor',
    description: 'Vaporización con ozono, exfoliación y tónico revitalizante para cuero cabelludo.',
    durationMin: 40,
    priceCop: 50000,
    category: 'Cuidado',
  },
];

export const PLAN_TIERS: PlanTier[] = [
  {
    id: 'inicio',
    name: 'Inicio / Fundadores',
    capacityLabel: '1 a 2 barberos por barbería',
    idealFor: 'Barberos independientes o locales de 1 a 2 sillas',
    minBarbers: 1,
    maxBarbers: 2,
    netTargetCop: 49000,
    initialPriceCop: 0,
    publicPriceCop: 52000,
    priceDisplay: '$0 inicial / $52.000 COP/mes',
    netDisplay: '$0 inicial / $49.000',
    summary: 'Para dejar de perder citas por WhatsApp, mostrar tus cortes y llenar la silla sin complicaciones.',
    features: [
      'Agenda anti-choques 09:00 a 19:00 con bloqueo automático',
      'Reserva móvil en 4 pasos, Pase VIP y confirmación mutua',
      'Catálogo propio de servicios, precios en COP y fotos de cortes',
      'Botón Disponible ahora para captar clientes del sector',
      'Publicidad en Historias (hasta 2 activas por semana)',
      'Beneficio Fundadores: 20%–30% dcto los primeros meses',
    ],
  },
  {
    id: 'estudio',
    name: 'Estudio',
    badge: 'Más popular',
    capacityLabel: '3 a 5 barberos por barbería',
    idealFor: 'Barberías boutique y equipos en crecimiento',
    minBarbers: 3,
    maxBarbers: 5,
    netTargetCop: 99000,
    initialPriceCop: 105000,
    publicPriceCop: 105000,
    priceDisplay: '$105.000 COP/mes',
    netDisplay: '$99.000',
    summary: 'Para destacar en tu zona, publicar más promociones y organizar cada estación del equipo.',
    features: [
      'Todo lo incluido en Inicio / Fundadores',
      'Hasta 5 barberos con estaciones y agendas independientes',
      'Más publicidad: hasta 6 Historias activas con etiquetas promo',
      'Visibilidad destacada en el mapa de Barberías cercanas',
      'Medios de pago visibles (Efectivo, Nequi, Daviplata, tarjeta)',
      'Soporte prioritario directo por WhatsApp en Colombia',
    ],
    popular: true,
  },
  {
    id: 'sede_pro',
    name: 'Sede Pro',
    capacityLabel: '6 a 12 barberos por barbería',
    idealFor: 'Barberías grandes de alto movimiento diario',
    minBarbers: 6,
    maxBarbers: 12,
    netTargetCop: 179000,
    initialPriceCop: 189000,
    publicPriceCop: 189000,
    priceDisplay: '$189.000 COP/mes',
    netDisplay: '$179.000',
    summary: 'Control total del equipo, vitrina publicitaria amplia y prioridad para llenar todas las sillas.',
    features: [
      'Todo lo incluido en Estudio',
      'Hasta 12 barberos con agenda sincronizada por estación',
      'Publicidad amplia: Historias prioritarias sin límite semanal',
      'Seguimiento de citas confirmadas, atendidas y canceladas',
      'Acompañamiento personalizado al montar el equipo',
    ],
    upcomingPerks: [
      'Código QR único descargable para la vitrina y espejos',
      'Resumen de ganancias en COP por día, semana y mes',
    ],
  },
  {
    id: 'multi_sede',
    name: 'Multi-Sede',
    capacityLabel: 'Más de 12 barberos (varias sedes)',
    idealFor: 'Marcas, academias y franquicias con varias sucursales',
    minBarbers: 13,
    maxBarbers: null,
    netTargetCop: null,
    initialPriceCop: 0,
    publicPriceCop: null,
    priceDisplay: 'Cotización personalizada',
    netDisplay: 'A medida',
    summary: 'Para cadenas y franquicias en Medellín y el Área Metropolitana con operación a escala.',
    features: [
      'Todo lo incluido en Sede Pro',
      'Gestión independiente por cada sede y más de 12 barberos',
      'Campañas y presencia publicitaria prioritaria por sucursal',
      'Condiciones comerciales y soporte dedicado de dirección',
    ],
    upcomingPerks: [
      'Código QR único independiente para cada sucursal',
      'Consolidado mensual de ingresos por sede',
    ],
  },
];

export const PLAN_COMPARISON_ROWS: PlanComparisonRow[] = [
  {
    label: 'Barberos incluidos',
    inicio: '1 a 2',
    estudio: '3 a 5',
    sede_pro: '6 a 12',
    multi_sede: '13+ (varias sedes)',
  },
  {
    label: 'Agenda anti-choques y Pase VIP',
    note: 'Bloqueo automático y confirmación mutua',
    inicio: 'Incluido',
    estudio: 'Incluido',
    sede_pro: 'Incluido',
    multi_sede: 'Incluido',
  },
  {
    label: 'Catálogo de servicios y fotos',
    note: 'Precios en COP y galería de cortes',
    inicio: 'Incluido',
    estudio: 'Incluido',
    sede_pro: 'Incluido',
    multi_sede: 'Incluido',
  },
  {
    label: 'Botón Disponible ahora',
    note: 'Señal en vivo para clientes del sector',
    inicio: 'Incluido',
    estudio: 'Incluido',
    sede_pro: 'Incluido',
    multi_sede: 'Incluido',
  },
  {
    label: 'Publicidad en Historias',
    note: 'Cupos sugeridos al activar cobro',
    inicio: 'Hasta 2 / sem',
    estudio: 'Hasta 6 / sem',
    sede_pro: 'Ilimitadas prioritarias',
    multi_sede: 'Por cada sede',
  },
  {
    label: 'Visibilidad en mapa cercano',
    inicio: 'Estándar',
    estudio: 'Destacada',
    sede_pro: 'Prioritaria',
    multi_sede: 'Prioritaria multi-sede',
  },
  {
    label: 'Soporte directo por WhatsApp',
    inicio: 'Estándar',
    estudio: 'Prioritario',
    sede_pro: 'Personalizado',
    multi_sede: 'Dedicado',
  },
  {
    label: 'Código QR propio y resumen COP',
    note: 'Se activa al completar 50 barberías (Fase 2)',
    inicio: 'Opcional en Fase 2',
    estudio: 'Opcional en Fase 2',
    sede_pro: 'Incluido en Fase 2',
    multi_sede: 'Incluido por sede',
  },
];

export const LAUNCH_PHASES: LaunchPhase[] = [
  {
    id: 'fase1',
    label: 'Fase 1: Lanzamiento',
    commercialState: '$0 COP (Gratis)',
    activationCondition: `Primeras ${FOUNDERS_TARGET_SHOPS} barberías registradas (sin cobro)`,
    objective: 'Probar agenda sin choques, fidelizar clientes y sumar las primeras 50 barberías antes de cobrar.',
  },
  {
    id: 'fase2',
    label: 'Fase 2: Aviso previo',
    commercialState: 'Transición (30 días antes)',
    activationCondition: `Al llegar a las ${FOUNDERS_TARGET_SHOPS} barberías registradas`,
    objective: 'Notificar por escrito con 30 días de anticipación el valor claro y condiciones.',
  },
  {
    id: 'fase3',
    label: 'Fase 3: Mensualidad',
    commercialState: 'Suscripción activa',
    activationCondition: 'Según la cantidad de barberos activos',
    objective: 'Monetizar la plataforma con planes mensuales transparentes por capacidad.',
  },
];

export const PAYMENT_GATEWAYS: PaymentGateway[] = [
  {
    id: 'mercado_pago',
    name: 'Mercado Pago',
    percentFee: 3.29,
    fixedFeeCop: 800,
    ivaOnFee: 0.19,
    notes: 'Ideal para iniciar con enlaces de suscripción sin servidor propio.',
  },
  {
    id: 'wompi',
    name: 'Wompi (Bancolombia)',
    percentFee: 2.65,
    fixedFeeCop: 700,
    ivaOnFee: 0.19,
    notes: 'Recaudo rápido vinculado directamente a banca colombiana y Nequi.',
  },
  {
    id: 'davipay',
    name: 'Davipay / ePayco',
    percentFee: 2.99,
    fixedFeeCop: 750,
    ivaOnFee: 0.19,
    notes: 'Cobertura amplia de medios de pago locales y PSE en Colombia.',
  },
];

export const EXECUTIVE_PITCH =
  `Barbería Roser es una aplicación web diseñada para celular donde el cliente elige barbero, servicio y hora libre en segundos, con bloqueo automático para que nunca se crucen dos citas. Incluye vitrina de Historias para promocionar tus cortes, botón de disponible ahora y mapa en Medellín. No requiere descargar nada pesado: se instala directo desde Safari o Chrome. Ahora mismo está en fase de lanzamiento gratuito ($0 COP) para fundadores hasta completar las primeras ${FOUNDERS_TARGET_SHOPS} barberías registradas; después funcionará con planes mensuales desde $52.000 hasta $189.000 COP con aviso previo de 30 días, sin cláusulas de permanencia y con cancelación libre.`;

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getNextDays(count = 7): { iso: string; dayShort: string; dayNum: string; label: string }[] {
  const days = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const out: { iso: string; dayShort: string; dayNum: string; label: string }[] = [];
  const base = new Date();
  for (let i = 0; i < count; i++) {
    const dt = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    const dayShort = i === 0 ? 'Hoy' : days[dt.getDay()];
    out.push({
      iso,
      dayShort,
      dayNum: String(dt.getDate()),
      label: `${dayShort} ${dt.getDate()} ${months[dt.getMonth()]}`,
    });
  }
  return out;
}

export function addDaysToISO(daysToAdd: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + daysToAdd);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function formatMinutes(totalMin: number): string {
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatCOP(amount: number): string {
  return '$' + Math.round(amount).toLocaleString('es-CO') + ' COP';
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (v: number) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatDistance(km?: number): string {
  if (km == null || Number.isNaN(km)) return 'Medellín';
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

export function generateVIPCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `RSR-MDE-${suffix}`;
}

export interface SlotCheckResult {
  startMin: number;
  endMin: number;
  available: boolean;
  reason?: 'closing' | 'conflict';
  conflictWith?: string;
}

/**
 * Strict anti-clash verification:
 * Interval [start, end) overlaps [a.startMin, a.endMin) iff start < a.endMin && end > a.startMin
 */
export function computeSlotsForBarber(
  barberId: string,
  date: string,
  durationMin: number,
  appointments: Appointment[]
): SlotCheckResult[] {
  const activeForBarber = appointments.filter(
    (a) => a.barberId === barberId && a.date === date && a.status !== 'cancelled'
  );
  const slots: SlotCheckResult[] = [];
  for (let start = WORK_START_MIN; start < WORK_END_MIN; start += SLOT_STEP_MIN) {
    const end = start + durationMin;
    if (end > WORK_END_MIN) {
      slots.push({ startMin: start, endMin: end, available: false, reason: 'closing' });
      continue;
    }
    const overlap = activeForBarber.find((a) => start < a.endMin && end > a.startMin);
    if (overlap) {
      slots.push({
        startMin: start,
        endMin: end,
        available: false,
        reason: 'conflict',
        conflictWith: `${formatMinutes(overlap.startMin)}–${formatMinutes(overlap.endMin)}`,
      });
    } else {
      slots.push({ startMin: start, endMin: end, available: true });
    }
  }
  return slots;
}

export function countOpenSlotsToday(
  barberIds: string[],
  date: string,
  appointments: Appointment[],
  defaultDuration = 30
): number {
  let total = 0;
  for (const id of barberIds) {
    total += computeSlotsForBarber(id, date, defaultDuration, appointments).filter((s) => s.available).length;
  }
  return total;
}

export function createInitialBarbers(): BarberAccount[] {
  const nextMonth = addDaysToISO(30);
  const today = getTodayISO();
  return [
    {
      id: 'barber-mateo',
      role: 'barber',
      name: 'Mateo Restrepo',
      email: 'mateo@ateliermedellin.co',
      phone: '300 412 8890',
      pin: '1111',
      specialty: 'Sastrería clásica y tijera',
      experienceYears: 9,
      stationLabel: 'Estación 01',
      shopName: 'Red Roser · El Poblado',
      shopId: 'atelier-poblado',
      sector: 'El Poblado',
      planId: 'estudio',
      planStatus: 'active',
      founderBenefit: true,
      chairCount: 3,
      createdAt: today,
      nextBillingDate: nextMonth,
      isDemo: true,
    },
    {
      id: 'barber-sebastian',
      role: 'barber',
      name: 'Sebastián Cardona',
      email: 'sebastian@ateliermedellin.co',
      phone: '301 554 2019',
      pin: '2222',
      specialty: 'Degradado de precisión y navaja',
      experienceYears: 7,
      stationLabel: 'Estación 02',
      shopName: 'Red Roser · Laureles',
      shopId: 'atelier-laureles',
      sector: 'Laureles',
      planId: 'inicio',
      planStatus: 'active',
      founderBenefit: true,
      chairCount: 2,
      createdAt: today,
      nextBillingDate: nextMonth,
      isDemo: true,
    },
    {
      id: 'barber-andres',
      role: 'barber',
      name: 'Andrés Montoya',
      email: 'andres@ateliermedellin.co',
      phone: '310 882 3411',
      pin: '3333',
      specialty: 'Ritual de barba y vapor',
      experienceYears: 11,
      stationLabel: 'Estación 03',
      shopName: 'Red Roser · Envigado',
      shopId: 'atelier-envigado',
      sector: 'Envigado',
      planId: 'sede_pro',
      planStatus: 'active',
      founderBenefit: false,
      chairCount: 6,
      createdAt: today,
      nextBillingDate: nextMonth,
      isDemo: true,
    },
  ];
}

export function createInitialAppointments(): Appointment[] {
  const today = getTodayISO();
  return [
    {
      id: 'apt-seed-1',
      code: 'ATL-MDE-1042',
      shopId: 'atelier-poblado',
      shopName: 'Red Roser · El Poblado',
      shopAddress: 'Sector El Poblado, Medellín',
      barberId: 'barber-mateo',
      barberName: 'Mateo Restrepo',
      stationLabel: 'Estación 01',
      serviceId: 'corte-sastreria',
      serviceName: 'Corte Sastrería',
      durationMin: 45,
      priceCop: 45000,
      date: today,
      startMin: 10 * 60,
      endMin: 10 * 60 + 45,
      clientName: 'Santiago Vélez',
      clientPhone: '312 409 1122',
      status: 'confirmed',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'apt-seed-2',
      code: 'ATL-MDE-2085',
      shopId: 'atelier-laureles',
      shopName: 'Red Roser · Laureles',
      shopAddress: 'Sector Laureles, Medellín',
      barberId: 'barber-sebastian',
      barberName: 'Sebastián Cardona',
      stationLabel: 'Estación 02',
      serviceId: 'corte-barba-atelier',
      serviceName: 'Corte & Barba Roser',
      durationMin: 75,
      priceCop: 68000,
      date: today,
      startMin: 11 * 60 + 30,
      endMin: 12 * 60 + 45,
      clientName: 'Daniel Gómez',
      clientPhone: '314 780 6512',
      status: 'confirmed',
      createdAt: new Date().toISOString(),
    },
  ];
}

export function calculateGatewayBreakdown(priceCop: number, gateway: PaymentGateway) {
  const baseCommission = (priceCop * gateway.percentFee) / 100 + gateway.fixedFeeCop;
  const ivaCommission = baseCommission * gateway.ivaOnFee;
  const totalFee = Math.round(baseCommission + ivaCommission);
  const netCop = Math.max(0, Math.round(priceCop - totalFee));
  return { baseCommission: Math.round(baseCommission), ivaCommission: Math.round(ivaCommission), totalFee, netCop };
}

export function createInitialPaymentMethods(): OwnerPaymentMethod[] {
  return [
    {
      id: 'nequi',
      name: 'Nequi',
      category: 'billetera',
      holderName: OWNER_NAME,
      detail: '3043483129',
      link: '',
      enabled: true,
    },
    {
      id: 'daviplata',
      name: 'Daviplata',
      category: 'billetera',
      holderName: OWNER_NAME,
      detail: '',
      link: '',
      enabled: true,
    },
    {
      id: 'bancolombia',
      name: 'Bancolombia / Transfiya',
      category: 'banco',
      holderName: OWNER_NAME,
      detail: '',
      link: '',
      enabled: true,
    },
    {
      id: 'mercado-pago',
      name: 'Mercado Pago',
      category: 'pasarela',
      holderName: OWNER_NAME,
      detail: '',
      link: '',
      enabled: true,
    },
    {
      id: 'wompi',
      name: 'Wompi',
      category: 'pasarela',
      holderName: OWNER_NAME,
      detail: '',
      link: '',
      enabled: false,
    },
    {
      id: 'davipay',
      name: 'Davipay / ePayco',
      category: 'pasarela',
      holderName: OWNER_NAME,
      detail: '',
      link: '',
      enabled: false,
    },
  ];
}

export function createInitialBankAccount(): OwnerBankAccount {
  return {
    bankName: 'Nequi',
    accountType: 'Nequi',
    accountNumber: '3043483129',
    holderName: OWNER_NAME,
    documentId: '',
  };
}
