import React, { useState } from 'react';
import { calcEffectiveMonthlyPct, formatCOP } from '../data/abacoData';
import { Opportunity, RiskProfile } from '../types/finance';

interface InvestmentModalProps {
  opportunity: Opportunity | null;
  initialAmount: number;
  initialMonths: 6 | 12;
  surplus: number;
  riskProfile: RiskProfile;
  onClose: () => void;
  onConfirmSimulation: (opportunity: Opportunity, amount: number, months: 6 | 12, gain: number) => void;
}

export const InvestmentModal: React.FC<InvestmentModalProps> = ({
  opportunity,
  initialAmount,
  initialMonths,
  surplus,
  riskProfile,
  onClose,
  onConfirmSimulation,
}) => {
  const [amount, setAmount] = useState(initialAmount);
  const [months, setMonths] = useState<6 | 12>(initialMonths);

  if (!opportunity) return null;

  const totalGain = Math.round(amount * opportunity.annualRate * (months / 12));
  const monthlyGain = Math.round((amount * opportunity.annualRate) / 12);
  const monthlyPct = calcEffectiveMonthlyPct(opportunity.annualRate);
  const finalBalance = amount + totalGain;
  const maxSurplusBusiness = Math.round(surplus * 0.2);
  const isOverConservative =
    riskProfile === 'Conservador' && opportunity.riskLevel === 'moderado';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-opp-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg glass-3d rounded-2xl p-gutter-xl flex flex-col gap-gutter-lg animate-3d-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-gutter-md">
          <div>
            <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
              Simulador de asignación · {opportunity.riskLabel}
            </span>
            <h2
              id="modal-opp-title"
              className="font-display text-headline-md text-light-on-surface dark:text-dark-on-surface mt-0.5"
            >
              {opportunity.name}
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              {opportunity.description}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar simulador"
            className="w-9 h-9 rounded-full clay-btn flex items-center justify-center text-light-on-surface dark:text-dark-on-surface shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        {isOverConservative && (
          <div className="neu-well rounded-xl p-gutter-md border border-light-secondary dark:border-dark-secondary flex items-start gap-gutter-sm">
            <span
              className="material-symbols-outlined text-title-lg text-light-secondary dark:text-dark-secondary shrink-0"
              aria-hidden="true"
            >
              info
            </span>
            <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
              Tu perfil actual es <strong>Conservador</strong>. Esta alternativa de riesgo moderado sugiere destinar máximo{' '}
              <strong className="font-mono">{formatCOP(maxSurplusBusiness)}</strong> de tu excedente mensual.
            </p>
          </div>
        )}

        <div className="neu-well rounded-xl p-gutter-md border border-light-surface-container-lowest dark:border-dark-outline-variant flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Capital a simular
            </span>
            <span className="font-mono text-headline-md text-light-primary dark:text-dark-primary tabular-nums">
              {formatCOP(amount)}
            </span>
          </div>

          <input
            type="range"
            aria-label="Capital a simular"
            min={1000000}
            max={20000000}
            step={500000}
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
            className="w-full h-1.5 rounded-full accent-light-primary dark:accent-dark-primary cursor-pointer"
          />

          <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
            <div className="flex items-center gap-gutter-xs">
              {[2000000, 5000000, 10000000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(preset)}
                  className={`px-3 py-1 rounded-full border font-mono text-mono-sm transition-all cursor-pointer ${
                    amount === preset
                      ? 'border-light-primary bg-light-primary text-light-on-primary dark:border-dark-primary dark:bg-dark-primary dark:text-dark-on-primary'
                      : 'border-light-outline-variant bg-light-surface-container text-light-on-surface dark:border-dark-outline-variant dark:bg-dark-surface-container dark:text-dark-on-surface'
                  }`}
                >
                  ${preset / 1000000}M
                </button>
              ))}
            </div>

            <div className="flex items-center gap-gutter-xs" role="group" aria-label="Plazo">
              {([6, 12] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMonths(m)}
                  className={`px-3 py-1 rounded-full border font-label text-label-sm transition-all cursor-pointer ${
                    months === m
                      ? 'border-light-primary bg-light-primary text-light-on-primary dark:border-dark-primary dark:bg-dark-primary dark:text-dark-on-primary'
                      : 'border-light-outline-variant bg-light-surface-container text-light-on-surface dark:border-dark-outline-variant dark:bg-dark-surface-container dark:text-dark-on-surface'
                  }`}
                >
                  {m} meses
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-gutter-sm">
          <div className="neu-well rounded-xl p-gutter-md border border-light-surface-container-lowest dark:border-dark-outline-variant">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block">
              Rendimiento
            </span>
            <span
              className={`font-mono text-title-md tabular-nums ${
                opportunity.accentTone === 'secondary'
                  ? 'text-light-secondary dark:text-dark-secondary'
                  : 'text-light-primary dark:text-dark-primary'
              }`}
            >
              +{formatCOP(totalGain)}
            </span>
          </div>
          <div className="neu-well rounded-xl p-gutter-md border border-light-surface-container-lowest dark:border-dark-outline-variant">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block">
              Flujo mensual
            </span>
            <span className="font-mono text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
              +{formatCOP(monthlyGain)}
            </span>
          </div>
          <div className="neu-well rounded-xl p-gutter-md border border-light-surface-container-lowest dark:border-dark-outline-variant">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block">
              Capital final
            </span>
            <span className="font-mono text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {formatCOP(finalBalance)}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-gutter-md text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <span>
            Equivalente mensual: <strong className="font-mono">+{monthlyPct}%</strong>
          </span>
          <span>
            {opportunity.historyLabel}: <strong className="font-mono">{opportunity.historyValue}</strong>
          </span>
        </div>

        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 px-4 rounded-xl clay-btn text-light-on-surface dark:text-dark-on-surface font-label text-label-lg cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => onConfirmSimulation(opportunity, amount, months, totalGain)}
            className="flex-1 py-2.5 px-4 rounded-xl clay-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer"
          >
            Registrar proyección
          </button>
        </div>
      </div>
    </div>
  );
};
