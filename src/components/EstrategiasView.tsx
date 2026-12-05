import React from 'react';
import { formatCOP } from '../data/abacoData';
import { FinancialProfile, Strategy } from '../types/finance';

interface EstrategiasViewProps {
  profile: FinancialProfile;
  strategies: Strategy[];
  onToggleStrategy: (id: string) => void;
}

export const EstrategiasView: React.FC<EstrategiasViewProps> = ({
  profile,
  strategies,
  onToggleStrategy,
}) => {
  const surplus = Math.max(
    0,
    profile.monthlyIncome - (profile.fixedExpenses + profile.variableExpenses)
  );
  const activeStrategies = strategies.filter((s) => s.active);
  const activeImpact = activeStrategies.reduce((acc, s) => acc + s.annualImpact, 0);
  // Base projected growth matches $59.400.000 (+22.1%) when default $2.4M surplus + $8.2M impact
  const extraYieldBaseline = 2550000;
  const projectedNetWorth =
    profile.netWorth +
    activeImpact +
    (activeStrategies.length > 0 ? extraYieldBaseline : 0);
  const growthPct =
    profile.netWorth > 0
      ? (((projectedNetWorth - profile.netWorth) / profile.netWorth) * 100).toFixed(1)
      : '0.0';
  const impactMillions = (activeImpact / 1000000).toFixed(1).replace(/\.0$/, '');

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Hero: Wealth Strategy Plan */}
      <section aria-labelledby="plan-title" className="animate-3d-in">
        <article className="glass-3d rounded-[28px] p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span
                id="plan-title"
                className="font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                Plan de crecimiento patrimonial
              </span>
              <div className="flex items-center gap-gutter-md flex-wrap">
                <h1 className="font-display text-display-lg text-light-on-surface dark:text-white tabular-nums tracking-tight">
                  {formatCOP(projectedNetWorth)}
                </h1>
                <span className="inline-flex items-center px-3.5 py-1.5 rounded-full clay-btn border border-light-primary/30 dark:border-emerald-300/35 text-light-primary dark:text-emerald-200 font-mono text-mono-sm font-semibold tabular-nums whitespace-nowrap shadow-[0_0_16px_-4px_rgba(45,212,191,0.35)]">
                  +{growthPct}% en 12 meses
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-gutter-md shrink-0">
              <div className="metric-well-emerald rounded-2xl px-gutter-lg py-gutter-md flex flex-col gap-0.5 min-w-[148px]">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Aporte mensual
                </span>
                <span className="font-mono text-headline-md font-bold text-light-primary dark:text-emerald-400 tabular-nums">
                  {formatCOP(surplus)}
                </span>
              </div>
              <div className="metric-well-cyan rounded-2xl px-gutter-lg py-gutter-md flex flex-col gap-0.5 min-w-[148px]">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Impacto extra
                </span>
                <span className="font-mono text-headline-md font-bold text-light-tertiary dark:text-sky-300 tabular-nums">
                  +${impactMillions}M/año
                </span>
              </div>
            </div>
          </div>

          <div className="neu-well border border-light-primary/70 dark:border-emerald-400/80 rounded-2xl px-gutter-lg py-gutter-md flex items-center gap-gutter-md dark:shadow-[inset_0_1px_2px_rgba(167,243,208,0.2),0_0_24px_-8px_rgba(16,185,129,0.45)]">
            <div className="w-10 h-10 rounded-full clay-btn border border-light-primary/40 dark:border-emerald-400/55 flex items-center justify-center text-light-primary dark:text-emerald-300 shrink-0 dark:shadow-[0_0_14px_-2px_rgba(16,185,129,0.5)]">
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                route
              </span>
            </div>
            <p className="font-body text-body-md text-light-on-primary-container dark:text-emerald-200/90 text-pretty">
              Distribuimos tu excedente de{' '}
              <strong className="text-light-on-surface dark:text-white font-semibold tabular-nums">
                {formatCOP(surplus)}/mes
              </strong>{' '}
              en tres frentes: liquidez escalonada, ahorro fiscal y reserva de tranquilidad.
            </p>
          </div>
        </article>
      </section>

      {/* Active Strategies Grid */}
      <section
        aria-labelledby="estrategias-list-title"
        className="flex flex-col gap-gutter-md animate-3d-in"
        style={{ animationDelay: '100ms' }}
      >
        <div className="flex items-center justify-between gap-gutter-sm px-1">
          <h2
            id="estrategias-list-title"
            className="font-headline text-headline-md text-light-on-surface dark:text-white"
          >
            Estrategias recomendadas
          </h2>
          <span className="font-label text-label-sm font-semibold text-light-primary dark:text-emerald-400 tabular-nums">
            {activeStrategies.length} activas · {strategies.length} estrategias
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
          {strategies.map((strategy) => {
            const cardToneClass =
              strategy.iconTone === 'secondary'
                ? 'strategy-card-amber'
                : strategy.iconTone === 'tertiary'
                  ? 'strategy-card-slate'
                  : 'strategy-card-emerald';

            const iconOrbClass =
              strategy.iconTone === 'secondary'
                ? 'border-light-secondary/45 text-light-secondary dark:border-amber-400/55 dark:text-amber-300 dark:shadow-[0_0_16px_-3px_rgba(245,158,11,0.5)]'
                : strategy.iconTone === 'tertiary'
                  ? 'border-light-outline-variant text-light-on-surface-variant dark:border-slate-300/35 dark:text-slate-200 dark:shadow-[0_0_14px_-4px_rgba(148,163,184,0.35)]'
                  : 'border-light-primary/45 text-light-primary dark:border-emerald-400/55 dark:text-emerald-300 dark:shadow-[0_0_16px_-3px_rgba(16,185,129,0.55)]';

            const yieldColorClass =
              strategy.iconTone === 'secondary'
                ? 'text-light-secondary dark:text-amber-400'
                : strategy.iconTone === 'tertiary'
                  ? 'text-light-tertiary dark:text-sky-300'
                  : 'text-light-primary dark:text-emerald-300';

            const wellAccentClass =
              strategy.iconTone === 'secondary'
                ? 'dark:bg-[radial-gradient(circle_at_88%_50%,rgba(245,158,11,0.16),rgba(12,15,22,0.96)_62%)] dark:border-amber-400/20'
                : strategy.iconTone === 'tertiary'
                  ? 'dark:bg-[radial-gradient(circle_at_88%_50%,rgba(56,189,248,0.12),rgba(12,16,24,0.96)_62%)] dark:border-slate-400/20'
                  : 'dark:bg-[radial-gradient(circle_at_88%_50%,rgba(16,185,129,0.14),rgba(12,16,24,0.96)_62%)] dark:border-emerald-400/20';

            const badgeToneClass = strategy.active
              ? strategy.iconTone === 'secondary'
                ? 'border-light-primary/35 text-light-primary dark:border-teal-300/45 dark:text-teal-200 dark:shadow-[0_0_12px_-3px_rgba(45,212,191,0.4)]'
                : 'border-light-primary/40 text-light-primary dark:border-emerald-400/50 dark:text-emerald-300 dark:shadow-[0_0_12px_-3px_rgba(16,185,129,0.45)]'
              : 'border-light-outline-variant text-light-on-surface-variant dark:border-slate-400/35 dark:text-slate-200';

            return (
              <article
                key={strategy.id}
                className={`h-full ${cardToneClass} rounded-[26px] p-gutter-lg flex flex-col justify-between gap-gutter-lg`}
              >
                <div className="flex flex-col gap-gutter-md">
                  <div className="flex items-start justify-between gap-gutter-sm">
                    <div
                      className={`w-11 h-11 rounded-full clay-btn border ${iconOrbClass} flex items-center justify-center shrink-0`}
                    >
                      <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                        {strategy.icon}
                      </span>
                    </div>
                    <span
                      className={`px-3.5 py-1 rounded-full clay-btn border font-label text-label-sm whitespace-nowrap ${badgeToneClass}`}
                    >
                      {strategy.active ? 'Activa' : strategy.inactiveBadge}
                    </span>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <h3 className="font-title text-title-lg font-bold text-light-on-surface dark:text-white">
                      {strategy.title}
                    </h3>
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-slate-300/90 text-pretty">
                      {strategy.description}
                    </p>
                  </div>

                  <div
                    className={`neu-well rounded-2xl px-gutter-md py-gutter-md border border-light-surface-container-lowest ${wellAccentClass} flex items-center justify-between gap-gutter-sm`}
                  >
                    <div className="flex flex-col gap-0.5">
                      <span className="font-label text-label-sm text-light-on-surface-variant dark:text-slate-400">
                        Asignación
                      </span>
                      <span className="font-mono text-title-md font-bold text-light-on-surface dark:text-white tabular-nums">
                        {formatCOP(strategy.allocationMonthly)}/mes
                      </span>
                    </div>
                    <span className={`font-mono text-title-md font-bold ${yieldColorClass} tabular-nums`}>
                      {strategy.yieldLabel}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleStrategy(strategy.id)}
                  className={`w-full py-3 px-4 rounded-full font-label text-label-lg font-bold transition-all duration-150 cursor-pointer whitespace-nowrap ${
                    strategy.active
                      ? 'clay-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'clay-btn text-light-on-surface dark:text-white'
                  }`}
                >
                  {strategy.active ? 'Pausar estrategia' : 'Activar ahora'}
                </button>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
