import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Landmark,
  Scissors,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  FOUNDERS_TARGET_SHOPS,
  MEDELLIN_SECTORS,
  OWNER_EMAIL,
  OWNER_NAME,
  OWNER_WHATSAPP,
  PLAN_TIERS,
} from '../data/atelierData';
import {
  LaunchPhaseId,
  OwnerBankAccount,
  OwnerPaymentMethod,
  PlanId,
  UserRole,
} from '../types';
import { WhatsAppIcon } from './WhatsAppIcon';

interface AuthModalProps {
  open: boolean;
  initialMode: 'login' | 'register';
  initialRole: UserRole;
  initialPlanId?: PlanId;
  launchPhase: LaunchPhaseId;
  fbUser: FirebaseUser | null;
  paymentMethods: OwnerPaymentMethod[];
  bankAccount: OwnerBankAccount;
  onConfigurePayments: () => void;
  onClose: () => void;
  onSignInGoogle: (options?: {
    autoCreateClientIfMissing?: boolean;
  }) => Promise<{ ok: boolean; error?: string; isOwner?: boolean }>;
  onRegisterClient: (payload: {
    name: string;
    email: string;
    phone: string;
    sector: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onRegisterBarber: (payload: {
    name: string;
    email: string;
    phone: string;
    specialty: string;
    experienceYears: number;
    shopName: string;
    sector: string;
    planId: PlanId;
    chairCount: number;
    paymentReference?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  initialMode,
  initialRole,
  initialPlanId = 'inicio',
  launchPhase,
  fbUser,
  paymentMethods,
  bankAccount,
  onConfigurePayments,
  onClose,
  onSignInGoogle,
  onRegisterClient,
  onRegisterBarber,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [role, setRole] = useState<UserRole>(initialRole);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmedPaymentView, setConfirmedPaymentView] = useState(false);

  // Shared fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [sector, setSector] = useState(MEDELLIN_SECTORS[0].name);

  // Barber-only fields
  const [specialty, setSpecialty] = useState('Corte clásico y degradado');
  const [experienceYears, setExperienceYears] = useState(4);
  const [shopName, setShopName] = useState('');
  const [planId, setPlanId] = useState<PlanId>(initialPlanId);
  const [chairCount, setChairCount] = useState(1);
  const [paymentReference, setPaymentReference] = useState('');

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setRole(initialMode === 'register' && initialRole === 'owner' ? 'client' : initialRole);
      setPlanId(initialPlanId);
      setError('');
      setConfirmedPaymentView(false);
      setPaymentReference('');
      if (fbUser?.displayName && !name) setName(fbUser.displayName);
    }
  }, [open, initialMode, initialRole, initialPlanId, fbUser]);

  if (!open) return null;

  const selectedPlan = PLAN_TIERS.find((p) => p.id === planId) ?? PLAN_TIERS[0];
  const activePaymentMethods = paymentMethods.filter((m) => m.enabled);
  const hasBankNumber = bankAccount.accountNumber.trim().length > 0;
  const hasAnyPaymentDetail =
    hasBankNumber ||
    activePaymentMethods.some((m) => m.detail.trim().length > 0 || m.link.trim().length > 0);
  const isFase1Free = launchPhase === 'fase1';
  const isPaidPlan =
    !isFase1Free && planId !== 'inicio' && selectedPlan.publicPriceCop !== null;

  const handleCopyDetail = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {}
  };

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    const res = await onSignInGoogle({
      autoCreateClientIfMissing: mode === 'login' && role === 'client',
    });
    setLoading(false);
    if (!res.ok) {
      setError(res.error || 'No se pudo conectar con Google.');
      return;
    }
    if (role === 'owner' && !res.isOwner) {
      setError(
        `Esta cuenta de Google no es la de propietaria. Elige ${OWNER_EMAIL} para abrir tu panel.`
      );
      return;
    }
    if (mode === 'login' || res.isOwner) {
      onClose();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'login') {
      await handleGoogleLogin();
      return;
    }

    if (!name.trim() || !phone.trim()) {
      setError('Completa tu nombre y número de WhatsApp.');
      return;
    }

    if (role === 'barber' && isPaidPlan && hasAnyPaymentDetail && !confirmedPaymentView) {
      setError('Confirma que revisaste los medios de pago y el número de cuenta para abrir este plan.');
      return;
    }

    setLoading(true);
    if (role === 'client') {
      const res = await onRegisterClient({
        name: name.trim(),
        email: fbUser?.email || '',
        phone: phone.trim(),
        sector,
      });
      setLoading(false);
      if (!res.ok) {
        setError(res.error || 'No fue posible crear tu cuenta.');
        return;
      }
      onClose();
      return;
    }

    const res = await onRegisterBarber({
      name: name.trim(),
      email: fbUser?.email || '',
      phone: phone.trim(),
      specialty,
      experienceYears,
      shopName: shopName.trim() || `Barbería Roser · ${sector}`,
      sector,
      planId,
      chairCount,
      paymentReference: isPaidPlan ? paymentReference.trim() : undefined,
    });
    setLoading(false);
    if (!res.ok) {
      setError(res.error || 'No fue posible registrar el barbero.');
      return;
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-[#D4AF37]/30 bg-[#121210] p-6 text-[#F5F2EB] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#D4AF37]">
              Barbería Roser · Medellín (en vivo)
            </p>
            <h2
              id="auth-modal-title"
              className="mt-1 font-display text-2xl sm:text-3xl leading-tight text-[#F5F2EB]"
            >
              {mode === 'register'
                ? role === 'barber'
                  ? 'Registro de barbero'
                  : 'Registro de usuario'
                : 'Iniciar sesión'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana de acceso"
            className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-lg text-[#A8A297] hover:text-[#F5F2EB] hover:bg-[#1E1D19] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode switch */}
        <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-[#0A0A0A] p-1 border border-[#26231D]">
          <button
            type="button"
            onClick={() => {
              setMode('register');
              if (role === 'owner') setRole('client');
              setError('');
            }}
            className={`min-h-[42px] rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'register'
                ? 'bg-[#D4AF37] text-[#0A0A0A]'
                : 'text-[#A8A297] hover:text-[#F5F2EB]'
            }`}
          >
            Crear cuenta
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`min-h-[42px] rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'login'
                ? 'bg-[#D4AF37] text-[#0A0A0A]'
                : 'text-[#A8A297] hover:text-[#F5F2EB]'
            }`}
          >
            Ya tengo cuenta
          </button>
        </div>

        {/* Role switch */}
        <div className="mt-4">
          <p className="mb-2 text-xs text-[#A8A297]">
            {mode === 'register' ? 'Elige el tipo de cuenta:' : 'Selecciona tu rol:'}
          </p>
          <div className={`grid gap-2 ${mode === 'login' ? 'grid-cols-3' : 'grid-cols-2'}`}>
            <button
              type="button"
              onClick={() => {
                setRole('client');
                setError('');
              }}
              className={`min-h-[44px] flex items-center justify-center gap-2 rounded-xl border px-3 text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                role === 'client'
                  ? 'border-[#D4AF37] bg-[#D4AF37]/12 text-[#F3E3B3]'
                  : 'border-[#26231D] bg-[#0E0D0B] text-[#A8A297] hover:text-[#F5F2EB]'
              }`}
            >
              <User className="w-4 h-4 shrink-0" />
              <span>Usuario</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRole('barber');
                setError('');
              }}
              className={`min-h-[44px] flex items-center justify-center gap-2 rounded-xl border px-3 text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                role === 'barber'
                  ? 'border-[#D4AF37] bg-[#D4AF37]/12 text-[#F3E3B3]'
                  : 'border-[#26231D] bg-[#0E0D0B] text-[#A8A297] hover:text-[#F5F2EB]'
              }`}
            >
              <Scissors className="w-4 h-4 shrink-0" />
              <span>Barbero</span>
            </button>
            {mode === 'login' && (
              <button
                type="button"
                onClick={() => {
                  setRole('owner');
                  setError('');
                }}
                className={`min-h-[44px] flex items-center justify-center gap-2 rounded-xl border px-3 text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  role === 'owner'
                    ? 'border-[#D4AF37] bg-[#D4AF37]/12 text-[#F3E3B3]'
                    : 'border-[#26231D] bg-[#0E0D0B] text-[#A8A297] hover:text-[#F5F2EB]'
                }`}
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Propietaria</span>
              </button>
            )}
          </div>
        </div>

        {/* Google connection status */}
        {fbUser ? (
          <div className="mt-4 space-y-2.5">
            <div className="rounded-xl border border-[#25D366]/40 bg-[#0D1A12] px-3.5 py-2.5 text-xs text-[#C7F2D6]">
              Conectado con Google: <strong className="text-[#F5F2EB]">{fbUser.email}</strong>
            </div>
            {role === 'owner' &&
              fbUser.email?.toLowerCase() !== OWNER_EMAIL.toLowerCase() && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void handleGoogleLogin()}
                  className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#D4AF37] text-[#0A0A0A] text-sm font-semibold hover:bg-[#E2C258] transition-colors cursor-pointer disabled:opacity-60"
                >
                  <span>
                    {loading
                      ? 'Conectando...'
                      : 'Cambiar a mi cuenta de propietaria (Google)'}
                  </span>
                </button>
              )}
          </div>
        ) : (
          <button
            type="button"
            disabled={loading}
            onClick={() => void handleGoogleLogin()}
            className="mt-5 w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/50 bg-[#F5F2EB] text-[#0A0A0A] text-sm font-bold hover:bg-white transition-colors cursor-pointer disabled:opacity-60"
          >
            <span>
              {loading
                ? 'Conectando...'
                : role === 'owner'
                  ? 'Ingresar con Google (Propietaria)'
                  : 'Continuar con Google'}
            </span>
          </button>
        )}

        {mode === 'login' && (
          <p className="mt-3 text-xs leading-relaxed text-[#A8A297]">
            {role === 'owner'
              ? `Por seguridad, el panel de propietaria ya no se abre solo con PIN: se verifica en la nube con tu correo de Google (${OWNER_EMAIL}) para proteger los datos privados de usuarios, barberos y pagos. Una vez entres en tu celular, tu sesión queda abierta.`
              : 'Usa tu cuenta de Google para entrar a tu perfil y ver tus datos guardados en la nube desde cualquier celular.'}
          </p>
        )}

        {mode === 'register' && (
          <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#A8A297] mb-1.5">
                Nombre completo
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={role === 'barber' ? 'Ej: Alex Martínez' : 'Ej: Juan Pablo Ríos'}
                className="w-full min-h-[46px] rounded-xl border border-[#2C2820] bg-[#0A0A0A] px-3.5 text-sm text-[#F5F2EB] placeholder:text-[#6E685C] focus:border-[#D4AF37] focus:outline-none"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-[#A8A297] mb-1.5">
                  WhatsApp / Celular
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="300 000 0000"
                  className="w-full min-h-[46px] rounded-xl border border-[#2C2820] bg-[#0A0A0A] px-3.5 text-sm text-[#F5F2EB] placeholder:text-[#6E685C] focus:border-[#D4AF37] focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A8A297] mb-1.5">
                  Sector en Medellín
                </label>
                <select
                  value={sector}
                  onChange={(e) => setSector(e.target.value)}
                  className="w-full min-h-[46px] rounded-xl border border-[#2C2820] bg-[#0A0A0A] px-3.5 text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                >
                  {MEDELLIN_SECTORS.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {role === 'barber' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-[#A8A297] mb-1.5">
                      Nombre de tu barbería / sede
                    </label>
                    <input
                      type="text"
                      value={shopName}
                      onChange={(e) => setShopName(e.target.value)}
                      placeholder={`Barbería Roser · ${sector}`}
                      className="w-full min-h-[46px] rounded-xl border border-[#2C2820] bg-[#0A0A0A] px-3.5 text-sm text-[#F5F2EB] placeholder:text-[#6E685C] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#A8A297] mb-1.5">
                      Especialidad
                    </label>
                    <input
                      type="text"
                      value={specialty}
                      onChange={(e) => setSpecialty(e.target.value)}
                      placeholder="Fade, tijera, barba"
                      className="w-full min-h-[46px] rounded-xl border border-[#2C2820] bg-[#0A0A0A] px-3.5 text-sm text-[#F5F2EB] placeholder:text-[#6E685C] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-[#A8A297] mb-1.5">
                      Años de experiencia
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={40}
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(Number(e.target.value))}
                      className="w-full min-h-[46px] rounded-xl border border-[#2C2820] bg-[#0A0A0A] px-3.5 text-sm font-mono tabular-nums text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#A8A297] mb-1.5">
                      Sillas / barberos
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={chairCount}
                      onChange={(e) => setChairCount(Number(e.target.value))}
                      className="w-full min-h-[46px] rounded-xl border border-[#2C2820] bg-[#0A0A0A] px-3.5 text-sm font-mono tabular-nums text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#A8A297] mb-1.5">
                    Plan mensual seleccionado (COP)
                  </label>
                  <select
                    value={planId}
                    onChange={(e) => setPlanId(e.target.value as PlanId)}
                    className="w-full min-h-[46px] rounded-xl border border-[#D4AF37]/40 bg-[#0A0A0A] px-3.5 text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                  >
                    {PLAN_TIERS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.capacityLabel}) —{' '}
                        {isFase1Free ? `$0 hoy (después ${p.priceDisplay})` : p.priceDisplay}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="rounded-xl border border-[#D4AF37]/40 bg-[#17150F] p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-[#D4AF37]">
                        {isFase1Free
                          ? `Fase 1 Fundadores · $0 COP (sin cobro todavía)`
                          : 'Medios de pago y número de cuenta'}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#A8A297]">
                        {isFase1Free
                          ? `No pagas nada todavía. Todos los planes están abiertos gratis hasta completar las primeras ${FOUNDERS_TARGET_SHOPS} barberías registradas. Valor futuro: ${selectedPlan.priceDisplay}.`
                          : `Titular: ${bankAccount.holderName.trim() || OWNER_NAME}${
                              planId === 'inicio'
                                ? ' · $0 inicial en Fase 1'
                                : ` · ${selectedPlan.priceDisplay}`
                            }`}
                      </p>
                    </div>
                    {!isFase1Free && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onConfigurePayments();
                        }}
                        className="text-[11px] font-medium text-[#F3E3B3] underline whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Editar
                      </button>
                    )}
                  </div>

                  {!isFase1Free && hasBankNumber && (
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-[#D4AF37]/30 bg-[#0D0C0A] px-3 py-2.5">
                      <div className="min-w-0 flex items-center gap-2">
                        <Landmark className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] text-[#C8C2B6] truncate">
                            {bankAccount.bankName.trim() || 'Cuenta'} · {bankAccount.accountType}
                          </p>
                          <p className="font-mono tabular-nums text-xs font-semibold text-[#D4AF37] break-all">
                            {bankAccount.accountNumber.trim()}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyDetail('modal-bank', bankAccount.accountNumber.trim())}
                        className="inline-flex items-center gap-1 min-h-[32px] px-2.5 rounded-md border border-[#2C2820] text-[11px] text-[#F5F2EB] hover:border-[#D4AF37] shrink-0 cursor-pointer"
                      >
                        {copiedKey === 'modal-bank' ? (
                          <Check className="w-3 h-3 text-[#D4AF37]" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{copiedKey === 'modal-bank' ? 'Copiado' : 'Copiar'}</span>
                      </button>
                    </div>
                  )}

                  {!isFase1Free && activePaymentMethods
                    .filter((m) => m.detail.trim() || m.link.trim())
                    .map((m) => {
                      const safeLink =
                        m.link.trim().startsWith('https://') || m.link.trim().startsWith('http://')
                          ? m.link.trim()
                          : '';
                      return (
                        <div
                          key={m.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[#26231D] bg-[#0D0C0A] px-3 py-2"
                        >
                          <div className="min-w-0">
                            <p className="text-[11px] font-medium text-[#F5F2EB]">{m.name}</p>
                            {m.detail.trim() && (
                              <p className="font-mono tabular-nums text-[11px] text-[#D4AF37] break-all">
                                {m.detail.trim()}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {m.detail.trim() && (
                              <button
                                type="button"
                                onClick={() => handleCopyDetail(m.id, m.detail.trim())}
                                className="inline-flex items-center gap-1 min-h-[30px] px-2 rounded-md border border-[#2C2820] text-[10px] text-[#E5E0D5] cursor-pointer"
                              >
                                {copiedKey === m.id ? <Check className="w-3 h-3 text-[#D4AF37]" /> : <Copy className="w-3 h-3" />}
                                <span>{copiedKey === m.id ? 'OK' : 'Copiar'}</span>
                              </button>
                            )}
                            {safeLink && (
                              <a
                                href={safeLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 min-h-[30px] px-2 rounded-md bg-[#D4AF37] text-[#0A0A0A] text-[10px] font-semibold"
                              >
                                <span>Pagar</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    })}

                  {isPaidPlan && (
                    <div className="pt-1 space-y-2.5">
                      <input
                        type="text"
                        value={paymentReference}
                        onChange={(e) => setPaymentReference(e.target.value)}
                        placeholder="Comprobante o referencia Nequi (opcional)"
                        className="w-full min-h-[38px] rounded-lg border border-[#2C2820] bg-[#0A0A0A] px-3 text-xs text-[#F5F2EB] placeholder:text-[#6E685C] focus:border-[#D4AF37] focus:outline-none"
                      />
                      {hasAnyPaymentDetail && (
                        <label className="flex items-start gap-2 text-[11px] text-[#E5E0D5] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={confirmedPaymentView}
                            onChange={(e) => setConfirmedPaymentView(e.target.checked)}
                            className="mt-0.5 h-4 w-4 accent-[#D4AF37] shrink-0"
                          />
                          <span>
                            Confirmo que vi los datos de pago. Entiendo que mi acceso quedará pendiente hasta que {OWNER_NAME} apruebe mi plan {selectedPlan.name}.
                          </span>
                        </label>
                      )}
                      <a
                        href={`https://wa.me/${OWNER_WHATSAPP}?text=${encodeURIComponent(
                          `Hola Jazmín, quiero activar el plan ${selectedPlan.name} en Barbería Roser. Aquí envío mi comprobante de pago.`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 w-full min-h-[40px] px-3 rounded-lg bg-[#25D366] text-[#06180D] text-xs font-semibold hover:bg-[#32DE72] transition-colors"
                      >
                        <WhatsAppIcon className="w-4 h-4 shrink-0" />
                        <span>Enviar comprobante por WhatsApp (304 348 3129)</span>
                      </a>
                    </div>
                  )}
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] rounded-xl bg-[#D4AF37] text-[#0A0A0A] text-sm font-semibold hover:bg-[#E2C258] active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
            >
              {loading
                ? 'Guardando...'
                : role === 'barber'
                  ? isPaidPlan
                    ? `Solicitar acceso a ${selectedPlan.name}`
                    : isFase1Free
                      ? `Entrar gratis ($0 COP) · ${selectedPlan.name}`
                      : `Registrarme en ${selectedPlan.name}`
                  : 'Crear cuenta de usuario'}
            </button>
          </form>
        )}

        {error && (
          <p className="mt-4 rounded-xl border border-red-500/35 bg-red-950/35 px-3.5 py-2.5 text-xs text-red-200">
            {error}
          </p>
        )}
      </div>
    </div>
  );
};
