import React, { useState } from 'react';
import { Check, Copy, CreditCard, ExternalLink, Landmark, Settings2 } from 'lucide-react';
import { OWNER_NAME, OWNER_WHATSAPP } from '../data/atelierData';
import { OwnerBankAccount, OwnerPaymentMethod } from '../types';
import { WhatsAppIcon } from './WhatsAppIcon';

interface PaymentMethodsBandProps {
  methods: OwnerPaymentMethod[];
  bankAccount: OwnerBankAccount;
  onConfigure: () => void;
  title?: string;
}

export const PaymentMethodsBand: React.FC<PaymentMethodsBandProps> = ({
  methods,
  bankAccount,
  onConfigure,
  title = 'Medios de pago y cuenta para abrir tu plan',
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const activeMethods = methods.filter((m) => m.enabled);
  const hasBankNumber = bankAccount.accountNumber.trim().length > 0;

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {}
  };

  return (
    <div className="mt-8 rounded-2xl border border-[#D4AF37]/30 bg-[#121210] p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#26231D] pb-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D4AF37]">
            <CreditCard className="w-3.5 h-3.5" />
            Titular: {bankAccount.holderName.trim() || OWNER_NAME}
          </p>
          <h3 className="mt-1 font-display text-2xl font-semibold text-[#F5F2EB]">
            {title}
          </h3>
        </div>
        <button
          type="button"
          onClick={onConfigure}
          className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 rounded-xl border border-[#D4AF37]/45 bg-[#0A0A0A] text-xs font-medium text-[#F3E3B3] hover:bg-[#D4AF37] hover:text-[#0A0A0A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Settings2 className="w-3.5 h-3.5" />
          <span>Editar cuenta y medios de pago</span>
        </button>
      </div>

      {/* Main Bank Account Block */}
      <div className="mt-4 rounded-xl border border-[#D4AF37]/35 bg-[#17150F] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#D4AF37]/35 bg-[#0D0C0A] text-[#D4AF37]">
            <Landmark className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#F5F2EB]">
              {bankAccount.bankName.trim() || 'Número de cuenta principal'} · {bankAccount.accountType}
            </p>
            {hasBankNumber ? (
              <p className="mt-1 font-mono tabular-nums text-sm sm:text-base font-semibold text-[#D4AF37] tracking-wide break-all">
                {bankAccount.accountNumber.trim()}
              </p>
            ) : (
              <p className="mt-1 text-xs text-[#A8A297]">
                Aún no has agregado tu número de cuenta. Pulsa «Editar cuenta y medios de pago» para escribirlo.
              </p>
            )}
            <p className="mt-0.5 text-[11px] text-[#8F897D]">
              A nombre de {bankAccount.holderName.trim() || OWNER_NAME}
              {bankAccount.documentId.trim() ? ` · CC/NIT ${bankAccount.documentId.trim()}` : ''}
            </p>
          </div>
        </div>

        {hasBankNumber && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleCopy('main-bank', bankAccount.accountNumber.trim())}
              className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-4 rounded-lg bg-[#D4AF37] text-[#0A0A0A] text-xs font-semibold hover:bg-[#E2C258] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedId === 'main-bank' ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedId === 'main-bank' ? 'Número copiado' : 'Copiar Nequi / cuenta'}</span>
            </button>
            <a
              href={`https://wa.me/${OWNER_WHATSAPP}?text=${encodeURIComponent(
                'Hola Jazmín, te envío el comprobante de pago de mi plan en Barbería Roser.'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 rounded-lg bg-[#25D366] text-[#06180D] text-xs font-semibold hover:bg-[#32DE72] transition-colors whitespace-nowrap shrink-0"
            >
              <WhatsAppIcon className="w-4 h-4 shrink-0" />
              <span>Enviar por WhatsApp</span>
            </a>
          </div>
        )}
      </div>

      {activeMethods.length === 0 ? (
        <p className="mt-4 text-xs text-[#A8A297]">
          Aún no hay otros medios de pago activos. Pulsa «Editar cuenta y medios de pago» para activar Nequi, Daviplata, Bancolombia o tus links de cobro.
        </p>
      ) : (
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {activeMethods.map((m) => {
            const hasDetail = m.detail.trim().length > 0;
            const safeLink =
              m.link.trim().startsWith('https://') || m.link.trim().startsWith('http://')
                ? m.link.trim()
                : '';

            return (
              <div
                key={m.id}
                className="rounded-xl border border-[#26231D] bg-[#0D0C0A] p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <p className="text-xs font-semibold text-[#F5F2EB]">{m.name}</p>
                  <p className="mt-1 text-[11px] text-[#8F897D]">
                    {m.category === 'billetera'
                      ? 'Billetera móvil'
                      : m.category === 'banco'
                        ? 'Transferencia bancaria'
                        : 'Pasarela Colombia'}
                  </p>
                  {hasDetail ? (
                    <p className="mt-2 font-mono tabular-nums text-xs text-[#D4AF37] break-all">
                      {m.detail}
                    </p>
                  ) : (
                    <p className="mt-2 text-[11px] text-[#7A7263]">
                      Agrega tu número o cuenta desde el panel
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {hasDetail && (
                    <button
                      type="button"
                      onClick={() => handleCopy(m.id, m.detail.trim())}
                      className="inline-flex items-center gap-1 min-h-[34px] px-2.5 rounded-lg border border-[#2C2820] text-[11px] text-[#E5E0D5] hover:border-[#D4AF37] transition-colors cursor-pointer"
                    >
                      {copiedId === m.id ? (
                        <Check className="w-3 h-3 text-[#D4AF37]" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedId === m.id ? 'Copiado' : 'Copiar'}</span>
                    </button>
                  )}
                  {safeLink && (
                    <a
                      href={safeLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 min-h-[34px] px-2.5 rounded-lg bg-[#D4AF37] text-[#0A0A0A] text-[11px] font-semibold hover:bg-[#E2C258] transition-colors"
                    >
                      <span>Pagar</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
