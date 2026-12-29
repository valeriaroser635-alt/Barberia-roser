import React, { useEffect, useMemo, useState } from 'react';
import { Bell, Calendar, Check, Clock, Lock, LogOut, Plus, Sparkles, XCircle } from 'lucide-react';
import {
  computeSlotsForBarber,
  formatCOP,
  formatMinutes,
  getClientPaymentLabel,
  getTodayISO,
  OWNER_NAME,
  OWNER_WHATSAPP,
  PLAN_TIERS,
} from '../data/atelierData';
import { Appointment, BarberAccount, LaunchPhaseId, OwnerNotification, PlanId } from '../types';
import { BarberCatalogEditor } from './BarberCatalogEditor';
import { WhatsAppIcon } from './WhatsAppIcon';

interface BarberAgendaViewProps {
  barber: BarberAccount;
  appointments: Appointment[];
  notifications: OwnerNotification[];
  launchPhase: LaunchPhaseId;
  onMarkNotificationRead: (id: string) => void;
  onConfirmAppointment: (appointmentId: string) => void;
  onToggleAvailability: (barberId: string, nextAvailable: boolean) => void;
  onUpdateStatus: (appointmentId: string, status: Appointment['status']) => void;
  onBlockSlot: (payload: {
    shopId: string;
    shopName: string;
    shopAddress: string;
    barberId: string;
    barberName: string;
    stationLabel: string;
    serviceId: string;
    serviceName: string;
    durationMin: number;
    priceCop: number;
    date: string;
    startMin: number;
    clientName: string;
    clientPhone: string;
    status: 'blocked';
  }) => Promise<{ ok: boolean; error?: string }>;
  onUpdatePlan: (barberId: string, planId: PlanId, status?: BarberAccount['planStatus']) => void;
  onUpdateProfile: (
    barberId: string,
    patch: Partial<
      Pick<
        BarberAccount,
        | 'name'
        | 'phone'
        | 'specialty'
        | 'bio'
        | 'experienceYears'
        | 'shopName'
        | 'sector'
        | 'shopAddress'
        | 'shopPlaceId'
        | 'shopLat'
        | 'shopLng'
        | 'shopMapsURI'
        | 'catalogPhotos'
        | 'customServices'
        | 'teamMembers'
        | 'acceptedPaymentMethods'
        | 'barberPaymentDetail'
      >
    >
  ) => void;
  onOpenStories?: () => void;
  onLogout: () => void;
}

export const BarberAgendaView: React.FC<BarberAgendaViewProps> = ({
  barber,
  appointments,
  notifications,
  launchPhase,
  onMarkNotificationRead,
  onConfirmAppointment,
  onToggleAvailability,
  onUpdateStatus,
  onBlockSlot,
  onUpdatePlan,
  onUpdateProfile,
  onOpenStories,
  onLogout,
}) => {
  const [selectedDate, setSelectedDate] = useState(getTodayISO());
  const [activeTab, setActiveTab] = useState<'agenda' | 'perfil'>('agenda');
  const [showBlockForm, setShowBlockForm] = useState(false);
  const [blockReason, setBlockReason] = useState('Descanso / Walk-in');
  const [blockStartMin, setBlockStartMin] = useState(14 * 60);
  const [blockError, setBlockError] = useState('');

  const myBookingAlerts = useMemo(
    () =>
      notifications.filter(
        (n) =>
          (n.type === 'new_booking' || n.type === 'appointment_confirmed') &&
          n.barberId === barber.id
      ),
    [notifications, barber.id]
  );
  const unreadAlerts = myBookingAlerts.filter((n) => !n.read).length;

  const myAppointments = useMemo(
    () =>
      appointments
        .filter((a) => a.barberId === barber.id && a.date === selectedDate)
        .sort((a, b) => a.startMin - b.startMin),
    [appointments, barber.id, selectedDate]
  );

  const confirmedCount = myAppointments.filter((a) => a.status === 'confirmed').length;
  const attendedCount = myAppointments.filter((a) => a.status === 'attended').length;
  const revenueCop = myAppointments
    .filter((a) => a.status === 'confirmed' || a.status === 'attended')
    .reduce((sum, a) => sum + a.priceCop, 0);

  const availableForBlock = useMemo(
    () => computeSlotsForBarber(barber.id, selectedDate, 30, appointments).filter((s) => s.available),
    [barber.id, selectedDate, appointments]
  );

  useEffect(() => {
    if (
      availableForBlock.length > 0 &&
      !availableForBlock.some((s) => s.startMin === blockStartMin)
    ) {
      setBlockStartMin(availableForBlock[0].startMin);
    }
  }, [availableForBlock, blockStartMin]);

  const currentPlan = PLAN_TIERS.find((p) => p.id === barber.planId) ?? PLAN_TIERS[0];

  const handleManualBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setBlockError('');
    const res = await onBlockSlot({
      shopId: barber.shopId,
      shopName: barber.shopName,
      shopAddress: barber.shopAddress || `${barber.sector}, Medellín`,
      barberId: barber.id,
      barberName: barber.name,
      stationLabel: barber.stationLabel,
      serviceId: 'bloqueo-manual',
      serviceName: blockReason.trim() || 'Bloqueo de estación',
      durationMin: 30,
      priceCop: 0,
      date: selectedDate,
      startMin: blockStartMin,
      clientName: blockReason.trim() || 'Bloqueo manual',
      clientPhone: 'Estación',
      status: 'blocked',
    });
    if (!res.ok) {
      setBlockError(res.error || 'No se pudo bloquear ese horario.');
      return;
    }
    setShowBlockForm(false);
  };

  if (barber.planStatus === 'pending_payment') {
    return (
      <div className="mx-auto max-w-2xl px-4 sm:px-6 py-14 animate-fade-up">
        <div className="rounded-2xl border border-[#D4AF37]/45 bg-[#121210] p-6 sm:p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#D4AF37]/40 bg-[#1A1711] text-[#D4AF37]">
            <Lock className="w-5 h-5" />
          </div>
          <p className="mt-4 text-xs font-medium text-[#D4AF37]">
            Acceso bloqueado · En revisión de pago
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#F5F2EB]">
            Esperando aprobación de {OWNER_NAME}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#C2BCB0]">
            Recibimos tu solicitud para el plan <strong className="text-[#F5F2EB]">{currentPlan.name}</strong> ({currentPlan.priceDisplay}). Tu estación y tu agenda se desbloquearán apenas la propietaria verifique tu pago y pulse «Aprobar acceso».
          </p>
          {barber.paymentReference && (
            <p className="mt-4 inline-block rounded-lg border border-[#26231D] bg-[#0D0C0A] px-3.5 py-2 text-xs text-[#E5E0D5]">
              Referencia enviada: <span className="font-mono text-[#D4AF37]">{barber.paymentReference}</span>
            </p>
          )}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <a
              href={`https://wa.me/${OWNER_WHATSAPP}?text=${encodeURIComponent(
                `Hola Jazmín, soy ${barber.name} (${barber.shopName}). Te envío el comprobante para aprobar mi plan ${currentPlan.name}.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] inline-flex items-center gap-2 px-5 rounded-xl bg-[#25D366] text-[#06180D] text-xs font-semibold hover:bg-[#32DE72] transition-colors"
            >
              <WhatsAppIcon className="w-4 h-4 shrink-0" />
              <span>Enviar comprobante por WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={onLogout}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 rounded-xl border border-[#2C2820] text-xs font-medium text-[#E5E0D5] hover:border-[#D4AF37] transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#26231D] pb-6">
        <div>
          <p className="text-xs font-medium text-[#D4AF37]">
            Agenda privada del maestro · {barber.stationLabel} · {barber.sector}
          </p>
          <h1 className="mt-1 font-display text-4xl font-semibold text-[#F5F2EB]">
            {barber.name}
          </h1>
          <p className="mt-1 text-xs text-[#A8A297]">
            {barber.shopName} · {barber.specialty}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onOpenStories && (
            <button
              type="button"
              onClick={onOpenStories}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 rounded-xl border border-[#D4AF37]/45 bg-[#17150F] text-xs font-semibold text-[#F3E3B3] hover:bg-[#D4AF37] hover:text-[#0A0A0A] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Publicar historia</span>
            </button>
          )}
          {activeTab === 'agenda' && (
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="min-h-[44px] rounded-xl border border-[#2C2820] bg-[#121210] px-3 text-xs font-mono text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
            />
          )}
          <button
            type="button"
            onClick={onLogout}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 rounded-xl border border-[#2C2820] text-xs text-[#C8C2B6] hover:border-[#D4AF37] transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Salir</span>
          </button>
        </div>
      </div>

      {/* Live Availability / Shop Open Toggle Button */}
      <div
        className={`mt-5 rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
          barber.isAvailable
            ? 'border-emerald-400/50 bg-emerald-950/25'
            : 'border-[#2C2820] bg-[#121210]'
        }`}
      >
        <div className="flex items-start gap-3">
          <span
            className={`mt-1 h-3 w-3 rounded-full shrink-0 ${
              barber.isAvailable
                ? 'bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.9)] animate-pulse'
                : 'bg-[#6E685C]'
            }`}
            aria-hidden="true"
          />
          <div>
            <p className="text-sm font-bold text-[#F5F2EB]">
              {barber.isAvailable
                ? 'Barbería abierta · Disponible ahora'
                : 'Barbería cerrada · No disponible'}
            </p>
            <p className="mt-0.5 text-xs text-[#C8C2B6]">
              {barber.isAvailable
                ? `Los usuarios ya te ven conectado en vivo.${
                    barber.availabilityUpdatedAt ? ` · Actualizado: ${barber.availabilityUpdatedAt}` : ''
                  }`
                : 'Pulsa el botón cuando llegues a tu estación para que los usuarios vean que estás conectado.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onToggleAvailability(barber.id, !barber.isAvailable)}
          className={`min-h-[44px] px-5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
            barber.isAvailable
              ? 'border border-red-400/45 bg-[#0A0A0A] text-red-200 hover:bg-red-950/40'
              : 'bg-emerald-500 text-[#041A0F] hover:bg-emerald-400 shadow-lg'
          }`}
        >
          {barber.isAvailable ? 'Marcar cerrada / ocupado' : '¡Estoy disponible / Abrir barbería!'}
        </button>
      </div>

      {/* Tab switcher: Agenda vs Perfil & Catálogo */}
      <div className="mt-5 inline-flex items-center gap-1 rounded-xl border border-[#26231D] bg-[#121210] p-1">
        <button
          type="button"
          onClick={() => setActiveTab('agenda')}
          className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'agenda'
              ? 'bg-[#D4AF37] text-[#0A0A0A]'
              : 'text-[#A8A297] hover:text-[#F5F2EB]'
          }`}
        >
          Agenda del día
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('perfil')}
          className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'perfil'
              ? 'bg-[#D4AF37] text-[#0A0A0A]'
              : 'text-[#A8A297] hover:text-[#F5F2EB]'
          }`}
        >
          Mi perfil y catálogo ({(barber.catalogPhotos ?? []).length})
        </button>
      </div>

      {activeTab === 'perfil' ? (
        <div className="mt-6">
          <BarberCatalogEditor
            barber={barber}
            onUpdateProfile={onUpdateProfile}
            onToggleAvailability={onToggleAvailability}
          />
        </div>
      ) : (
        <>
      {/* Booking Alert Notifications for the Barber */}
      {myBookingAlerts.length > 0 && (
        <div className="mt-6 rounded-2xl border border-[#D4AF37]/45 bg-[#121210] p-5">
          <div className="flex items-center gap-2 mb-3">
            <Bell className="w-4 h-4 text-[#D4AF37]" />
            <h2 className="font-display text-xl text-[#F5F2EB]">
              Alertas de reservas {unreadAlerts > 0 ? `(${unreadAlerts} nuevas)` : ''}
            </h2>
          </div>
          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {myBookingAlerts.slice(0, 8).map((alert) => {
              const cleanPhone = (alert.clientPhone || '').replace(/\D/g, '');
              const waPhone = cleanPhone.startsWith('57')
                ? cleanPhone
                : cleanPhone.length === 10
                  ? `57${cleanPhone}`
                  : cleanPhone;
              const linkedApt = alert.appointmentId
                ? appointments.find((a) => a.id === alert.appointmentId)
                : undefined;
              const needsBarberConfirm =
                linkedApt && linkedApt.status === 'confirmed' && !linkedApt.barberConfirmed;
              return (
                <div
                  key={alert.id}
                  className={`rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    alert.read
                      ? 'border-[#26231D] bg-[#0D0C0A]'
                      : 'border-[#D4AF37]/50 bg-[#1B170E]'
                  }`}
                >
                  <div className="min-w-0 text-xs">
                    <p className="font-semibold text-[#F5F2EB]">
                      {alert.title} · {alert.clientName || 'Cliente'}
                      {!alert.read && (
                        <span className="ml-2 text-[10px] text-[#D4AF37] uppercase">Nueva</span>
                      )}
                    </p>
                    <p className="mt-0.5 text-[#D4AF37] font-mono tabular-nums">
                      {alert.timeLabel || alert.createdAt} · {alert.serviceName || 'Servicio'}
                    </p>
                    <p className="mt-0.5 text-[#C8C2B6]">
                      {alert.clientPhone ? `WhatsApp: ${alert.clientPhone}` : ''}
                      {alert.paymentMethod
                        ? `${alert.clientPhone ? ' · ' : ''}Pago al terminar: ${getClientPaymentLabel(alert.paymentMethod)}`
                        : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {needsBarberConfirm && (
                      <button
                        type="button"
                        onClick={() => {
                          onConfirmAppointment(linkedApt.id);
                          if (!alert.read) onMarkNotificationRead(alert.id);
                        }}
                        className="min-h-[32px] inline-flex items-center gap-1 px-3 rounded-lg bg-[#D4AF37] text-[#0A0A0A] text-[11px] font-bold hover:bg-[#E2C258] cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Confirmar cita</span>
                      </button>
                    )}
                    {waPhone && (
                      <a
                        href={`https://wa.me/${waPhone}?text=${encodeURIComponent(
                          `Hola ${alert.clientName || ''}, confirmo tu cita en ${barber.shopName} para ${alert.timeLabel || ''}.`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[32px] inline-flex items-center gap-1.5 px-3 rounded-lg bg-[#25D366] text-[#06180D] text-[11px] font-semibold"
                      >
                        <WhatsAppIcon className="w-3.5 h-3.5" />
                        <span>Escribir</span>
                      </a>
                    )}
                    {!alert.read && (
                      <button
                        type="button"
                        onClick={() => onMarkNotificationRead(alert.id)}
                        className="min-h-[32px] px-2.5 rounded-lg border border-[#2C2820] text-[11px] text-[#C8C2B6] hover:border-[#D4AF37] cursor-pointer"
                      >
                        Leída
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Daily KPIs */}
      <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#26231D] bg-[#121210] p-4">
          <p className="text-xs text-[#8F897D]">Citas del día</p>
          <p className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[#F5F2EB]">
            {myAppointments.filter((a) => a.status !== 'cancelled').length}
          </p>
        </div>
        <div className="rounded-2xl border border-[#26231D] bg-[#121210] p-4">
          <p className="text-xs text-[#8F897D]">Pendientes</p>
          <p className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[#D4AF37]">
            {confirmedCount}
          </p>
        </div>
        <div className="rounded-2xl border border-[#26231D] bg-[#121210] p-4">
          <p className="text-xs text-[#8F897D]">Atendidas</p>
          <p className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[#F5F2EB]">
            {attendedCount}
          </p>
        </div>
        <div className="rounded-2xl border border-[#26231D] bg-[#121210] p-4">
          <p className="text-xs text-[#8F897D]">Proyección del día</p>
          <p className="mt-1 font-mono tabular-nums text-xl font-semibold text-[#D4AF37]">
            {formatCOP(revenueCop)}
          </p>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Agenda list */}
        <div className="lg:col-span-8">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="font-display text-2xl font-semibold text-[#F5F2EB]">
              Turnos programados
            </h2>
            <button
              type="button"
              onClick={() => setShowBlockForm((v) => !v)}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl border border-[#D4AF37]/45 text-xs font-medium text-[#D4AF37] hover:bg-[#1C1811] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Bloquear bloque</span>
            </button>
          </div>

          {showBlockForm && (
            <form
              onSubmit={handleManualBlock}
              className="mb-5 rounded-2xl border border-[#D4AF37]/35 bg-[#17150F] p-4 space-y-3"
            >
              <p className="text-xs font-medium text-[#D4AF37]">
                Reservar descanso o cliente walk-in (30 min)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={blockReason}
                  onChange={(e) => setBlockReason(e.target.value)}
                  placeholder="Motivo del bloqueo"
                  className="min-h-[42px] rounded-xl border border-[#2C2820] bg-[#0A0A0A] px-3 text-xs text-[#F5F2EB]"
                />
                <select
                  value={blockStartMin}
                  onChange={(e) => setBlockStartMin(Number(e.target.value))}
                  className="min-h-[42px] rounded-xl border border-[#2C2820] bg-[#0A0A0A] px-3 text-xs font-mono text-[#F5F2EB]"
                >
                  {availableForBlock.map((s) => (
                    <option key={s.startMin} value={s.startMin}>
                      {formatMinutes(s.startMin)} – {formatMinutes(s.endMin)}
                    </option>
                  ))}
                </select>
              </div>
              {blockError && <p className="text-xs text-red-300">{blockError}</p>}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowBlockForm(false)}
                  className="min-h-[38px] px-3 rounded-lg text-xs text-[#A8A297] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={availableForBlock.length === 0}
                  className="min-h-[38px] px-4 rounded-lg bg-[#D4AF37] text-[#0A0A0A] text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  {availableForBlock.length === 0 ? 'Sin bloques libres' : 'Bloquear horario'}
                </button>
              </div>
            </form>
          )}

          {myAppointments.length === 0 ? (
            <div className="rounded-2xl border border-[#26231D] bg-[#121210] p-8 text-center">
              <Calendar className="w-7 h-7 text-[#D4AF37] mx-auto" />
              <p className="mt-3 font-display text-2xl text-[#F5F2EB]">
                Agenda libre para esta fecha
              </p>
              <p className="mt-1 text-xs text-[#A8A297]">
                Todas las horas entre 09:00 y 19:00 están disponibles para reservas.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {myAppointments.map((apt) => (
                <div
                  key={apt.id}
                  className="rounded-2xl border border-[#26231D] bg-[#121210] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#D4AF37] font-mono tabular-nums">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Clock className="w-3.5 h-3.5" />
                        {formatMinutes(apt.startMin)}–{formatMinutes(apt.endMin)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{apt.code}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#C8C2B6]">
                        {apt.status === 'confirmed'
                          ? 'Pendiente'
                          : apt.status === 'attended'
                            ? 'Atendida'
                            : apt.status === 'blocked'
                              ? 'Bloqueado'
                              : 'Cancelada (libre)'}
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-xl font-semibold text-[#F5F2EB]">
                      {apt.clientName}
                    </h3>
                    <p className="text-xs text-[#A8A297]">
                      {apt.serviceName} · {apt.durationMin} min
                      {apt.priceCop > 0 ? ` · ${formatCOP(apt.priceCop)}` : ''}
                      {apt.clientPhone ? ` · ${apt.clientPhone}` : ''}
                    </p>
                    {apt.status !== 'blocked' && (
                      <p className="mt-1 text-[11px] text-[#D4AF37]">
                        Pago al terminar: {getClientPaymentLabel(apt.paymentMethod)}
                      </p>
                    )}
                    {apt.status === 'confirmed' && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
                        <span className={apt.clientConfirmed !== false ? 'text-emerald-300' : 'text-[#A8A297]'}>
                          Cliente: {apt.clientConfirmed !== false ? 'Confirmó' : 'Por confirmar'}
                        </span>
                        <span className={apt.barberConfirmed ? 'text-emerald-300' : 'text-amber-300'}>
                          Tú: {apt.barberConfirmed ? 'Confirmada' : 'Pendiente por confirmar'}
                        </span>
                        {apt.clientConfirmed !== false && apt.barberConfirmed && (
                          <span className="font-semibold text-[#D4AF37]">
                            · Confirmada por ambos
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {apt.status !== 'cancelled' && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {apt.status === 'confirmed' && !apt.barberConfirmed && (
                        <button
                          type="button"
                          onClick={() => onConfirmAppointment(apt.id)}
                          className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-[#D4AF37] text-[#0A0A0A] text-xs font-bold hover:bg-[#E2C258] transition-colors cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Confirmar cita</span>
                        </button>
                      )}
                      {apt.status === 'confirmed' && apt.barberConfirmed && (
                        <button
                          type="button"
                          onClick={() => onUpdateStatus(apt.id, 'attended')}
                          className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-[#D4AF37] text-[#0A0A0A] text-xs font-semibold hover:bg-[#E2C258] transition-colors cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Atendida</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onUpdateStatus(apt.id, 'cancelled')}
                        className="min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-xl border border-red-500/35 text-xs text-red-300 hover:bg-red-950/40 transition-colors cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Liberar</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Subscription summary */}
        <div className="lg:col-span-4">
          <div className="rounded-2xl border border-[#D4AF37]/35 bg-[#121210] p-5">
            <p className="text-xs font-medium text-[#D4AF37]">Tu plan activo</p>
            <h3 className="mt-1 font-display text-2xl font-semibold text-[#F5F2EB]">
              {currentPlan.name}
            </h3>
            <p className="mt-1 font-mono tabular-nums text-sm text-[#D4AF37]">
              {launchPhase === 'fase1'
                ? 'Hoy: $0 COP (Fase Fundadores)'
                : currentPlan.priceDisplay}
            </p>
            {launchPhase === 'fase1' && (
              <p className="mt-0.5 text-[11px] text-[#C8C2B6]">
                Valor futuro: {currentPlan.priceDisplay}
              </p>
            )}
            <p className="mt-2 text-xs text-[#A8A297]">
              Estado:{' '}
              <strong className="text-[#E5E0D5]">
                {barber.planStatus === 'active'
                  ? 'Activo'
                  : barber.planStatus === 'paused'
                    ? 'Pausado'
                    : 'Cancelación fin de ciclo'}
              </strong>
              {' · '}Corte: {barber.nextBillingDate}
            </p>
            {barber.founderBenefit && (
              <p className="mt-2 text-xs text-[#F3E3B3]">
                Conservas Beneficio Fundadores (20%–30% dcto primeros meses).
              </p>
            )}

            <div className="mt-4 pt-4 border-t border-[#26231D]">
              <label className="block text-xs text-[#A8A297] mb-1.5">
                Cambiar tramo (siguiente ciclo)
              </label>
              <select
                value={barber.planId}
                onChange={(e) => {
                  const nextPlan = e.target.value as PlanId;
                  const nextStatus =
                    launchPhase === 'fase1' || nextPlan === 'inicio'
                      ? 'active'
                      : 'pending_payment';
                  onUpdatePlan(barber.id, nextPlan, nextStatus);
                }}
                className="w-full min-h-[42px] rounded-xl border border-[#2C2820] bg-[#0A0A0A] px-3 text-xs text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
              >
                {PLAN_TIERS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {launchPhase === 'fase1' ? '$0 hoy' : p.priceDisplay}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() =>
                  onUpdatePlan(
                    barber.id,
                    barber.planId,
                    barber.planStatus === 'paused' ? 'active' : 'paused'
                  )
                }
                className="mt-3 w-full min-h-[40px] rounded-xl border border-[#2C2820] text-xs text-[#C8C2B6] hover:border-[#D4AF37] transition-colors cursor-pointer"
              >
                {barber.planStatus === 'paused' ? 'Reactivar plan' : 'Pausar sin ataduras'}
              </button>
            </div>
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  );
};
