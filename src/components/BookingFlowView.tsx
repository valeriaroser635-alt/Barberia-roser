import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  ExternalLink,
  MapPin,
  Printer,
  Scissors,
  ShieldCheck,
} from 'lucide-react';
import {
  CLIENT_PAYMENT_OPTIONS,
  computeSlotsForBarber,
  DEFAULT_ACCEPTED_PAYMENTS,
  formatCOP,
  formatMinutes,
  getClientPaymentLabel,
  getNextDays,
  getTodayISO,
  SERVICES,
} from '../data/atelierData';
import {
  Appointment,
  BarberAccount,
  Barbershop,
  ClientPaymentMethod,
  SessionAccount,
} from '../types';
import { BarberProfileModal } from './BarberProfileModal';
import { QRCodeSVG } from './QRCodeSVG';

interface BookingFlowViewProps {
  selectedShop: Barbershop | null;
  barbers: BarberAccount[];
  appointments: Appointment[];
  session: SessionAccount | null;
  onChangeShopClick: () => void;
  onCreateAppointment: (payload: {
    shopId: string;
    shopName: string;
    shopAddress: string;
    shopMapsURI?: string;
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
    paymentMethod?: ClientPaymentMethod;
    clientId?: string;
  }) => Promise<{ ok: boolean; error?: string; appointment?: Appointment }>;
  onCancelAppointment: (id: string) => void;
  onPromptRegisterClient: () => void;
}

const STEP_LABELS = ['Barbero', 'Servicio', 'Fecha y hora', 'Pase VIP'];

export const BookingFlowView: React.FC<BookingFlowViewProps> = ({
  selectedShop,
  barbers,
  appointments,
  session,
  onChangeShopClick,
  onCreateAppointment,
  onCancelAppointment,
  onPromptRegisterClient,
}) => {
  const [step, setStep] = useState<number>(1);
  const [barberId, setBarberId] = useState<string>(barbers[0]?.id || '');
  const [serviceId, setServiceId] = useState<string>(SERVICES[0].id);
  const [date, setDate] = useState<string>(getTodayISO());
  const [startMin, setStartMin] = useState<number | null>(null);
  const [clientName, setClientName] = useState<string>(
    session?.role === 'client' ? session.name : ''
  );
  const [clientPhone, setClientPhone] = useState<string>(
    session?.role === 'client' ? session.phone : ''
  );
  const [paymentMethod, setPaymentMethod] = useState<ClientPaymentMethod>('efectivo');
  const [error, setError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [issuedPass, setIssuedPass] = useState<Appointment | null>(null);
  const [viewingBarber, setViewingBarber] = useState<BarberAccount | null>(null);

  const days = useMemo(() => getNextDays(7), []);

  // Auto-select the matching barber when coming from a shop card or once barbers load from cloud
  useEffect(() => {
    if (selectedShop?.id?.startsWith('atelier-barber-')) {
      const targetId = selectedShop.id.replace('atelier-barber-', '');
      if (barbers.some((b) => b.id === targetId)) {
        setBarberId(targetId);
        return;
      }
    }
    if ((!barberId || !barbers.some((b) => b.id === barberId)) && barbers.length > 0) {
      setBarberId(barbers[0].id);
    }
  }, [barbers, barberId, selectedShop]);

  // Prefill client name and phone once session loads asynchronously
  useEffect(() => {
    if (session?.role === 'client') {
      setClientName((prev) => prev || session.name);
      setClientPhone((prev) => prev || session.phone);
    }
  }, [session]);
  const selectedBarber = barbers.find((b) => b.id === barberId) ?? barbers[0];
  const acceptedPayments =
    selectedBarber?.acceptedPaymentMethods && selectedBarber.acceptedPaymentMethods.length > 0
      ? selectedBarber.acceptedPaymentMethods
      : DEFAULT_ACCEPTED_PAYMENTS;

  useEffect(() => {
    if (!acceptedPayments.includes(paymentMethod)) {
      setPaymentMethod(acceptedPayments[0]);
    }
  }, [acceptedPayments, paymentMethod]);

  const availableServices =
    selectedBarber?.customServices && selectedBarber.customServices.length > 0
      ? selectedBarber.customServices
      : SERVICES;
  const selectedService =
    availableServices.find((s) => s.id === serviceId) ?? availableServices[0] ?? SERVICES[0];

  const effectiveShop: Barbershop = selectedShop ?? {
    id: selectedBarber?.shopId || 'atelier-poblado',
    name: selectedBarber?.shopName || 'Red Roser · Medellín',
    address:
      selectedBarber?.shopAddress ||
      `${selectedBarber?.sector || 'El Poblado'}, Medellín, Antioquia`,
    lat: selectedBarber?.shopLat ?? 6.2088,
    lng: selectedBarber?.shopLng ?? -75.5681,
    googleMapsURI: selectedBarber?.shopMapsURI,
    source: 'atelier_hub',
  };

  const slots = useMemo(() => {
    if (!selectedBarber) return [];
    return computeSlotsForBarber(
      selectedBarber.id,
      date,
      selectedService.durationMin,
      appointments
    );
  }, [selectedBarber, date, selectedService.durationMin, appointments]);

  const openCount = slots.filter((s) => s.available).length;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!selectedBarber || startMin === null) {
      setError('Selecciona un bloque horario libre.');
      return;
    }
    const finalName = session?.role === 'client' ? clientName || session.name : clientName;
    const finalPhone = session?.role === 'client' ? clientPhone || session.phone : clientPhone;
    if (!finalName.trim() || !finalPhone.trim()) {
      setError('Ingresa tu nombre y WhatsApp para emitir el Pase VIP.');
      return;
    }

    if (submitting) return;
    setSubmitting(true);
    const res = await onCreateAppointment({
      shopId: effectiveShop.id,
      shopName: effectiveShop.name,
      shopAddress: effectiveShop.address,
      shopMapsURI: effectiveShop.googleMapsURI,
      barberId: selectedBarber.id,
      barberName: selectedBarber.name,
      stationLabel: selectedBarber.stationLabel,
      serviceId: selectedService.id,
      serviceName: selectedService.name,
      durationMin: selectedService.durationMin,
      priceCop: selectedService.priceCop,
      date,
      startMin,
      clientName: finalName,
      clientPhone: finalPhone,
      paymentMethod,
      clientId: session?.role === 'client' ? session.id : undefined,
    });
    setSubmitting(false);

    if (!res.ok || !res.appointment) {
      setError(res.error || 'No se pudo confirmar el turno.');
      return;
    }
    setIssuedPass(res.appointment);
    setStep(4);
  };

  const resetFlow = () => {
    setIssuedPass(null);
    setStartMin(null);
    setError('');
    setStep(1);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 animate-fade-up">
      {/* Top context bar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#26231D] pb-6">
        <div>
          <p className="text-xs font-medium text-[#D4AF37]">
            Reserva en 4 pasos · Bloqueo estricto anti-choques
          </p>
          <h1 className="mt-1.5 font-display text-4xl sm:text-5xl font-semibold text-[#F5F2EB]">
            Agenda tu cita en Medellín
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#A8A297]">
            <span className="inline-flex items-center gap-1 text-[#E5E0D5]">
              <MapPin className="w-3.5 h-3.5 text-[#D4AF37]" />
              {effectiveShop.name}
            </span>
            <span aria-hidden="true">·</span>
            <span>{effectiveShop.address}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onChangeShopClick}
          className="min-h-[42px] px-4 rounded-xl border border-[#2C2820] bg-[#121210] text-xs font-medium text-[#D4AF37] hover:border-[#D4AF37] transition-colors whitespace-nowrap shrink-0 cursor-pointer no-print"
        >
          Cambiar barbería
        </button>
      </div>

      {/* Lateral 4-step indicator */}
      <div className="mt-6 grid grid-cols-4 gap-2 no-print">
        {STEP_LABELS.map((label, index) => {
          const num = index + 1;
          const active = step === num;
          const completed = step > num;
          return (
            <button
              key={label}
              type="button"
              disabled={num === 4 && !issuedPass}
              onClick={() => {
                if (num < 4 || issuedPass) setStep(num);
              }}
              className={`min-h-[48px] flex flex-col sm:flex-row sm:items-center justify-center sm:justify-start gap-1 sm:gap-2 rounded-xl border px-2 sm:px-3.5 py-2 text-left transition-colors ${
                active
                  ? 'border-[#D4AF37] bg-[#D4AF37]/12 text-[#F3E3B3]'
                  : completed
                    ? 'border-[#2C2820] bg-[#141310] text-[#E5E0D5] hover:border-[#D4AF37]/50 cursor-pointer'
                    : 'border-[#1E1C17] bg-[#0E0D0B] text-[#6E685C]'
              }`}
            >
              <span className="font-mono text-xs tabular-nums text-[#D4AF37]">
                {completed ? <Check className="w-3.5 h-3.5 inline" /> : `0${num}`}
              </span>
              <span className="text-[11px] sm:text-xs font-medium truncate">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Step Content */}
      <div className="mt-8" key={step}>
        {/* STEP 1: MASTER BARBER */}
        {step === 1 && (
          <div className="animate-slide-step">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F5F2EB]">
              1. Elige tu maestro barbero
            </h2>
            <p className="mt-1 text-sm text-[#A8A297]">
              Cada estación mantiene su agenda independiente sin cruces de horario.
            </p>

            <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {barbers.map((barber) => {
                const isSelected = selectedBarber?.id === barber.id;
                const freeToday = computeSlotsForBarber(
                  barber.id,
                  getTodayISO(),
                  30,
                  appointments
                ).filter((s) => s.available).length;
                return (
                  <div
                    key={barber.id}
                    onClick={() => {
                      setBarberId(barber.id);
                      setStartMin(null);
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setBarberId(barber.id);
                        setStartMin(null);
                      }
                    }}
                    className={`text-left rounded-2xl border p-5 transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'border-[#D4AF37] bg-[#171510]'
                        : 'border-[#26231D] bg-[#121210] hover:border-[#D4AF37]/45'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-mono text-[#D4AF37]">
                            {barber.stationLabel} · {barber.sector}
                          </p>
                          <h3 className="mt-1 font-display text-xl font-normal text-[#F5F2EB]">
                            {barber.name}
                          </h3>
                        </div>
                        {isSelected && (
                          <Check className="w-5 h-5 text-[#D4AF37] shrink-0 mt-1" />
                        )}
                      </div>
                      <p className="mt-2 text-xs text-[#A8A297] leading-relaxed">
                        {barber.specialty}
                      </p>
                      <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold">
                        <span
                          className={`h-2 w-2 rounded-full shrink-0 ${
                            barber.isAvailable ? 'bg-emerald-400 animate-pulse' : 'bg-[#6E685C]'
                          }`}
                          aria-hidden="true"
                        />
                        <span className={barber.isAvailable ? 'text-emerald-300' : 'text-[#8F897D]'}>
                          {barber.isAvailable ? 'Disponible ahora · Abierta' : 'Cerrada / No disponible'}
                        </span>
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-[#26231D] space-y-2.5">
                      <div className="flex items-center justify-between text-xs text-[#C8C2B6]">
                        <span>{barber.experienceYears} años exp.</span>
                        <span className="font-mono tabular-nums text-[#D4AF37]">
                          {freeToday} libres hoy
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setViewingBarber(barber);
                        }}
                        className="w-full min-h-[36px] rounded-lg border border-[#D4AF37]/40 text-[11px] font-semibold text-[#F3E3B3] hover:bg-[#D4AF37] hover:text-[#0A0A0A] transition-colors cursor-pointer"
                      >
                        Ver perfil y catálogo ({(barber.catalogPhotos ?? []).length} fotos)
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {barbers.length === 0 && (
              <div className="mt-5 rounded-2xl border border-[#D4AF37]/35 bg-[#121210] p-6 text-center text-xs text-[#C8C2B6]">
                Aún no hay barberos registrados en vivo en la nube. Apenas un barbero cree su cuenta y esté activo, aparecerá aquí al instante.
              </div>
            )}

            <div className="mt-8 flex justify-end">
              <button
                type="button"
                disabled={!selectedBarber}
                onClick={() => setStep(2)}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-xl bg-[#D4AF37] text-[#0A0A0A] text-sm font-semibold hover:bg-[#E2C258] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <span>Elegir servicio</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: SERVICE */}
        {step === 2 && (
          <div className="animate-slide-step">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F5F2EB]">
              2. Selecciona tu servicio
            </h2>
            <p className="mt-1 text-sm text-[#A8A297]">
              Tarifas claras en pesos colombianos (COP) y duración exacta para proteger el bloque horario.
            </p>

            <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
              {availableServices.map((svc) => {
                const isSelected = selectedService.id === svc.id;
                return (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => {
                      setServiceId(svc.id);
                      setStartMin(null);
                    }}
                    className={`text-left rounded-2xl border p-5 transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#D4AF37] bg-[#171510]'
                        : 'border-[#26231D] bg-[#121210] hover:border-[#D4AF37]/45'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs text-[#A8A297]">
                          {svc.category} · <span className="font-mono tabular-nums">{svc.durationMin} min</span>
                        </p>
                        <h3 className="mt-1 font-display text-2xl font-semibold text-[#F5F2EB]">
                          {svc.name}
                        </h3>
                      </div>
                      <span className="font-mono tabular-nums text-sm font-semibold text-[#D4AF37] whitespace-nowrap shrink-0">
                        {formatCOP(svc.priceCop)}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-[#A8A297] leading-relaxed">
                      {svc.description}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="mt-8 flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 rounded-xl border border-[#2C2820] text-sm text-[#E5E0D5] hover:border-[#D4AF37] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Atrás</span>
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-xl bg-[#D4AF37] text-[#0A0A0A] text-sm font-semibold hover:bg-[#E2C258] transition-colors cursor-pointer"
              >
                <span>Elegir fecha y hora</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: DATE & STRICT ANTI-CLASH TIME */}
        {step === 3 && (
          <form onSubmit={handleConfirm} className="animate-slide-step">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F5F2EB]">
              3. Fecha y hora libre (09:00 a 19:00)
            </h2>
            <p className="mt-1 text-sm text-[#A8A297]">
              Bloqueo estricto activo para <strong className="text-[#F5F2EB]">{selectedBarber?.name}</strong> con servicio de{' '}
              <span className="font-mono text-[#D4AF37]">{selectedService.durationMin} min</span>.
            </p>

            {/* Horizontal date scroller */}
            <div className="mt-5 flex gap-2 overflow-x-auto pb-2">
              {days.map((d) => {
                const active = date === d.iso;
                return (
                  <button
                    key={d.iso}
                    type="button"
                    onClick={() => {
                      setDate(d.iso);
                      setStartMin(null);
                    }}
                    className={`min-w-[74px] min-h-[64px] flex flex-col items-center justify-center rounded-xl border px-3 py-2 transition-colors shrink-0 cursor-pointer ${
                      active
                        ? 'border-[#D4AF37] bg-[#D4AF37] text-[#0A0A0A]'
                        : 'border-[#26231D] bg-[#121210] text-[#E5E0D5] hover:border-[#D4AF37]/50'
                    }`}
                  >
                    <span className="text-[11px] font-medium opacity-85">{d.dayShort}</span>
                    <span className="font-mono tabular-nums text-lg font-semibold leading-tight">
                      {d.dayNum}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex items-center justify-between text-xs text-[#A8A297]">
              <span>
                Disponibles: <strong className="font-mono text-[#D4AF37]">{openCount}</strong> bloques
              </span>
              <span>Los horarios cruzados se deshabilitan automáticamente</span>
            </div>

            {/* Slots grid */}
            <div className="mt-3 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
              {slots.map((slot) => {
                const selected = startMin === slot.startMin;
                return (
                  <button
                    key={slot.startMin}
                    type="button"
                    disabled={!slot.available}
                    onClick={() => {
                      setStartMin(slot.startMin);
                      setError('');
                    }}
                    className={`min-h-[54px] flex flex-col items-center justify-center rounded-xl border px-2 py-2 font-mono tabular-nums transition-all ${
                      selected
                        ? 'border-[#F3E3B3] bg-[#D4AF37] text-[#0A0A0A] font-semibold cursor-pointer'
                        : slot.available
                          ? 'border-[#2C2820] bg-[#121210] text-[#F5F2EB] hover:border-[#D4AF37] cursor-pointer'
                          : 'border-[#1B1915] bg-[#0C0B09] text-[#565147] line-through cursor-not-allowed'
                    }`}
                  >
                    <span className="text-sm">{formatMinutes(slot.startMin)}</span>
                    {!slot.available && (
                      <span className="text-[10px] font-sans no-underline text-[#7A7263]">
                        {slot.reason === 'closing' ? 'Cierre 19:00' : 'Ocupado'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Client contact fields */}
            <div className="mt-7 rounded-2xl border border-[#26231D] bg-[#121210] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h3 className="font-display text-xl font-semibold text-[#F5F2EB]">
                  Datos para tu Pase VIP
                </h3>
                {!session && (
                  <button
                    type="button"
                    onClick={onPromptRegisterClient}
                    className="text-xs text-[#D4AF37] underline cursor-pointer"
                  >
                    ¿Crear cuenta de usuario?
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#A8A297] mb-1.5">Nombre completo</label>
                  <input
                    type="text"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Ej: David Salazar"
                    className="w-full min-h-[46px] rounded-xl border border-[#2C2820] bg-[#0A0A0A] px-3.5 text-sm text-[#F5F2EB] placeholder:text-[#6E685C] focus:border-[#D4AF37] focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A8A297] mb-1.5">WhatsApp / Celular</label>
                  <input
                    type="tel"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="300 123 4567"
                    className="w-full min-h-[46px] rounded-xl border border-[#2C2820] bg-[#0A0A0A] px-3.5 text-sm text-[#F5F2EB] placeholder:text-[#6E685C] focus:border-[#D4AF37] focus:outline-none"
                    required
                  />
                </div>
              </div>

              {/* Payment method menu (paid AFTER cut is completed) */}
              <div className="mt-5 pt-4 border-t border-[#26231D]">
                <label className="block text-xs font-semibold text-[#D4AF37] mb-2">
                  ¿Cómo vas a pagar al terminar el corte?
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {acceptedPayments.map((methodId) => {
                    const opt = CLIENT_PAYMENT_OPTIONS.find((o) => o.id === methodId);
                    if (!opt) return null;
                    const active = paymentMethod === methodId;
                    return (
                      <button
                        key={methodId}
                        type="button"
                        onClick={() => setPaymentMethod(methodId)}
                        className={`min-h-[42px] px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          active
                            ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#F3E3B3]'
                            : 'border-[#2C2820] bg-[#0A0A0A] text-[#C8C2B6] hover:border-[#D4AF37]/50'
                        }`}
                      >
                        {active && <Check className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />}
                        <span>{opt.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-[11px] text-[#A8A297] leading-relaxed">
                  No pagas nada ahora. Pagas <strong className="font-mono text-[#F5F2EB]">{formatCOP(selectedService.priceCop)}</strong> directamente al barbero cuando termine tu corte.
                </p>
                {selectedBarber?.barberPaymentDetail && (
                  <p className="mt-1 text-[11px] text-[#D4AF37]">
                    Dato del barbero: <span className="font-mono">{selectedBarber.barberPaymentDetail}</span>
                  </p>
                )}
              </div>

              {/* Compact summary */}
              <div className="mt-4 pt-4 border-t border-[#26231D] flex flex-wrap items-center justify-between gap-2 text-xs text-[#A8A297]">
                <span>
                  {selectedService.name} · {selectedBarber?.name} ·{' '}
                  {startMin != null
                    ? `${formatMinutes(startMin)}–${formatMinutes(startMin + selectedService.durationMin)}`
                    : 'Sin hora elegida'}
                </span>
                <span className="font-mono tabular-nums text-sm font-semibold text-[#D4AF37]">
                  {formatCOP(selectedService.priceCop)}
                </span>
              </div>
            </div>

            {error && (
              <p className="mt-4 rounded-xl border border-red-500/35 bg-red-950/35 px-4 py-3 text-xs text-red-200">
                {error}
              </p>
            )}

            <div className="mt-6 flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 rounded-xl border border-[#2C2820] text-sm text-[#E5E0D5] hover:border-[#D4AF37] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Atrás</span>
              </button>
              <button
                type="submit"
                disabled={startMin === null || submitting}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-xl bg-[#D4AF37] text-[#0A0A0A] text-sm font-semibold hover:bg-[#E2C258] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <span>{submitting ? 'Confirmando...' : 'Emitir Pase VIP'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}

        {/* STEP 4: VIP PASS */}
        {step === 4 && issuedPass && (
          <div className="animate-slide-step max-w-2xl mx-auto">
            <div className="rounded-3xl border border-[#D4AF37]/50 bg-[#121210] p-6 sm:p-8 shadow-2xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#2A261E] pb-5">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D4AF37]">
                    <ShieldCheck className="w-4 h-4" />
                    Pase VIP de Reserva · Confirmado
                  </p>
                  <h2 className="mt-1.5 font-display text-3xl sm:text-4xl font-semibold text-[#F5F2EB]">
                    {issuedPass.clientName}
                  </h2>
                  <p className="mt-1 font-mono text-sm tracking-wider text-[#D4AF37]">
                    {issuedPass.code}
                  </p>
                </div>
                <QRCodeSVG value={issuedPass.code} size={96} />
              </div>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-6 text-sm">
                <div>
                  <p className="text-xs text-[#8F897D]">Barbería</p>
                  <p className="mt-0.5 font-medium text-[#F5F2EB]">{issuedPass.shopName}</p>
                  <p className="text-xs text-[#A8A297]">{issuedPass.shopAddress}</p>
                </div>
                <div>
                  <p className="text-xs text-[#8F897D]">Maestro barbero</p>
                  <p className="mt-0.5 font-medium text-[#F5F2EB] inline-flex items-center gap-1.5">
                    <Scissors className="w-3.5 h-3.5 text-[#D4AF37]" />
                    {issuedPass.barberName}
                  </p>
                  <p className="text-xs text-[#A8A297]">{issuedPass.stationLabel}</p>
                </div>
                <div>
                  <p className="text-xs text-[#8F897D]">Fecha y bloque reservado</p>
                  <p className="mt-0.5 font-mono tabular-nums text-[#F5F2EB] inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#D4AF37]" />
                    {issuedPass.date}
                  </p>
                  <p className="font-mono tabular-nums text-xs text-[#D4AF37] inline-flex items-center gap-1.5 ml-3">
                    <Clock className="w-3.5 h-3.5" />
                    {formatMinutes(issuedPass.startMin)}–{formatMinutes(issuedPass.endMin)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#8F897D]">Servicio y total</p>
                  <p className="mt-0.5 font-medium text-[#F5F2EB]">
                    {issuedPass.serviceName} ({issuedPass.durationMin} min)
                  </p>
                  <p className="font-mono tabular-nums text-base font-semibold text-[#D4AF37]">
                    {formatCOP(issuedPass.priceCop)}
                  </p>
                  <p className="mt-0.5 text-xs text-[#C8C2B6]">
                    Pago al finalizar: <strong className="text-[#F3E3B3]">{getClientPaymentLabel(issuedPass.paymentMethod)}</strong>
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-[#D4AF37]/30 bg-[#17150F] px-4 py-3 text-xs text-[#E5E0D5]">
                <strong className="text-[#D4AF37]">Confirmación mutua:</strong> Tú ya confirmaste esta cita al reservar. Te avisaremos apenas <strong className="text-[#F5F2EB]">{issuedPass.barberName}</strong> la confirme desde su agenda.
              </div>

              <div className="mt-6 pt-5 border-t border-[#2A261E] flex flex-wrap items-center gap-3 no-print">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#D4AF37] text-[#0A0A0A] text-xs font-semibold hover:bg-[#E2C258] transition-colors cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Guardar / Imprimir Pase</span>
                </button>
                {issuedPass.shopMapsURI && (
                  <a
                    href={issuedPass.shopMapsURI}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl border border-[#2C2820] text-xs font-medium text-[#F5F2EB] hover:border-[#D4AF37] transition-colors"
                  >
                    <ExternalLink className="w-4 h-4 text-[#D4AF37]" />
                    <span>Cómo llegar en Maps</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onCancelAppointment(issuedPass.id);
                    resetFlow();
                  }}
                  className="min-h-[44px] px-4 rounded-xl border border-red-500/35 text-xs text-red-300 hover:bg-red-950/40 transition-colors cursor-pointer"
                >
                  Cancelar y liberar hora
                </button>
                <button
                  type="button"
                  onClick={resetFlow}
                  className="min-h-[44px] px-4 rounded-xl text-xs text-[#A8A297] hover:text-[#F5F2EB] transition-colors cursor-pointer ml-auto"
                >
                  Nueva reserva
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <BarberProfileModal
        barber={viewingBarber}
        onClose={() => setViewingBarber(null)}
      />
    </div>
  );
};
