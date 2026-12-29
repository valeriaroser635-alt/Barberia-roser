import React, { useState } from 'react';
import { Bell, Calendar, Check, Clock, ExternalLink, LogOut, MapPin, Scissors } from 'lucide-react';
import {
  formatCOP,
  formatMinutes,
  getClientPaymentLabel,
  MEDELLIN_SECTORS,
} from '../data/atelierData';
import { Appointment, ClientAccount, OwnerNotification } from '../types';
import { QRCodeSVG } from './QRCodeSVG';

interface ClientAccountViewProps {
  client: ClientAccount;
  appointments: Appointment[];
  notifications?: OwnerNotification[];
  onMarkNotificationRead?: (id: string) => void;
  onConfirmAppointment: (id: string) => void;
  onCancelAppointment: (id: string) => void;
  onUpdateSector: (clientId: string, sector: string) => void;
  onUpdateProfile?: (clientId: string, patch: { name?: string; phone?: string; sector?: string }) => void;
  onGoBook: () => void;
  onLogout: () => void;
}

export const ClientAccountView: React.FC<ClientAccountViewProps> = ({
  client,
  appointments,
  notifications = [],
  onMarkNotificationRead,
  onConfirmAppointment,
  onCancelAppointment,
  onUpdateSector,
  onUpdateProfile,
  onGoBook,
  onLogout,
}) => {
  const [phoneInput, setPhoneInput] = useState(client.phone);
  const [phoneSaved, setPhoneSaved] = useState(false);
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );

  const handleEnableReminders = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const result = await Notification.requestPermission();
      setNotifPerm(result);
    } catch {}
  };

  const normalizedPhone = client.phone.replace(/\s+/g, '');
  const myAppointments = appointments
    .filter(
      (a) =>
        (Boolean(client.ownerUid) && a.clientId === client.ownerUid) ||
        a.clientId === client.id ||
        (normalizedPhone.length > 0 && a.clientPhone.replace(/\s+/g, '') === normalizedPhone)
    )
    .sort((a, b) => (a.date + formatMinutes(a.startMin)).localeCompare(b.date + formatMinutes(b.startMin)));

  const statusText: Record<Appointment['status'], string> = {
    confirmed: 'Confirmada',
    attended: 'Atendida',
    cancelled: 'Cancelada',
    blocked: 'Bloqueada',
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#26231D] pb-6">
        <div>
          <p className="text-xs font-medium text-[#D4AF37]">
            Cuenta de Usuario · {client.sector}, Medellín
          </p>
          <h1 className="mt-1 font-display text-4xl font-semibold text-[#F5F2EB]">
            Hola, {client.name}
          </h1>
          <p className="mt-1 text-xs text-[#A8A297]">
            {client.email}
            {client.phone ? ` · ${client.phone}` : ' · Sin WhatsApp registrado'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onGoBook}
            className="min-h-[44px] px-4 rounded-xl bg-[#D4AF37] text-[#0A0A0A] text-xs font-semibold hover:bg-[#E2C258] transition-colors cursor-pointer"
          >
            Nueva reserva
          </button>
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

      {/* Preferred neighborhood & 10-min reminder opt-in */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-[#A8A297] inline-flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#D4AF37]" />
            Sector preferido en Medellín:
          </span>
          <select
            value={client.sector}
            onChange={(e) => onUpdateSector(client.id, e.target.value)}
            className="min-h-[40px] rounded-xl border border-[#2C2820] bg-[#121210] px-3 text-xs text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
          >
            {MEDELLIN_SECTORS.map((s) => (
              <option key={s.id} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        {notifPerm === 'granted' ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D4AF37]">
            <Bell className="w-3.5 h-3.5" />
            Recordatorios activos (10 min antes)
          </span>
        ) : notifPerm !== 'unsupported' ? (
          <button
            type="button"
            onClick={handleEnableReminders}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-xl border border-[#D4AF37]/45 bg-[#121210] text-xs font-medium text-[#F3E3B3] hover:bg-[#D4AF37] hover:text-[#0A0A0A] transition-colors cursor-pointer"
          >
            <Bell className="w-3.5 h-3.5" />
            <span>Activar recordatorio 10 min antes</span>
          </button>
        ) : null}
      </div>

      {/* Quick WhatsApp input for clients who signed in via Google without phone */}
      {onUpdateProfile && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onUpdateProfile(client.id, { phone: phoneInput });
            setPhoneSaved(true);
            window.setTimeout(() => setPhoneSaved(false), 1800);
          }}
          className="mt-4 flex flex-wrap items-center gap-2.5 text-xs"
        >
          <input
            type="tel"
            value={phoneInput}
            onChange={(e) => setPhoneInput(e.target.value)}
            placeholder="Tu WhatsApp (Ej: 300 123 4567)"
            className="min-h-[40px] flex-1 min-w-[200px] max-w-xs rounded-xl border border-[#2C2820] bg-[#121210] px-3 text-xs text-[#F5F2EB] placeholder:text-[#6E685C] focus:border-[#D4AF37] focus:outline-none"
          />
          <button
            type="submit"
            className="min-h-[40px] px-4 rounded-xl border border-[#D4AF37]/45 bg-[#121210] text-xs font-medium text-[#F3E3B3] hover:bg-[#D4AF37] hover:text-[#0A0A0A] transition-colors cursor-pointer"
          >
            {phoneSaved ? 'Guardado' : 'Guardar WhatsApp'}
          </button>
        </form>
      )}

      {/* Live confirmations from barbers */}
      {notifications.filter((n) => n.type === 'appointment_confirmed' && n.clientUid === client.ownerUid).length > 0 && (
        <div className="mt-6 rounded-2xl border border-[#D4AF37]/40 bg-[#121210] p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF37]">
            <Bell className="w-4 h-4" />
            <span>Confirmaciones de tus barberos</span>
          </div>
          {notifications
            .filter((n) => n.type === 'appointment_confirmed' && n.clientUid === client.ownerUid)
            .slice(0, 5)
            .map((n) => (
              <div
                key={n.id}
                className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs ${
                  n.read ? 'border-[#26231D] bg-[#0D0C0A]' : 'border-[#D4AF37]/45 bg-[#1B170E]'
                }`}
              >
                <div>
                  <p className="font-semibold text-[#F5F2EB]">{n.title}</p>
                  <p className="text-[#C8C2B6]">{n.message}</p>
                </div>
                {!n.read && onMarkNotificationRead && (
                  <button
                    type="button"
                    onClick={() => onMarkNotificationRead(n.id)}
                    className="min-h-[30px] px-2.5 rounded-lg border border-[#2C2820] text-[11px] text-[#C8C2B6] hover:border-[#D4AF37] shrink-0 cursor-pointer"
                  >
                    Leída
                  </button>
                )}
              </div>
            ))}
        </div>
      )}

      {/* My VIP Passes */}
      <div className="mt-8">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F5F2EB]">
          Mis Pases VIP y reservas
        </h2>

        {myAppointments.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-[#26231D] bg-[#121210] p-8 text-center">
            <p className="font-display text-2xl text-[#F5F2EB]">Aún no tienes citas reservadas</p>
            <p className="mt-2 text-xs text-[#A8A297]">
              Encuentra una barbería cercana en Medellín y emite tu primer Pase VIP sin cruces de horario.
            </p>
            <button
              type="button"
              onClick={onGoBook}
              className="mt-5 min-h-[44px] px-6 rounded-xl bg-[#D4AF37] text-[#0A0A0A] text-xs font-semibold hover:bg-[#E2C258] transition-colors cursor-pointer"
            >
              Reservar ahora
            </button>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-5">
            {myAppointments.map((apt) => (
              <div
                key={apt.id}
                className="rounded-2xl border border-[#2C2820] bg-[#121210] p-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-mono text-xs text-[#D4AF37]">
                      {apt.code} · {statusText[apt.status]}
                    </p>
                    <h3 className="mt-1 font-display text-2xl font-semibold text-[#F5F2EB]">
                      {apt.serviceName}
                    </h3>
                    <p className="mt-1 text-xs text-[#A8A297]">{apt.shopName}</p>
                  </div>
                  <QRCodeSVG value={apt.code} size={64} />
                </div>

                <div className="mt-4 pt-3 border-t border-[#26231D] flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#C8C2B6]">
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                    <Calendar className="w-3.5 h-3.5 text-[#D4AF37]" />
                    {apt.date}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-[#D4AF37]" />
                    {formatMinutes(apt.startMin)}–{formatMinutes(apt.endMin)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Scissors className="w-3.5 h-3.5 text-[#D4AF37]" />
                    {apt.barberName}
                  </span>
                </div>

                {apt.status === 'confirmed' && (
                  <div className="mt-2.5 space-y-1 text-[11px]">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className={apt.clientConfirmed !== false ? 'text-emerald-300' : 'text-amber-300'}>
                        Tú: {apt.clientConfirmed !== false ? 'Confirmada' : 'Por confirmar'}
                      </span>
                      <span className={apt.barberConfirmed ? 'text-emerald-300' : 'text-amber-300'}>
                        Barbero: {apt.barberConfirmed ? 'Confirmada' : 'Esperando confirmación'}
                      </span>
                    </div>
                    {apt.clientConfirmed !== false && apt.barberConfirmed ? (
                      <p className="font-semibold text-[#D4AF37]">
                        Cita confirmada por ambos · Aviso automático 10 min antes (con la app abierta).
                      </p>
                    ) : (
                      <p className="text-[#A8A297]">
                        Aviso automático 10 min antes de tu turno (con la app abierta).
                      </p>
                    )}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="font-mono tabular-nums text-sm font-semibold text-[#D4AF37]">
                      {formatCOP(apt.priceCop)}
                    </span>
                    <p className="text-[11px] text-[#C8C2B6]">
                      Pago al finalizar: <strong className="text-[#F3E3B3]">{getClientPaymentLabel(apt.paymentMethod)}</strong>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {apt.status === 'confirmed' && apt.clientConfirmed === false && (
                      <button
                        type="button"
                        onClick={() => onConfirmAppointment(apt.id)}
                        className="min-h-[38px] inline-flex items-center gap-1 px-3 rounded-lg bg-[#D4AF37] text-[#0A0A0A] text-xs font-bold hover:bg-[#E2C258] transition-colors cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Confirmar asistencia</span>
                      </button>
                    )}
                    {apt.shopMapsURI && (
                      <a
                        href={apt.shopMapsURI}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[38px] inline-flex items-center gap-1 rounded-lg border border-[#2C2820] px-3 text-xs text-[#E5E0D5] hover:border-[#D4AF37]"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Mapa</span>
                      </a>
                    )}
                    {apt.status === 'confirmed' && (
                      <button
                        type="button"
                        onClick={() => onCancelAppointment(apt.id)}
                        className="min-h-[38px] px-3 rounded-lg border border-red-500/35 text-xs text-red-300 hover:bg-red-950/40 transition-colors cursor-pointer"
                      >
                        Cancelar
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
