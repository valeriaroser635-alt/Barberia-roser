import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Calculator, ShieldCheck } from 'lucide-react';
import {
  calculateGatewayBreakdown,
  formatCOP,
  FOUNDERS_TARGET_SHOPS,
  LAUNCH_PHASES,
  PAYMENT_GATEWAYS,
  PLAN_COMPARISON_ROWS,
  PLAN_TIERS,
} from '../data/atelierData';
import {
  GatewayId,
  LaunchPhaseId,
  OwnerBankAccount,
  OwnerPaymentMethod,
  PlanId,
  SessionAccount,
} from '../types';
import { PaymentMethodsBand } from './PaymentMethodsBand';

interface PlansViewProps {
  launchPhase: LaunchPhaseId;
  session: SessionAccount | null;
  paymentMethods: OwnerPaymentMethod[];
  bankAccount: OwnerBankAccount;
  onEnterPlan: (planId: PlanId) => void;
  onRegisterClient: () => void;
  onConfigurePayments: () => void;
}

export const PlansView: React.FC<PlansViewProps> = ({
  launchPhase,
  session,
  paymentMethods,
  bankAccount,
  onEnterPlan,
  onRegisterClient,
  onConfigurePayments,
}) => {
  const [selectedGateway, setSelectedGateway] = useState<GatewayId>('wompi');
  const [founderDiscount, setFounderDiscount] = useState<number>(25);
  const [selectedPlanForCalc, setSelectedPlanForCalc] = useState<PlanId>('estudio');

  const gateway = useMemo(
    () => PAYMENT_GATEWAYS.find((g) => g.id === selectedGateway) ?? PAYMENT_GATEWAYS[0],
    [selectedGateway]
  );

  const calcPlan = useMemo(
    () => PLAN_TIERS.find((p) => p.id === selectedPlanForCalc) ?? PLAN_TIERS[1],
    [selectedPlanForCalc]
  );

  const basePrice = calcPlan.publicPriceCop ?? 0;
  const discountedPrice = Math.round(basePrice * (1 - founderDiscount / 100));
  const breakdown = calculateGatewayBreakdown(basePrice, gateway);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 animate-fade-up">
      {/* Header */}
      <div className="max-w-3xl">
        <p className="text-xs font-medium text-[#D4AF37]">
          Modelo comercial transparente · Pesos colombianos (COP)
        </p>
        <h1 className="mt-2 font-display text-4xl sm:text-5xl font-semibold text-[#F5F2EB] text-balance">
          Planes mensuales por capacidad de barberos
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#A8A297] leading-relaxed">
          Entra a cualquier plan para registrar tu barbería o estación en Medellín. Los precios incluyen la absorción promedio de comisiones de pasarela en Colombia, sin recargos sorpresa ni cláusulas de permanencia.
        </p>
      </div>

      {launchPhase === 'fase1' && (
        <div className="mt-6 rounded-2xl border border-[#D4AF37]/50 bg-[#17150F] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#D4AF37]">
              Fase 1 activa · Fundadores ($0 COP hoy)
            </p>
            <p className="mt-1 text-xs sm:text-sm text-[#E5E0D5] leading-relaxed">
              Todos los planes están abiertos gratis por ahora, sin límite fijo de fundadores. Empezaremos a cobrar cuando lleguemos a <strong className="text-[#F3E3B3]">{FOUNDERS_TARGET_SHOPS} barberías registradas</strong>, avisando con 30 días de anticipación.
            </p>
          </div>
          <p className="font-mono tabular-nums text-lg font-semibold text-[#D4AF37] whitespace-nowrap shrink-0">
            Meta: {FOUNDERS_TARGET_SHOPS}
          </p>
        </div>
      )}

      {/* Plans Grid */}
      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
        {PLAN_TIERS.map((plan) => {
          const isCurrent =
            session?.role === 'barber' && session.planId === plan.id;
          return (
            <div
              key={plan.id}
              className={`flex flex-col rounded-2xl border p-6 transition-colors ${
                plan.popular
                  ? 'border-[#D4AF37] bg-[#17150F]'
                  : 'border-[#26231D] bg-[#121210] hover:border-[#D4AF37]/45'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-medium text-[#D4AF37]">
                  {plan.capacityLabel}
                </p>
                {plan.badge && (
                  <span className="text-[11px] font-medium text-[#F3E3B3]">
                    {plan.badge}
                  </span>
                )}
              </div>

              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-[#F5F2EB]">
                {plan.name}
              </h2>

              {plan.idealFor && (
                <p className="mt-1.5 text-[11px] font-medium text-[#E5DFD2]/90">
                  Ideal para: <span className="font-normal text-[#A8A297]">{plan.idealFor}</span>
                </p>
              )}

              {launchPhase === 'fase1' ? (
                <>
                  <p className="mt-3 font-mono tabular-nums text-lg font-semibold text-[#D4AF37]">
                    Hoy: $0 COP
                  </p>
                  <p className="mt-1 text-xs text-[#C8C2B6]">
                    Fase Fundadores · Después: {plan.priceDisplay}
                  </p>
                </>
              ) : (
                <>
                  <p className="mt-3 font-mono tabular-nums text-lg font-semibold text-[#D4AF37]">
                    {plan.priceDisplay}
                  </p>
                  <p className="mt-1 text-xs text-[#8F897D]">
                    Meta neta aprox.: {plan.netDisplay}
                  </p>
                </>
              )}

              <p className="mt-4 text-xs leading-relaxed text-[#C8C2B6]">
                {plan.summary}
              </p>

              <ul className="mt-5 space-y-2.5 border-t border-[#26231D] pt-4 text-xs text-[#E5E0D5] flex-1">
                {plan.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-[#D4AF37] mt-0.5 shrink-0" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              {plan.upcomingPerks && plan.upcomingPerks.length > 0 && (
                <div className="mt-4 rounded-xl border border-[#D4AF37]/25 bg-[#0E0D0A] p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                    Al abrir Fase 2 ({FOUNDERS_TARGET_SHOPS} barberías)
                  </p>
                  <ul className="mt-2 space-y-1.5 text-[11px] text-[#C8C2B6]">
                    {plan.upcomingPerks.map((perk) => (
                      <li key={perk} className="flex items-start gap-1.5">
                        <span className="mt-1 h-1 w-1 rounded-full bg-[#D4AF37] shrink-0" />
                        <span>{perk}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <button
                type="button"
                onClick={() => onEnterPlan(plan.id)}
                className={`mt-6 w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  plan.popular
                    ? 'bg-[#D4AF37] text-[#0A0A0A] hover:bg-[#E2C258]'
                    : 'border border-[#D4AF37]/45 bg-[#0A0A0A] text-[#F3E3B3] hover:bg-[#D4AF37] hover:text-[#0A0A0A]'
                }`}
              >
                <span>
                  {isCurrent
                    ? 'Tu plan actual'
                    : session?.role === 'barber'
                      ? 'Cambiar a este plan'
                      : 'Entrar y registrar barbero'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Quick side-by-side plan comparison */}
      <div className="mt-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-4">
          <div>
            <p className="text-xs font-medium text-[#D4AF37]">Qué trae cada plan</p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#F5F2EB]">
              Comparativa rápida
            </h2>
          </div>
          <p className="text-xs text-[#A8A297]">
            Desliza horizontalmente en celular para comparar los 4 planes.
          </p>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-[#26231D] bg-[#121210]">
          <table className="w-full min-w-[680px] text-left border-collapse">
            <thead>
              <tr className="border-b border-[#26231D] bg-[#161410]">
                <th className="px-4 py-3.5 text-xs font-semibold text-[#F5F2EB] w-[28%]">
                  Beneficio
                </th>
                <th className="px-4 py-3.5 text-xs font-semibold text-[#E5DFD2] text-center">
                  Inicio
                </th>
                <th className="px-4 py-3.5 text-xs font-semibold text-[#D4AF37] text-center bg-[#D4AF37]/8">
                  Estudio
                </th>
                <th className="px-4 py-3.5 text-xs font-semibold text-[#E5DFD2] text-center">
                  Sede Pro
                </th>
                <th className="px-4 py-3.5 text-xs font-semibold text-[#E5DFD2] text-center">
                  Multi-Sede
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#201D18] text-xs">
              {PLAN_COMPARISON_ROWS.map((row) => (
                <tr key={row.label} className="hover:bg-[#181611] transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#F5F2EB]">{row.label}</p>
                    {row.note && (
                      <p className="mt-0.5 text-[11px] text-[#8F897D]">{row.note}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center text-[#C8C2B6]">{row.inicio}</td>
                  <td className="px-4 py-3 text-center font-medium text-[#F3E3B3] bg-[#D4AF37]/5">
                    {row.estudio}
                  </td>
                  <td className="px-4 py-3 text-center text-[#E5DFD2]">{row.sede_pro}</td>
                  <td className="px-4 py-3 text-center text-[#C8C2B6]">{row.multi_sede}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[11px] text-[#8F897D]">
          En Fase 1 (mientras completamos las primeras {FOUNDERS_TARGET_SHOPS} barberías registradas), todos los planes funcionan a $0 COP sin restricciones. El cobro y los límites de publicidad se activan solo con aviso previo de 30 días.
        </p>
      </div>

      <PaymentMethodsBand
        methods={paymentMethods}
        bankAccount={bankAccount}
        onConfigure={onConfigurePayments}
      />

      {/* Client vs Barber clarifier */}
      <div className="mt-8 rounded-2xl border border-[#26231D] bg-[#121210] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-xl font-semibold text-[#F5F2EB]">
            ¿Eres cliente y solo quieres reservar tu corte?
          </h3>
          <p className="mt-1 text-xs text-[#A8A297]">
            El uso de Barbería Roser para clientes y usuarios es 100% gratuito. No necesitas elegir ningún plan mensual.
          </p>
        </div>
        <button
          type="button"
          onClick={onRegisterClient}
          className="min-h-[44px] px-5 rounded-xl border border-[#D4AF37]/40 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#0A0A0A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Registrarme como usuario
        </button>
      </div>

      {/* Launch Phases */}
      <div className="mt-14">
        <p className="text-xs font-medium text-[#D4AF37]">Etapas de lanzamiento</p>
        <h2 className="mt-1 font-display text-3xl font-semibold text-[#F5F2EB]">
          Modelo Freemium escalonado
        </h2>
        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          {LAUNCH_PHASES.map((phase) => {
            const active = phase.id === launchPhase;
            return (
              <div
                key={phase.id}
                className={`rounded-2xl border p-5 ${
                  active
                    ? 'border-[#D4AF37] bg-[#17150F]'
                    : 'border-[#26231D] bg-[#121210]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-[#D4AF37]">{phase.label}</p>
                  {active && (
                    <span className="text-[11px] font-medium text-[#F3E3B3]">
                      Etapa actual
                    </span>
                  )}
                </div>
                <p className="mt-2 font-display text-2xl font-semibold text-[#F5F2EB]">
                  {phase.commercialState}
                </p>
                <p className="mt-2 text-xs text-[#A8A297] leading-relaxed">
                  <strong className="text-[#E5E0D5]">Condición:</strong> {phase.activationCondition}
                </p>
                <p className="mt-1.5 text-xs text-[#A8A297] leading-relaxed">
                  {phase.objective}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Colombia Payment Gateway Calculator + Subscription Rules */}
      <div className="mt-14 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-[#26231D] bg-[#121210] p-6">
          <div className="flex items-center gap-2 text-[#D4AF37]">
            <Calculator className="w-4 h-4" />
            <p className="text-xs font-medium">Simulador de comisiones en Colombia</p>
          </div>
          <h3 className="mt-1.5 font-display text-2xl font-semibold text-[#F5F2EB]">
            Justificación del precio cerrado en COP
          </h3>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#A8A297] mb-1.5">Plan a simular</label>
              <select
                value={selectedPlanForCalc}
                onChange={(e) => setSelectedPlanForCalc(e.target.value as PlanId)}
                className="w-full min-h-[44px] rounded-xl border border-[#2C2820] bg-[#0A0A0A] px-3 text-xs text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
              >
                {PLAN_TIERS.filter((p) => p.publicPriceCop != null).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({formatCOP(p.publicPriceCop!)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#A8A297] mb-1.5">Pasarela recomendada</label>
              <select
                value={selectedGateway}
                onChange={(e) => setSelectedGateway(e.target.value as GatewayId)}
                className="w-full min-h-[44px] rounded-xl border border-[#2C2820] bg-[#0A0A0A] px-3 text-xs text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
              >
                {PAYMENT_GATEWAYS.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} ({g.percentFee}% + ${g.fixedFeeCop})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between text-xs text-[#A8A297]">
              <span>Beneficio Fundadores (primeros meses)</span>
              <span className="font-mono tabular-nums text-[#D4AF37]">{founderDiscount}% dcto</span>
            </div>
            <input
              type="range"
              min={20}
              max={30}
              step={5}
              value={founderDiscount}
              onChange={(e) => setFounderDiscount(Number(e.target.value))}
              className="mt-2 w-full accent-[#D4AF37]"
            />
          </div>

          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-[#26231D] pt-5">
            <div>
              <p className="text-[11px] text-[#8F897D]">Precio público</p>
              <p className="mt-1 font-mono tabular-nums text-sm font-semibold text-[#F5F2EB]">
                {formatCOP(basePrice)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#8F897D]">Comisión + IVA</p>
              <p className="mt-1 font-mono tabular-nums text-sm text-[#C8C2B6]">
                {formatCOP(breakdown.totalFee)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#8F897D]">Ingreso neto</p>
              <p className="mt-1 font-mono tabular-nums text-sm font-semibold text-[#D4AF37]">
                {formatCOP(breakdown.netCop)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#8F897D]">Con dcto fundador</p>
              <p className="mt-1 font-mono tabular-nums text-sm font-semibold text-[#F3E3B3]">
                {formatCOP(discountedPrice)}
              </p>
            </div>
          </div>

          <p className="mt-3 text-xs text-[#8F897D]">{gateway.notes}</p>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[#26231D] bg-[#121210] p-6">
          <div className="flex items-center gap-2 text-[#D4AF37]">
            <ShieldCheck className="w-4 h-4" />
            <p className="text-xs font-medium">Reglas de suscripción y cancelación</p>
          </div>
          <ul className="mt-4 space-y-3 text-xs leading-relaxed text-[#C8C2B6]">
            <li>
              <strong className="text-[#F5F2EB]">1. Ciclo mensual:</strong> Renovación automática en la fecha de activación del plan.
            </li>
            <li>
              <strong className="text-[#F5F2EB]">2. Cambio de tramo:</strong> Si agregas o reduces barberos, el ajuste aplica en el siguiente ciclo sin cobros retroactivos.
            </li>
            <li>
              <strong className="text-[#F5F2EB]">3. Cancelación sin ataduras:</strong> Cancela o pausa antes de la fecha de corte y conserva acceso hasta el último día pagado.
            </li>
            <li>
              <strong className="text-[#F5F2EB]">4. Reembolsos:</strong> No aplican devoluciones parciales por días no usados dentro de un mes iniciado, salvo fallas graves de la plataforma.
            </li>
          </ul>
          <p className="mt-5 pt-4 border-t border-[#26231D] text-[11px] text-[#8F897D]">
            En cualquier barbería de Medellín, la mensualidad equivale a menos de 1 o 2 servicios por silla al mes.
          </p>
        </div>
      </div>
    </div>
  );
};
