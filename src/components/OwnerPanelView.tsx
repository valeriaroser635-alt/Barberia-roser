import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Bell,
  Check,
  Copy,
  Download,
  Film,
  LayoutDashboard,
  LogOut,
  Mail,
  Scissors,
  Search,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import {
  EXECUTIVE_PITCH,
  formatCOP,
  formatMinutes,
  FOUNDERS_TARGET_SHOPS,
  LAUNCH_PHASES,
  OWNER_NAME,
  PLAN_TIERS,
} from '../data/atelierData';
import {
  Appointment,
  BarberAccount,
  ClientAccount,
  LaunchPhaseId,
  OwnerBankAccount,
  OwnerNotification,
  OwnerPaymentMethod,
  PlanId,
  UserPresence,
} from '../types';
import { BarberProfileModal } from './BarberProfileModal';
import { PromoKitPanel } from './PromoKitPanel';

type OwnerTab = 'resumen' | 'conectados' | 'correos' | 'barberos' | 'promo' | 'config';

const ONLINE_WINDOW_MS = 2.5 * 60 * 1000;

const VIEW_LABELS: Record<string, string> = {
  inicio: 'Inicio',
  historias: 'Historias y publicidad',
  cercanas: 'Barberías cercanas',
  reservar: 'Reservar cita',
  planes: 'Planes',
  cuenta: 'Mi cuenta / Panel',
};

interface OwnerPanelViewProps {
  barbers: BarberAccount[];
  clients: ClientAccount[];
  presenceList: UserPresence[];
  appointments: Appointment[];
  launchPhase: LaunchPhaseId;
  paymentMethods: OwnerPaymentMethod[];
  bankAccount: OwnerBankAccount;
  notifications: OwnerNotification[];
  cloudSyncError?: string | null;
  lastSyncAt?: string | null;
  onSetLaunchPhase: (phase: LaunchPhaseId) => void;
  onUpdateBarberPlan: (barberId: string, planId: PlanId, status?: BarberAccount['planStatus']) => void;
  onUpdatePaymentMethod: (
    id: string,
    patch: Partial<Pick<OwnerPaymentMethod, 'enabled' | 'holderName' | 'detail' | 'link'>>
  ) => void;
  onUpdateBankAccount: (patch: Partial<OwnerBankAccount>) => void;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  onLogout: () => void;
}

export const OwnerPanelView: React.FC<OwnerPanelViewProps> = ({
  barbers,
  clients,
  presenceList,
  appointments,
  launchPhase,
  paymentMethods,
  bankAccount,
  notifications,
  cloudSyncError,
  lastSyncAt,
  onSetLaunchPhase,
  onUpdateBarberPlan,
  onUpdatePaymentMethod,
  onUpdateBankAccount,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onLogout,
}) => {
  const [activeTab, setActiveTab] = useState<OwnerTab>('resumen');
  const [copied, setCopied] = useState(false);
  const [copiedEmails, setCopiedEmails] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [barberFilter, setBarberFilter] = useState<'all' | 'pending_payment'>('all');
  const [presenceFilter, setPresenceFilter] = useState<'all' | 'online' | 'barber' | 'client'>('all');
  const [emailRoleFilter, setEmailRoleFilter] = useState<'all' | 'barber' | 'client'>('all');
  const [emailSearch, setEmailSearch] = useState('');
  const [profileBarber, setProfileBarber] = useState<BarberAccount | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const isUserOnline = (p?: UserPresence) =>
    Boolean(p && p.online && nowMs - (p.lastSeenMs || 0) <= ONLINE_WINDOW_MS);

  const presenceByEmail = useMemo(() => {
    const map = new Map<string, UserPresence>();
    for (const p of presenceList) {
      const key = p.email.trim().toLowerCase();
      if (!key) continue;
      const existing = map.get(key);
      if (!existing || (p.lastSeenMs || 0) > (existing.lastSeenMs || 0)) {
        map.set(key, p);
      }
    }
    return map;
  }, [presenceList]);

  const onlineNowList = useMemo(
    () => presenceList.filter((p) => p.online && nowMs - (p.lastSeenMs || 0) <= ONLINE_WINDOW_MS),
    [presenceList, nowMs]
  );

  const filteredPresence = useMemo(() => {
    return presenceList.filter((p) => {
      const online = p.online && nowMs - (p.lastSeenMs || 0) <= ONLINE_WINDOW_MS;
      if (presenceFilter === 'online') return online;
      if (presenceFilter === 'barber') return p.role === 'barber';
      if (presenceFilter === 'client') return p.role === 'client';
      return true;
    });
  }, [presenceList, presenceFilter, nowMs]);

  const unifiedEmails = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        name: string;
        email: string;
        role: 'barber' | 'client';
        phone: string;
        sector: string;
        shopName?: string;
        createdAt: string;
        online: boolean;
        lastSeenLabel?: string;
      }
    >();

    for (const b of barbers) {
      const email = (b.email || '').trim().toLowerCase();
      if (!email) continue;
      const p = presenceByEmail.get(email);
      map.set(email, {
        key: `b-${b.id}`,
        name: b.name,
        email,
        role: 'barber',
        phone: b.phone || '',
        sector: b.sector || 'Medellín',
        shopName: b.shopName,
        createdAt: b.createdAt || '',
        online: isUserOnline(p),
        lastSeenLabel: p?.lastSeenLabel,
      });
    }

    for (const c of clients) {
      const email = (c.email || '').trim().toLowerCase();
      if (!email || map.has(email)) continue;
      const p = presenceByEmail.get(email);
      map.set(email, {
        key: `c-${c.id}`,
        name: c.name,
        email,
        role: 'client',
        phone: c.phone || '',
        sector: c.sector || 'Medellín',
        createdAt: c.createdAt || '',
        online: isUserOnline(p),
        lastSeenLabel: p?.lastSeenLabel,
      });
    }

    for (const p of presenceList) {
      const email = (p.email || '').trim().toLowerCase();
      if (!email || p.role === 'owner' || map.has(email)) continue;
      map.set(email, {
        key: `p-${p.uid}`,
        name: p.name,
        email,
        role: p.role === 'barber' ? 'barber' : 'client',
        phone: '',
        sector: p.sector || 'Medellín',
        shopName: p.shopName,
        createdAt: (p.lastSeenLabel || '').slice(0, 10),
        online: isUserOnline(p),
        lastSeenLabel: p.lastSeenLabel,
      });
    }

    return Array.from(map.values()).sort((a, b) => {
      if (a.online !== b.online) return Number(b.online) - Number(a.online);
      return (b.createdAt || '').localeCompare(a.createdAt || '');
    });
  }, [barbers, clients, presenceList, presenceByEmail, nowMs]);

  const filteredEmails = useMemo(() => {
    const q = emailSearch.trim().toLowerCase();
    return unifiedEmails.filter((row) => {
      if (emailRoleFilter !== 'all' && row.role !== emailRoleFilter) return false;
      if (!q) return true;
      return (
        row.name.toLowerCase().includes(q) ||
        row.email.toLowerCase().includes(q) ||
        row.phone.toLowerCase().includes(q) ||
        row.sector.toLowerCase().includes(q) ||
        (row.shopName || '').toLowerCase().includes(q)
      );
    });
  }, [unifiedEmails, emailRoleFilter, emailSearch]);

  const handleCopyAllEmails = async () => {
    const list = filteredEmails.map((r) => r.email).join(', ');
    if (!list) return;
    try {
      await navigator.clipboard.writeText(list);
      setCopiedEmails(true);
      setTimeout(() => setCopiedEmails(false), 1800);
    } catch {}
  };

  const handleExportCsv = () => {
    const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const header = ['Nombre', 'Correo', 'Rol', 'WhatsApp', 'Sector', 'Barbería', 'Estado', 'Última conexión', 'Fecha registro'];
    const rows = filteredEmails.map((r) => [
      r.name,
      r.email,
      r.role === 'barber' ? 'Barbero' : 'Cliente',
      r.phone,
      r.sector,
      r.shopName || '',
      r.online ? 'En línea' : 'Desconectado',
      r.lastSeenLabel || '',
      r.createdAt,
    ]);
    const csv = [header, ...rows].map((row) => row.map(escape).join(',')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `barberia-roser-correos-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const jumpTo = (elementId: string) => {
    window.setTimeout(() => {
      document.getElementById(elementId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const filteredBarbers =
    barberFilter === 'pending_payment'
      ? barbers.filter((b) => b.planStatus === 'pending_payment')
      : barbers;

  const activeBookings = appointments.filter((a) => a.status !== 'cancelled');
  const pendingApprovalCount = barbers.filter((b) => b.planStatus === 'pending_payment').length;
  const uniqueShopsCount = new Set(barbers.map((b) => b.shopId || b.id)).size;
  const remainingShops = Math.max(0, FOUNDERS_TARGET_SHOPS - uniqueShopsCount);
  const shopsProgressPct = Math.min(
    100,
    Math.round((uniqueShopsCount / FOUNDERS_TARGET_SHOPS) * 100)
  );
  const projectedMRR = barbers
    .filter((b) => b.planStatus === 'active')
    .reduce((sum, b) => {
      const plan = PLAN_TIERS.find((p) => p.id === b.planId);
      return sum + (plan?.publicPriceCop ?? 0);
    }, 0);

  const handleCopyPitch = async () => {
    try {
      await navigator.clipboard.writeText(EXECUTIVE_PITCH);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#26231D] pb-6">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D4AF37]">
            <ShieldCheck className="w-4 h-4" />
            Panel protegido de la propietaria
          </p>
          <h1 className="mt-1 font-display text-4xl font-semibold text-[#F5F2EB]">
            {OWNER_NAME}
          </h1>
          <p className="mt-1 text-xs text-[#A8A297]">
            Control comercial, fases de lanzamiento, suscripciones en COP y red de estaciones en Medellín.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              En vivo con la nube{lastSyncAt ? ` · Actualizado ${lastSyncAt}` : ''}
            </span>
            <span className="text-[#8F897D]">
              Total real: <strong className="text-[#F5F2EB] font-mono">{unifiedEmails.length}</strong> correos ({barbers.length} barberos + {clients.length} usuarios) ·{' '}
              <strong className="text-emerald-300 font-mono">{onlineNowList.length}</strong> conectados ahora
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="min-h-[44px] inline-flex items-center gap-1.5 px-4 rounded-xl border border-[#2C2820] text-xs text-[#C8C2B6] hover:border-[#D4AF37] transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Cerrar sesión</span>
        </button>
      </div>

      {/* Owner Panel Navigation Menu */}
      <nav
        aria-label="Menú de propietaria"
        className="mt-5 flex items-center gap-2 overflow-x-auto pb-1 border-b border-[#242018]"
      >
        {(
          [
            { id: 'resumen', label: 'Resumen', icon: LayoutDashboard },
            { id: 'conectados', label: `Conectados (${onlineNowList.length})`, icon: Activity },
            { id: 'correos', label: `Correos (${unifiedEmails.length})`, icon: Mail },
            { id: 'barberos', label: `Barberos (${barbers.length})`, icon: Scissors },
            { id: 'promo', label: 'Publicidad', icon: Film },
            { id: 'config', label: 'Fases y pagos', icon: Settings },
          ] as { id: OwnerTab; label: string; icon: typeof LayoutDashboard }[]
        ).map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`min-h-[42px] inline-flex items-center gap-2 px-4 rounded-t-xl border-b-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'border-[#D4AF37] bg-[#17150F] text-[#F3E3B3]'
                  : 'border-transparent text-[#A8A297] hover:text-[#F5F2EB] hover:bg-[#121210]'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${id === 'conectados' && onlineNowList.length > 0 ? 'text-emerald-400' : ''}`} />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {cloudSyncError && (
        <div className="mt-4 rounded-xl border border-red-500/40 bg-red-950/35 px-4 py-3 text-xs text-red-200">
          {cloudSyncError}
        </div>
      )}

      {/* DEDICATED OWNER-ONLY TAB: PUBLICIDAD (VIDEO, IMÁGENES, LOGO Y BENEFICIOS) */}
      {activeTab === 'promo' && (
        <div className="mt-6">
          <PromoKitPanel audience="owner" />
        </div>
      )}

      {/* DEDICATED TAB: CONECTADOS AHORA */}
      {activeTab === 'conectados' && (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-emerald-500/35 bg-[#0D1A12] p-5">
              <p className="inline-flex items-center gap-2 text-xs font-medium text-emerald-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                En línea ahora
              </p>
              <p className="mt-1 font-mono tabular-nums text-3xl font-semibold text-[#F5F2EB]">
                {onlineNowList.length}
              </p>
              <p className="mt-1 text-[11px] text-[#B8D8C2]">
                Usuarios o barberos con la app abierta
              </p>
            </div>
            <div className="rounded-2xl border border-[#26231D] bg-[#121210] p-5">
              <p className="text-xs text-[#D4AF37]">Barberías abiertas en vivo</p>
              <p className="mt-1 font-mono tabular-nums text-3xl font-semibold text-[#F5F2EB]">
                {barbers.filter((b) => b.isAvailable).length}
              </p>
              <p className="mt-1 text-[11px] text-[#A8A297]">
                Activadas manualmente por el barbero
              </p>
            </div>
            <div className="rounded-2xl border border-[#26231D] bg-[#121210] p-5">
              <p className="text-xs text-[#A8A297]">Historial de sesiones</p>
              <p className="mt-1 font-mono tabular-nums text-3xl font-semibold text-[#F5F2EB]">
                {presenceList.length}
              </p>
              <p className="mt-1 text-[11px] text-[#8F897D]">
                Personas que han iniciado sesión con Google
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#26231D] bg-[#121210] p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#F5F2EB]">
                  Personas conectadas en la aplicación
                </h2>
                <p className="mt-1 text-xs text-[#A8A297]">
                  Se actualiza en tiempo real cada vez que alguien entra, cambia de sección o cierra la app.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {(
                  [
                    { id: 'all', label: 'Todos' },
                    { id: 'online', label: `En línea (${onlineNowList.length})` },
                    { id: 'barber', label: 'Barberos' },
                    { id: 'client', label: 'Clientes' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setPresenceFilter(f.id)}
                    className={`min-h-[34px] px-3 rounded-lg border transition-colors cursor-pointer ${
                      presenceFilter === f.id
                        ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#F3E3B3]'
                        : 'border-[#2C2820] text-[#A8A297] hover:text-[#F5F2EB]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredPresence.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#A8A297]">
                No hay registros en este filtro todavía. Cuando un cliente o barbero inicie sesión con Google en la app, aparecerá aquí al instante con su correo y estado en línea.
              </p>
            ) : (
              <div className="divide-y divide-[#1E1C17]">
                {filteredPresence.map((p) => {
                  const online = isUserOnline(p);
                  return (
                    <div
                      key={p.uid}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span
                            className={`h-2 w-2 rounded-full shrink-0 ${
                              online ? 'bg-emerald-400 animate-pulse' : 'bg-[#5A5346]'
                            }`}
                          />
                          <span className="font-semibold text-[#F5F2EB]">{p.name}</span>
                          <span className="text-[11px] font-medium text-[#D4AF37]">
                            {p.role === 'owner'
                              ? 'Propietaria'
                              : p.role === 'barber'
                                ? 'Barbero'
                                : 'Cliente'}
                          </span>
                          <span className={online ? 'text-emerald-300 font-medium' : 'text-[#8F897D]'}>
                            {online ? 'En línea' : 'Desconectado'}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-[#C8C2B6] break-all">
                          {p.email}
                          {p.shopName ? ` · ${p.shopName}` : ''}
                          {p.sector ? ` · ${p.sector}` : ''}
                        </p>
                      </div>
                      <div className="text-[11px] text-[#9C9588] sm:text-right shrink-0">
                        <p>Sección: <span className="text-[#F5F2EB]">{VIEW_LABELS[p.view] || p.view}</span></p>
                        <p className="font-mono mt-0.5">{p.lastSeenLabel}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* DEDICATED TAB: BASE DE DATOS DE CORREOS */}
      {activeTab === 'correos' && (
        <div className="mt-6 rounded-2xl border border-[#26231D] bg-[#121210] p-5 sm:p-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#F5F2EB]">
                Base de datos de usuarios y correos ({filteredEmails.length})
              </h2>
              <p className="mt-1 text-xs text-[#A8A297]">
                Todos los clientes y barberos registrados en tiempo real con su correo electrónico, WhatsApp y estado de conexión.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyAllEmails}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-lg border border-[#D4AF37]/45 text-xs font-medium text-[#F3E3B3] hover:bg-[#D4AF37] hover:text-[#0A0A0A] transition-colors cursor-pointer"
              >
                {copiedEmails ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedEmails ? 'Correos copiados' : 'Copiar correos'}</span>
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-lg bg-[#D4AF37] text-[#0A0A0A] text-xs font-semibold hover:bg-[#E2C258] transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar CSV</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 mb-5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8F897D] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={emailSearch}
                onChange={(e) => setEmailSearch(e.target.value)}
                placeholder="Buscar por nombre, correo, WhatsApp o sector..."
                className="w-full min-h-[42px] rounded-xl border border-[#2C2820] bg-[#0A0A0A] pl-9 pr-3 text-xs text-[#F5F2EB] placeholder:text-[#6E685C] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-1.5 text-xs">
              {(
                [
                  { id: 'all', label: `Todos (${unifiedEmails.length})` },
                  { id: 'barber', label: `Barberos (${unifiedEmails.filter((r) => r.role === 'barber').length})` },
                  { id: 'client', label: `Clientes (${unifiedEmails.filter((r) => r.role === 'client').length})` },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setEmailRoleFilter(f.id)}
                  className={`min-h-[42px] px-3 rounded-xl border transition-colors whitespace-nowrap cursor-pointer ${
                    emailRoleFilter === f.id
                      ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#F3E3B3]'
                      : 'border-[#2C2820] text-[#A8A297] hover:text-[#F5F2EB]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredEmails.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#A8A297]">
              No hay registros que coincidan con tu búsqueda todavía.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead>
                  <tr className="border-b border-[#26231D] text-[#8F897D]">
                    <th className="py-2.5 pr-4 font-medium">Nombre</th>
                    <th className="py-2.5 pr-4 font-medium">Correo electrónico</th>
                    <th className="py-2.5 pr-4 font-medium">Rol</th>
                    <th className="py-2.5 pr-4 font-medium">WhatsApp / Sector</th>
                    <th className="py-2.5 pr-4 font-medium">Estado</th>
                    <th className="py-2.5 font-medium">Registro</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E1C17] text-[#E5E0D5]">
                  {filteredEmails.map((row) => (
                    <tr key={row.key}>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-[#F5F2EB]">{row.name}</p>
                        {row.shopName && (
                          <p className="text-[11px] text-[#8F897D]">{row.shopName}</p>
                        )}
                      </td>
                      <td className="py-3 pr-4 font-mono text-[11px] text-[#D4AF37] break-all">
                        {row.email}
                      </td>
                      <td className="py-3 pr-4">
                        <span className={row.role === 'barber' ? 'text-[#F3E3B3] font-medium' : 'text-[#C8C2B6]'}>
                          {row.role === 'barber' ? 'Barbero' : 'Cliente'}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-[11px] text-[#A8A297]">
                        {row.phone || 'Sin WhatsApp'} · {row.sector}
                      </td>
                      <td className="py-3 pr-4">
                        <span className={`inline-flex items-center gap-1.5 text-[11px] ${row.online ? 'text-emerald-300 font-medium' : 'text-[#8F897D]'}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${row.online ? 'bg-emerald-400 animate-pulse' : 'bg-[#5A5346]'}`} />
                          {row.online ? 'En línea' : 'Desconectado'}
                        </span>
                      </td>
                      <td className="py-3 font-mono text-[11px] text-[#8F897D]">
                        {row.createdAt || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* KPIs (shown on Resumen) */}
      {activeTab === 'resumen' && (
      <div className="mt-6 grid grid-cols-2 lg:grid-cols-5 gap-4">
        <button
          type="button"
          onClick={() => setActiveTab('conectados')}
          className="text-left rounded-2xl border border-emerald-500/35 bg-[#0D1A12] p-4 hover:border-emerald-400 transition-colors cursor-pointer"
        >
          <p className="inline-flex items-center gap-1.5 text-xs text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Conectados ahora
          </p>
          <p className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[#F5F2EB]">
            {onlineNowList.length}
          </p>
          <p className="mt-1 text-[11px] text-emerald-200/80">Ver menú en vivo →</p>
        </button>
        <button
          type="button"
          onClick={() => {
            setBarberFilter('all');
            setActiveTab('barberos');
          }}
          className="text-left rounded-2xl border border-[#26231D] bg-[#121210] p-4 hover:border-[#D4AF37]/60 transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#8F897D]">Barberos registrados</p>
          <p className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[#F5F2EB]">
            {barbers.length}
          </p>
          <p className="mt-1 text-[11px] text-[#D4AF37]">Ver lista y correos →</p>
        </button>
        <button
          type="button"
          onClick={() => {
            setEmailRoleFilter('client');
            setActiveTab('correos');
          }}
          className="text-left rounded-2xl border border-[#26231D] bg-[#121210] p-4 hover:border-[#D4AF37]/60 transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#8F897D]">Usuarios / clientes</p>
          <p className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[#F5F2EB]">
            {clients.length}
          </p>
          <p className="mt-1 text-[11px] text-[#D4AF37]">Ver correos →</p>
        </button>
        <button
          type="button"
          onClick={() => jumpTo('lista-reservas')}
          className="text-left rounded-2xl border border-[#26231D] bg-[#121210] p-4 hover:border-[#D4AF37]/60 transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#8F897D]">Reservas activas</p>
          <p className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[#D4AF37]">
            {activeBookings.length}
          </p>
          <p className="mt-1 text-[11px] text-[#A8A297]">Ver agenda ↓</p>
        </button>
        <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#17150F] p-4 col-span-2 lg:col-span-1">
          <p className="text-xs text-[#D4AF37]">
            {launchPhase === 'fase1' ? 'Cobro activo hoy' : 'MRR activo (COP)'}
          </p>
          <p className="mt-1 font-mono tabular-nums text-xl font-semibold text-[#F5F2EB]">
            {launchPhase === 'fase1' ? '$0 COP' : formatCOP(projectedMRR)}
          </p>
          {launchPhase === 'fase1' && (
            <p className="mt-1 text-[10px] text-[#C8C2B6]">
              Futuro: {formatCOP(projectedMRR)}/mes
            </p>
          )}
        </div>
      </div>
      )}

      {/* Alerts & Subscriber Notifications */}
      {activeTab === 'resumen' && (
      <div
        id="alertas-panel"
        className="mt-6 scroll-mt-20 rounded-2xl border border-[#D4AF37]/40 bg-[#121210] p-5 sm:p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#D4AF37]/40 bg-[#1A160D] text-[#D4AF37]">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#F5F2EB] leading-none">
                Alertas y nuevos suscriptores
              </h2>
              <p className="mt-1 text-xs text-[#A8A297]">
                {unreadNotificationsCount > 0
                  ? `Tienes ${unreadNotificationsCount} notificación(es) nueva(s) sin leer.`
                  : 'Aquí aparecerá una alerta cada vez que se registre un suscriptor, usuario o reserva.'}
              </p>
            </div>
          </div>
          {unreadNotificationsCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllNotificationsRead}
              className="min-h-[36px] px-3.5 rounded-lg border border-[#D4AF37]/45 text-xs font-medium text-[#F3E3B3] hover:bg-[#D4AF37] hover:text-[#0A0A0A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Marcar todas como leídas
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <p className="text-xs text-[#8F897D]">
            Sin alertas todavía. Cada vez que una persona nueva se registre o entre con Google desde cualquier celular, aparecerá aquí al instante en vivo.
          </p>
        ) : (
          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors ${
                  n.read
                    ? 'border-[#26231D] bg-[#0D0C0A]'
                    : 'border-[#D4AF37]/50 bg-[#1B170E]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 text-xs">
                    <span className="font-semibold text-[#F5F2EB]">{n.title}</span>
                    {!n.read && (
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-[#D4AF37]">
                        Nuevo
                      </span>
                    )}
                    <span className="text-[11px] font-mono text-[#8F897D]">{n.createdAt}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#C8C2B6] break-words">{n.message}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {n.type === 'new_barber' && (
                    <button
                      type="button"
                      onClick={() => {
                        onMarkNotificationRead(n.id);
                        setBarberFilter('all');
                        jumpTo('tabla-barberos');
                      }}
                      className="min-h-[32px] px-2.5 rounded-lg bg-[#D4AF37] text-[#0A0A0A] text-[11px] font-semibold cursor-pointer"
                    >
                      Ver barbero
                    </button>
                  )}
                  {n.type === 'new_client' && (
                    <button
                      type="button"
                      onClick={() => {
                        onMarkNotificationRead(n.id);
                        jumpTo('tabla-usuarios');
                      }}
                      className="min-h-[32px] px-2.5 rounded-lg bg-[#D4AF37] text-[#0A0A0A] text-[11px] font-semibold cursor-pointer"
                    >
                      Ver usuario
                    </button>
                  )}
                  {!n.read && (
                    <button
                      type="button"
                      onClick={() => onMarkNotificationRead(n.id)}
                      className="min-h-[32px] px-2.5 rounded-lg border border-[#2C2820] text-[11px] text-[#C8C2B6] hover:border-[#D4AF37] cursor-pointer"
                    >
                      Leída
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      )}

      {/* Simple owner guide */}
      {activeTab === 'resumen' && (
      <div className="mt-6 rounded-2xl border border-[#26231D] bg-[#121210] p-5">
        <p className="text-xs font-semibold text-[#D4AF37]">
          Cómo aprobar pagos y dar acceso en 3 pasos
        </p>
        <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-[#C8C2B6]">
          <div>
            <p className="font-semibold text-[#F5F2EB]">1. Revisa tu banco o billetera</p>
            <p className="mt-1 text-[#A8A297]">
              Cuando un barbero pide un plan pago, verifica que la transferencia llegó a tu cuenta, Nequi o Daviplata.
            </p>
          </div>
          <div>
            <p className="font-semibold text-[#F5F2EB]">2. Confirma su solicitud aquí</p>
            <p className="mt-1 text-[#A8A297]">
              En la tabla «Barberos y suscripciones» verás quién está <span className="text-[#F3E3B3]">Por aprobar</span> y el comprobante que escribió.
            </p>
          </div>
          <div>
            <p className="font-semibold text-[#F5F2EB]">3. Pulsa «Aprobar acceso»</p>
            <p className="mt-1 text-[#A8A297]">
              Al aprobarlo se desbloquea su agenda y aparece para los clientes. Si no renueva, puedes pausarlo en un toque.
            </p>
          </div>
        </div>
      </div>
      )}

      {/* Launch Phase Switcher */}
      {(activeTab === 'resumen' || activeTab === 'config') && (
      <div className="mt-8 rounded-2xl border border-[#26231D] bg-[#121210] p-6">
        <p className="text-xs font-medium text-[#D4AF37]">Etapa comercial global</p>

        {/* Live 50-barbershop milestone tracker */}
        <div className="mt-4 rounded-xl border border-[#D4AF37]/35 bg-[#17150F] p-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[#D4AF37]">
                Meta para activar cobros (Fundadores gratis)
              </p>
              <p className="mt-0.5 text-[11px] text-[#C8C2B6]">
                {remainingShops > 0
                  ? `Faltan ${remainingShops} barberías para llegar a la meta de ${FOUNDERS_TARGET_SHOPS}. Mientras sigas en Fase 1, nadie paga.`
                  : `¡Meta alcanzada! Ya tienes ${uniqueShopsCount} barberías registradas. Cuando estés lista, cambia a Fase 2 (aviso 30 días antes) o Fase 3.`}
              </p>
            </div>
            <p className="font-mono tabular-nums text-lg font-semibold text-[#F5F2EB] whitespace-nowrap shrink-0">
              {uniqueShopsCount} <span className="text-[#8F897D]">/ {FOUNDERS_TARGET_SHOPS}</span>
            </p>
          </div>
          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#0A0A0A] border border-[#2C2820]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#B89228] to-[#E2C258] transition-all duration-500"
              style={{ width: `${shopsProgressPct}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-[#8F897D]">
            <span>{shopsProgressPct}% completado</span>
            <span>
              {launchPhase === 'fase1'
                ? 'Cobros en pausa ($0 COP en todos los planes)'
                : launchPhase === 'fase2'
                  ? 'En transición (aviso previo de 30 días)'
                  : 'Cobro mensual activo'}
            </span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
          {LAUNCH_PHASES.map((phase) => {
            const active = launchPhase === phase.id;
            return (
              <button
                key={phase.id}
                type="button"
                onClick={() => onSetLaunchPhase(phase.id)}
                className={`text-left rounded-xl border p-4 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#D4AF37] bg-[#1C1810]'
                    : 'border-[#26231D] bg-[#0D0C0A] hover:border-[#D4AF37]/45'
                }`}
              >
                <p className="text-xs font-medium text-[#D4AF37]">{phase.label}</p>
                <p className="mt-1 font-display text-xl text-[#F5F2EB]">{phase.commercialState}</p>
                <p className="mt-1 text-xs text-[#A8A297]">{phase.objective}</p>
              </button>
            );
          })}
        </div>
      </div>
      )}

      {/* Editable Owner Payment Methods & Main Account Number */}
      {(activeTab === 'resumen' || activeTab === 'config') && (
      <div
        id="medios-pago-panel"
        className="mt-8 rounded-2xl border border-[#D4AF37]/35 bg-[#121210] p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <p className="text-xs font-medium text-[#D4AF37]">Recaudo de suscripciones (COP)</p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-[#F5F2EB]">
              Mi número de cuenta y medios de pago
            </h2>
            <p className="mt-1 text-xs text-[#A8A297]">
              Escribe tu número de cuenta real y activa tus medios de pago. Se mostrarán automáticamente en la sección de planes y al abrir cualquier plan.
            </p>
          </div>
          {savedNotice && (
            <span className="text-xs font-medium text-[#D4AF37] whitespace-nowrap shrink-0">
              Guardado
            </span>
          )}
        </div>

        {/* Main bank account inputs */}
        <div className="mb-5 rounded-xl border border-[#D4AF37]/40 bg-[#17150F] p-4">
          <p className="text-xs font-semibold text-[#D4AF37] mb-3">
            Cuenta bancaria / número de cuenta principal
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] text-[#A8A297] mb-1">Banco o entidad</label>
              <input
                type="text"
                value={bankAccount.bankName}
                onChange={(e) => {
                  onUpdateBankAccount({ bankName: e.target.value });
                  setSavedNotice(true);
                  setTimeout(() => setSavedNotice(false), 1500);
                }}
                placeholder="Ej: Bancolombia, Davivienda"
                className="w-full min-h-[40px] rounded-lg border border-[#2C2820] bg-[#0A0A0A] px-3 text-xs text-[#F5F2EB] placeholder:text-[#6E685C] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#A8A297] mb-1">Tipo de cuenta</label>
              <select
                value={bankAccount.accountType}
                onChange={(e) => {
                  onUpdateBankAccount({
                    accountType: e.target.value as OwnerBankAccount['accountType'],
                  });
                  setSavedNotice(true);
                  setTimeout(() => setSavedNotice(false), 1500);
                }}
                className="w-full min-h-[40px] rounded-lg border border-[#2C2820] bg-[#0A0A0A] px-3 text-xs text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
              >
                <option value="Ahorros">Ahorros</option>
                <option value="Corriente">Corriente</option>
                <option value="Llave Bre-B">Llave Bre-B</option>
                <option value="Nequi">Nequi</option>
                <option value="Daviplata">Daviplata</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-[#A8A297] mb-1">Número de cuenta / llave</label>
              <input
                type="text"
                inputMode="numeric"
                value={bankAccount.accountNumber}
                onChange={(e) => {
                  onUpdateBankAccount({ accountNumber: e.target.value });
                  setSavedNotice(true);
                  setTimeout(() => setSavedNotice(false), 1500);
                }}
                placeholder="Tu número de cuenta real"
                className="w-full min-h-[40px] rounded-lg border border-[#D4AF37]/40 bg-[#0A0A0A] px-3 font-mono text-xs text-[#F5F2EB] placeholder:text-[#6E685C] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#A8A297] mb-1">CC / NIT (opcional)</label>
              <input
                type="text"
                value={bankAccount.documentId}
                onChange={(e) => {
                  onUpdateBankAccount({ documentId: e.target.value });
                  setSavedNotice(true);
                  setTimeout(() => setSavedNotice(false), 1500);
                }}
                placeholder="Para transferencias bancarias"
                className="w-full min-h-[40px] rounded-lg border border-[#2C2820] bg-[#0A0A0A] px-3 font-mono text-xs text-[#F5F2EB] placeholder:text-[#6E685C] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>
          <div className="mt-3">
            <label className="block text-[11px] text-[#A8A297] mb-1">Titular de la cuenta</label>
            <input
              type="text"
              value={bankAccount.holderName}
              onChange={(e) => {
                onUpdateBankAccount({ holderName: e.target.value });
                setSavedNotice(true);
                setTimeout(() => setSavedNotice(false), 1500);
              }}
              placeholder={OWNER_NAME}
              className="w-full sm:max-w-md min-h-[40px] rounded-lg border border-[#2C2820] bg-[#0A0A0A] px-3 text-xs text-[#F5F2EB] placeholder:text-[#6E685C] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {paymentMethods.map((m) => (
            <div
              key={m.id}
              className={`rounded-xl border p-4 transition-colors ${
                m.enabled
                  ? 'border-[#D4AF37]/45 bg-[#17150F]'
                  : 'border-[#26231D] bg-[#0D0C0A] opacity-80'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#F5F2EB]">{m.name}</p>
                  <p className="text-[11px] text-[#8F897D]">
                    {m.category === 'billetera'
                      ? 'Billetera móvil'
                      : m.category === 'banco'
                        ? 'Transferencia bancaria'
                        : 'Pasarela en línea'}
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-[#E5E0D5] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={m.enabled}
                    onChange={(e) => {
                      onUpdatePaymentMethod(m.id, { enabled: e.target.checked });
                      setSavedNotice(true);
                      setTimeout(() => setSavedNotice(false), 1500);
                    }}
                    className="h-4 w-4 accent-[#D4AF37]"
                  />
                  <span>{m.enabled ? 'Activo' : 'Oculto'}</span>
                </label>
              </div>

              <div className="mt-3 space-y-2.5">
                <input
                  type="text"
                  value={m.detail}
                  onChange={(e) => {
                    onUpdatePaymentMethod(m.id, { detail: e.target.value });
                    setSavedNotice(true);
                    setTimeout(() => setSavedNotice(false), 1500);
                  }}
                  placeholder={
                    m.category === 'billetera'
                      ? 'Ej: Tu número de celular'
                      : m.category === 'banco'
                        ? 'Ej: Tipo y número de cuenta'
                        : 'Ej: Correo o referencia del comercio'
                  }
                  className="w-full min-h-[40px] rounded-lg border border-[#2C2820] bg-[#0A0A0A] px-3 text-xs text-[#F5F2EB] placeholder:text-[#6E685C] focus:border-[#D4AF37] focus:outline-none"
                />
                <input
                  type="url"
                  value={m.link}
                  onChange={(e) => {
                    onUpdatePaymentMethod(m.id, { link: e.target.value });
                    setSavedNotice(true);
                    setTimeout(() => setSavedNotice(false), 1500);
                  }}
                  placeholder="Enlace de pago opcional (https://...)"
                  className="w-full min-h-[40px] rounded-lg border border-[#2C2820] bg-[#0A0A0A] px-3 text-xs text-[#F5F2EB] placeholder:text-[#6E685C] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
      )}

      {/* Barbers / Subscriptions Management */}
      {(activeTab === 'resumen' || activeTab === 'barberos') && (
      <div
        id="tabla-barberos"
        className="mt-8 scroll-mt-20 rounded-2xl border border-[#26231D] bg-[#121210] p-6 overflow-x-auto"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h2 className="font-display text-2xl font-semibold text-[#F5F2EB]">
            Barberos y suscripciones ({filteredBarbers.length})
          </h2>
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setBarberFilter('all')}
              className={`min-h-[34px] px-3 rounded-lg border transition-colors cursor-pointer ${
                barberFilter === 'all'
                  ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#F3E3B3]'
                  : 'border-[#2C2820] text-[#A8A297] hover:text-[#F5F2EB]'
              }`}
            >
              Todos ({barbers.length})
            </button>
            <button
              type="button"
              onClick={() => setBarberFilter('pending_payment')}
              className={`min-h-[34px] px-3 rounded-lg border transition-colors cursor-pointer ${
                barberFilter === 'pending_payment'
                  ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#F3E3B3]'
                  : 'border-[#2C2820] text-[#A8A297] hover:text-[#F5F2EB]'
              }`}
            >
              Por aprobar ({pendingApprovalCount})
            </button>
          </div>
        </div>

        {filteredBarbers.length === 0 ? (
          <p className="py-6 text-center text-xs text-[#A8A297]">
            No hay solicitudes pendientes de aprobación en este momento.
          </p>
        ) : (
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#26231D] text-[#8F897D]">
                <th className="py-2.5 pr-4 font-medium">Barbero / Correo</th>
                <th className="py-2.5 pr-4 font-medium">Sector</th>
                <th className="py-2.5 pr-4 font-medium">Plan (COP)</th>
                <th className="py-2.5 pr-4 font-medium">Estado</th>
                <th className="py-2.5 font-medium">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E1C17] text-[#E5E0D5]">
              {filteredBarbers.map((b) => (
                <tr key={b.id}>
                  <td className="py-3 pr-4">
                    <p className="font-medium text-[#F5F2EB] flex flex-wrap items-center gap-2">
                      <span>{b.name}</span>
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
                          b.isAvailable ? 'text-emerald-300' : 'text-[#8F897D]'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            b.isAvailable ? 'bg-emerald-400 animate-pulse' : 'bg-[#6E685C]'
                          }`}
                        />
                        {b.isAvailable ? 'Disponible ahora' : 'Cerrada'}
                      </span>
                    </p>
                    <p className="text-[11px] text-[#8F897D]">
                      {b.shopName} · {b.email}
                      {b.phone ? ` · ${b.phone}` : ''}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#C8C2B6]">
                      {(b.catalogPhotos ?? []).length} foto(s) ·{' '}
                      {(b.customServices ?? []).length > 0
                        ? `${(b.customServices ?? []).length} servicio(s)`
                        : 'Catálogo base'}
                      {b.createdAt ? ` · Desde ${b.createdAt}` : ''}
                    </p>
                    {b.paymentReference && (
                      <p className="mt-0.5 text-[11px] text-[#D4AF37] font-mono">
                        Ref: {b.paymentReference}
                      </p>
                    )}
                  </td>
                  <td className="py-3 pr-4">{b.sector}</td>
                  <td className="py-3 pr-4">
                    <select
                      value={b.planId}
                      onChange={(e) => onUpdateBarberPlan(b.id, e.target.value as PlanId)}
                      className="rounded-lg border border-[#2C2820] bg-[#0A0A0A] px-2.5 py-1.5 text-xs text-[#F5F2EB]"
                    >
                      {PLAN_TIERS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 pr-4 font-mono text-[11px]">
                    <span
                      className={
                        b.planStatus === 'pending_payment'
                          ? 'text-[#F3E3B3] font-semibold'
                          : b.planStatus === 'active'
                            ? 'text-[#D4AF37]'
                            : 'text-[#8F897D]'
                      }
                    >
                      {b.planStatus === 'active'
                        ? 'Activo'
                        : b.planStatus === 'pending_payment'
                          ? 'Por aprobar'
                          : b.planStatus === 'paused'
                            ? 'Pausado'
                            : 'Cancelación fin ciclo'}
                    </span>
                  </td>
                  <td className="py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setProfileBarber(b)}
                        className="min-h-[34px] px-3 rounded-lg border border-[#D4AF37]/45 text-[11px] font-medium text-[#F3E3B3] hover:bg-[#D4AF37] hover:text-[#0A0A0A] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Ver perfil
                      </button>
                      {b.planStatus === 'pending_payment' ? (
                        <button
                          type="button"
                          onClick={() => onUpdateBarberPlan(b.id, b.planId, 'active')}
                          className="min-h-[34px] px-3 rounded-lg bg-[#D4AF37] text-[#0A0A0A] text-[11px] font-semibold hover:bg-[#E2C258] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Aprobar acceso
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateBarberPlan(
                              b.id,
                              b.planId,
                              b.planStatus === 'active' ? 'paused' : 'active'
                            )
                          }
                          className="min-h-[34px] px-3 rounded-lg border border-[#2C2820] text-[11px] text-[#C8C2B6] hover:border-[#D4AF37] cursor-pointer"
                        >
                          {b.planStatus === 'active' ? 'Pausar' : 'Reactivar'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      )}

      {/* Registered Clients & Emails */}
      {activeTab === 'resumen' && (
      <div
        id="tabla-usuarios"
        className="mt-8 scroll-mt-20 rounded-2xl border border-[#26231D] bg-[#121210] p-6"
      >
        <h2 className="font-display text-2xl font-semibold text-[#F5F2EB] mb-4">
          Usuarios y correos registrados ({clients.length})
        </h2>
        {clients.length === 0 ? (
          <p className="text-xs text-[#A8A297]">
            Aún no hay cuentas de usuario guardadas en la base de datos en la nube. Cada persona que se registre o inicie sesión con Google desde cualquier celular aparecerá aquí al instante con su nombre y correo real.
          </p>
        ) : (
          <div className="divide-y divide-[#1E1C17] text-xs">
            {clients.map((c) => (
              <div
                key={c.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <p className="font-medium text-[#F5F2EB]">{c.name}</p>
                  <p className="text-[11px] text-[#D4AF37]">{c.email}</p>
                </div>
                <p className="text-[11px] text-[#8F897D]">
                  {c.phone || 'Sin WhatsApp aún'} · {c.sector} · {c.createdAt}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
      )}

      {/* Recent appointments & Pitch script */}
      {activeTab === 'resumen' && (
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div
          id="lista-reservas"
          className="lg:col-span-7 scroll-mt-20 rounded-2xl border border-[#26231D] bg-[#121210] p-6"
        >
          <h2 className="font-display text-2xl font-semibold text-[#F5F2EB] mb-4">
            Últimas reservas globales
          </h2>
          <div className="space-y-2.5">
            {appointments.slice(0, 6).map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between gap-3 border-b border-[#1E1C17] pb-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-medium text-[#F5F2EB] truncate">
                    {a.clientName} · {a.serviceName}
                  </p>
                  <p className="text-[#8F897D]">
                    {a.barberName} · {a.date} {formatMinutes(a.startMin)}
                  </p>
                </div>
                <span className="font-mono tabular-nums text-[#D4AF37] whitespace-nowrap shrink-0">
                  {a.status === 'cancelled' ? 'Cancelada' : formatCOP(a.priceCop)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[#D4AF37]/35 bg-[#17150F] p-6">
          <p className="text-xs font-medium text-[#D4AF37]">Guion ejecutivo (30 segundos)</p>
          <p className="mt-3 text-sm leading-relaxed text-[#E5E0D5] italic">
            «{EXECUTIVE_PITCH}»
          </p>
          <button
            type="button"
            onClick={handleCopyPitch}
            className="mt-5 inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl bg-[#D4AF37] text-[#0A0A0A] text-xs font-semibold hover:bg-[#E2C258] transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Guion copiado' : 'Copiar guion'}</span>
          </button>
        </div>
      </div>
      )}

      <BarberProfileModal
        barber={profileBarber}
        showOwnerDetails={true}
        onClose={() => setProfileBarber(null)}
      />
    </div>
  );
};
