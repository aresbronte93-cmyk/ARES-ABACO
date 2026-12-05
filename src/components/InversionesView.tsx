import React from 'react';
import {
  calcEffectiveMonthlyPct,
  formatCompactM,
  formatCOP,
} from '../data/abacoData';
import {
  FinancialProfile,
  Opportunity,
  SimulatedPosition,
  ThemeMode,
} from '../types/finance';

interface InversionesViewProps {
  profile: FinancialProfile;
  opportunities: Opportunity[];
  capital: number;
  onCapitalChange: (val: number) => void;
  horizonMonths: 6 | 12;
  onHorizonChange: (months: 6 | 12) => void;
  onSelectOpportunity: (opp: Opportunity) => void;
  positions: SimulatedPosition[];
  onRemovePosition: (id: string) => void;
  theme: ThemeMode;
}

export const InversionesView: React.FC<InversionesViewProps> = ({
  profile,
  opportunities,
  capital,
  onCapitalChange,
  horizonMonths,
  onHorizonChange,
  onSelectOpportunity,
  positions,
  onRemovePosition,
  theme,
}) => {
  const isDark = theme === 'dark';
  const surplus = Math.max(
    0,
    profile.monthlyIncome - (profile.fixedExpenses + profile.variableExpenses)
  );

  const sliderPct = Math.min(100, Math.max(0, ((capital - 1000000) / (20000000 - 1000000)) * 100));

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Simulator Header + Capital & Horizon Controls */}
      <section
        aria-labelledby="inv-title"
        className="glass-3d rounded-[28px] p-gutter-xl flex flex-col gap-gutter-lg animate-3d-in"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
          <div>
            <h1
              id="inv-title"
              className="font-display text-headline-lg-mobile text-light-on-surface dark:text-white font-bold"
            >
              Oportunidades coherentes
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-slate-300/90">
              Rentabilidad mensual, anual, histórico y riesgo según tu excedente de{' '}
              {formatCompactM(surplus)}/mes
            </p>
          </div>
          <span className="self-start md:self-auto inline-flex items-center gap-2 px-4 py-1.5 rounded-full clay-btn border border-light-primary/40 dark:border-teal-400/50 text-light-primary dark:text-teal-200 font-label text-label-lg whitespace-nowrap shrink-0 dark:shadow-[0_0_20px_-4px_rgba(45,212,191,0.4)]">
            <span className="material-symbols-outlined text-title-md text-light-primary dark:text-teal-300" aria-hidden="true">
              verified
            </span>
            Filtro económico activo · {profile.riskProfile}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-lg items-center neu-well border border-light-surface-container-lowest dark:border-slate-300/15 rounded-2xl p-gutter-lg">
          <div className="md:col-span-5 flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-slate-400">
              Monto a proyectar
            </span>
            <span className="font-display text-display-lg-mobile text-light-primary dark:text-emerald-400 tabular-nums font-bold dark:drop-shadow-[0_0_18px_rgba(16,185,129,0.4)]">
              {formatCOP(capital)}
            </span>
          </div>
          <div className="md:col-span-7 flex flex-col gap-gutter-md">
            {/* Custom 3D Crystal Slider */}
            <div className="relative flex items-center h-8 select-none">
              <div className="w-full h-2.5 rounded-full bg-light-surface-container-highest dark:bg-[#0D131D] border border-light-outline-variant/50 dark:border-white/12 shadow-[inset_0_2px_4px_rgba(0,0,0,0.45)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-teal-500 via-emerald-400 to-teal-300 shadow-[0_0_12px_rgba(45,212,191,0.75)]"
                  style={{ width: `${sliderPct}%` }}
                />
              </div>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-7 h-7 rounded-full emerald-gem-thumb flex items-center justify-center"
                style={{ left: `${sliderPct}%` }}
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 overflow-visible">
                  <defs>
                    <linearGradient id="invGemFace" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#CCFBF1" />
                      <stop offset="45%" stopColor="#2DD4BF" />
                      <stop offset="100%" stopColor="#047857" />
                    </linearGradient>
                  </defs>
                  <circle cx="12" cy="12" r="9" fill="url(#invGemFace)" fillOpacity="0.92" />
                  <ellipse cx="9.5" cy="8.5" rx="3.2" ry="1.8" fill="#FFFFFF" fillOpacity="0.7" transform="rotate(-25 9.5 8.5)" />
                </svg>
              </div>
              <input
                id="inv-capital-slider"
                type="range"
                aria-label="Monto a proyectar"
                min={1000000}
                max={20000000}
                step={500000}
                value={capital}
                onChange={(e) => onCapitalChange(Number(e.target.value))}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-xs">
                {[2000000, 5000000, 10000000].map((preset) => {
                  const active = capital === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => onCapitalChange(preset)}
                      className={`px-3.5 py-1.5 rounded-full font-mono text-mono-sm font-bold transition-all duration-150 cursor-pointer whitespace-nowrap ${
                        active
                          ? 'clay-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'clay-btn text-light-on-surface dark:text-slate-200'
                      }`}
                    >
                      ${preset / 1000000}M
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-gutter-xs" role="group" aria-label="Horizonte de proyección">
                {([6, 12] as const).map((m) => {
                  const active = horizonMonths === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => onHorizonChange(m)}
                      className={`px-3.5 py-1.5 rounded-full font-label text-label-sm font-bold transition-all duration-150 cursor-pointer whitespace-nowrap ${
                        active
                          ? 'clay-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'clay-btn text-light-on-surface dark:text-slate-200'
                      }`}
                    >
                      {m} meses
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Opportunities Detailed Grid */}
      {opportunities.length === 0 ? (
        <section
          aria-label="Listado de oportunidades"
          className="glass-3d rounded-[26px] p-gutter-xl text-center animate-3d-in"
          style={{ animationDelay: '100ms' }}
        >
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            No hay inversiones públicas disponibles en este momento. Publica nuevas opciones desde
            el panel de Administración.
          </p>
        </section>
      ) : (
        <section
          aria-label="Listado de oportunidades"
          className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch animate-3d-in"
          style={{ animationDelay: '100ms' }}
        >
          {opportunities.map((opp, idx) => {
            const totalGain = Math.round(capital * opp.annualRate * (horizonMonths / 12));
            const monthlyGain = Math.round((capital * opp.annualRate) / 12);
            const monthlyPct = calcEffectiveMonthlyPct(opp.annualRate);
            const isSecondary = opp.accentTone === 'secondary';
            const isCyanHighlight = !isSecondary && idx === 1;

            const cardClass = isSecondary
              ? 'strategy-card-amber'
              : isCyanHighlight
                ? 'strategy-card-slate dark:border-teal-300/35'
                : 'strategy-card-emerald';

            const badgeClass = isSecondary
              ? 'border-light-secondary/45 text-light-secondary dark:border-amber-400/50 dark:text-amber-300 dark:shadow-[0_0_12px_-3px_rgba(245,158,11,0.4)]'
              : isCyanHighlight
                ? 'border-light-tertiary/45 text-light-tertiary dark:border-cyan-300/55 dark:text-cyan-200 dark:shadow-[0_0_14px_-3px_rgba(34,211,238,0.45)]'
                : 'border-light-primary/45 text-light-primary dark:border-emerald-400/50 dark:text-emerald-300 dark:shadow-[0_0_12px_-3px_rgba(16,185,129,0.45)]';

            const wellClass = isSecondary
              ? 'dark:bg-[radial-gradient(circle_at_86%_50%,rgba(245,158,11,0.18),rgba(14,15,20,0.96)_64%)] dark:border-amber-400/30'
              : isCyanHighlight
                ? 'dark:bg-[radial-gradient(circle_at_68%_18%,rgba(45,212,191,0.28),rgba(12,18,26,0.95)_68%)] dark:border-teal-300/55 dark:shadow-[inset_0_1px_4px_rgba(153,246,228,0.4),0_0_24px_-6px_rgba(45,212,191,0.38)]'
                : 'dark:bg-[radial-gradient(circle_at_86%_50%,rgba(16,185,129,0.16),rgba(12,16,24,0.96)_64%)] dark:border-emerald-400/28';

            const gainColorClass = isSecondary
              ? 'text-light-secondary dark:text-amber-400'
              : isCyanHighlight
                ? 'text-light-tertiary dark:text-teal-300'
                : 'text-light-primary dark:text-emerald-300';

            return (
              <article
                key={opp.id}
                className={`h-full ${cardClass} rounded-[26px] p-gutter-lg flex flex-col justify-between gap-gutter-lg`}
              >
                <div className="flex flex-col gap-gutter-md">
                  <header className="flex items-start justify-between gap-gutter-sm">
                    <div>
                      <h2 className="font-title text-title-lg font-bold text-light-on-surface dark:text-white">
                        {opp.name}
                      </h2>
                      <span className="font-body text-body-sm text-light-on-surface-variant dark:text-slate-300/85">
                        {opp.subtitleInv}
                      </span>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full clay-btn border font-label text-label-sm shrink-0 whitespace-nowrap ${badgeClass}`}
                    >
                      {opp.riskLabel}
                    </span>
                  </header>

                  <div
                    className={`neu-well border border-light-surface-container-lowest ${wellClass} rounded-2xl p-gutter-md flex items-center justify-between gap-gutter-sm`}
                  >
                    <div className="flex flex-col gap-1">
                      <span className="font-label text-label-sm text-light-on-surface-variant dark:text-slate-300">
                        Proyección a {horizonMonths} meses
                      </span>
                      <span className={`font-display text-headline-lg-mobile font-bold tabular-nums ${gainColorClass}`}>
                        +{formatCOP(totalGain)}
                      </span>
                      <span className="font-mono text-mono-sm tabular-nums text-light-on-surface-variant dark:text-slate-300">
                        +{formatCOP(monthlyGain)} / mes (+{monthlyPct}%)
                      </span>
                    </div>

                    {/* Mini 3D Isometric Extruded Crystal Bars */}
                    <svg viewBox="0 0 54 40" className="w-14 h-10 shrink-0 overflow-visible" aria-hidden="true">
                      <defs>
                        <filter id={`emitInv-${idx}`} x="-35%" y="-35%" width="170%" height="170%">
                          <feDropShadow
                            dx="0"
                            dy="0"
                            stdDeviation="2.8"
                            floodColor={
                              isSecondary
                                ? isDark
                                  ? '#F59E0B'
                                  : '#D97706'
                                : isCyanHighlight
                                  ? '#22D3EE'
                                  : '#10B981'
                            }
                            floodOpacity={isDark ? '0.8' : '0.45'}
                          />
                        </filter>
                      </defs>
                      {isSecondary ? (
                        <>
                          <rect
                            x="4"
                            y="24"
                            width="8"
                            height="14"
                            fill={isDark ? '#B45309' : '#D97706'}
                            fillOpacity={isDark ? '0.45' : '0.32'}
                          />
                          <polygon
                            points="12,24 15,21 15,35 12,38"
                            fill={isDark ? '#451A03' : '#92400E'}
                            fillOpacity={isDark ? '0.95' : '0.25'}
                          />
                          <polygon
                            points="4,24 7,21 15,21 12,24"
                            fill={isDark ? '#FDE68A' : '#FFFFFF'}
                            fillOpacity={isDark ? '0.55' : '0.85'}
                          />
                          <rect
                            x="20"
                            y="14"
                            width="8"
                            height="24"
                            fill="#D97706"
                            fillOpacity={isDark ? '0.62' : '0.48'}
                          />
                          <polygon
                            points="28,14 31,11 31,35 28,38"
                            fill={isDark ? '#451A03' : '#92400E'}
                            fillOpacity={isDark ? '0.95' : '0.35'}
                          />
                          <polygon
                            points="20,14 23,11 31,11 28,14"
                            fill={isDark ? '#FDE68A' : '#FFFFFF'}
                            fillOpacity={isDark ? '0.65' : '0.85'}
                          />
                          <g filter={`url(#emitInv-${idx})`}>
                            <rect x="36" y="4" width="8" height="34" fill={isDark ? '#FBBF24' : '#D97706'} />
                            <polygon points="44,4 47,1 47,35 44,38" fill={isDark ? '#B45309' : '#92400E'} />
                            <polygon
                              points="36,4 39,1 47,1 44,4"
                              fill="#FEF3C7"
                              fillOpacity={isDark ? '0.92' : '0.95'}
                            />
                          </g>
                        </>
                      ) : (
                        <>
                          <rect
                            x="4"
                            y={idx === 0 ? 22 : 20}
                            width="8"
                            height={idx === 0 ? 16 : 18}
                            fill={isCyanHighlight ? '#0891B2' : '#0D9488'}
                            fillOpacity={isDark ? '0.42' : '0.32'}
                          />
                          <polygon
                            points={idx === 0 ? '12,22 15,19 15,35 12,38' : '12,20 15,17 15,35 12,38'}
                            fill={isCyanHighlight ? (isDark ? '#083344' : '#0E7490') : isDark ? '#042F2E' : '#006A53'}
                            fillOpacity={isDark ? '0.95' : '0.25'}
                          />
                          <polygon
                            points={idx === 0 ? '4,22 7,19 15,19 12,22' : '4,20 7,17 15,17 12,20'}
                            fill={isCyanHighlight ? (isDark ? '#A5F3FC' : '#FFFFFF') : isDark ? '#99F6E4' : '#FFFFFF'}
                            fillOpacity={isDark ? '0.55' : '0.85'}
                          />
                          <rect
                            x="20"
                            y={idx === 0 ? 15 : 13}
                            width="8"
                            height={idx === 0 ? 23 : 25}
                            fill={isCyanHighlight ? '#06B6D4' : '#0D9488'}
                            fillOpacity={isDark ? '0.6' : '0.48'}
                          />
                          <polygon
                            points={idx === 0 ? '28,15 31,12 31,35 28,38' : '28,13 31,10 31,35 28,38'}
                            fill={isCyanHighlight ? (isDark ? '#083344' : '#0E7490') : isDark ? '#042F2E' : '#006A53'}
                            fillOpacity={isDark ? '0.95' : '0.35'}
                          />
                          <polygon
                            points={idx === 0 ? '20,15 23,12 31,12 28,15' : '20,13 23,10 31,10 28,13'}
                            fill={isCyanHighlight ? (isDark ? '#A5F3FC' : '#FFFFFF') : isDark ? '#99F6E4' : '#FFFFFF'}
                            fillOpacity={isDark ? '0.68' : '0.85'}
                          />
                          <g filter={`url(#emitInv-${idx})`}>
                            <rect
                              x="36"
                              y={idx === 0 ? 7 : 5}
                              width="8"
                              height={idx === 0 ? 31 : 33}
                              fill={isCyanHighlight ? (isDark ? '#22D3EE' : '#0284C7') : isDark ? '#34D399' : '#10B981'}
                            />
                            <polygon
                              points={idx === 0 ? '44,7 47,4 47,35 44,38' : '44,5 47,2 47,35 44,38'}
                              fill={isCyanHighlight ? (isDark ? '#0E7490' : '#0369A1') : isDark ? '#047857' : '#006A53'}
                            />
                            <polygon
                              points={idx === 0 ? '36,7 39,4 47,4 44,7' : '36,5 39,2 47,2 44,5'}
                              fill={isCyanHighlight ? '#ECFEFF' : isDark ? '#ECFDF5' : '#99F6E4'}
                              fillOpacity={isDark ? '0.92' : '0.95'}
                            />
                          </g>
                        </>
                      )}
                    </svg>
                  </div>

                  <div className="flex flex-col gap-gutter-xs px-1">
                    <div className="flex items-center justify-between">
                      <span className="font-body text-body-sm text-light-on-surface-variant dark:text-slate-400">
                        {opp.rateMetricLabel}
                      </span>
                      <span className="font-mono text-mono-sm font-bold text-light-on-surface dark:text-white tabular-nums">
                        {opp.rateDisplayInv}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-body text-body-sm text-light-on-surface-variant dark:text-slate-400">
                        {opp.historyLabel}
                      </span>
                      <span className="font-mono text-mono-sm font-bold text-light-on-surface dark:text-white tabular-nums">
                        {opp.historyValue}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-body text-body-sm text-light-on-surface-variant dark:text-slate-400">
                        {opp.coherenceLabel}
                      </span>
                      <span
                        className={`font-label text-label-sm font-semibold ${
                          isSecondary
                            ? 'text-light-secondary dark:text-amber-400'
                            : isCyanHighlight
                              ? 'text-light-tertiary dark:text-teal-300'
                              : 'text-light-primary dark:text-emerald-400'
                        }`}
                      >
                        {opp.coherenceValue}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectOpportunity(opp)}
                  className={`w-full py-3 px-4 rounded-full font-label text-label-lg font-bold cursor-pointer whitespace-nowrap ${
                    isSecondary
                      ? 'clay-btn text-light-on-surface dark:text-white'
                      : 'clay-primary text-light-on-primary dark:text-dark-on-primary'
                  }`}
                >
                  {opp.ctaInv}
                </button>
              </article>
            );
          })}
        </section>
      )}

      {/* Registered Simulations (when user creates projections) */}
      {positions.length > 0 && (
        <section
          aria-labelledby="sim-list-title"
          className="glass-3d rounded-2xl p-gutter-lg flex flex-col gap-gutter-md animate-3d-in"
        >
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2
              id="sim-list-title"
              className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface"
            >
              Proyecciones registradas
            </h2>
            <span className="font-label text-label-sm text-light-primary dark:text-dark-primary tabular-nums">
              {positions.length} {positions.length === 1 ? 'simulación' : 'simulaciones'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
            {positions.map((pos) => (
              <div
                key={pos.id}
                className="neu-well rounded-xl p-gutter-md border border-light-surface-container-lowest dark:border-dark-outline-variant flex items-center justify-between gap-gutter-sm"
              >
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                    {pos.name}
                  </span>
                  <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary tabular-nums">
                    {formatCOP(pos.amount)} · +{formatCOP(pos.projectedGain)} ({pos.months}m)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onRemovePosition(pos.id)}
                  aria-label={`Eliminar simulación de ${pos.name}`}
                  className="w-8 h-8 rounded-full clay-btn flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error shrink-0 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    delete
                  </span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
