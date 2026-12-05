import React from 'react';
import { formatCOP } from '../data/abacoData';
import { FinancialProfile, Opportunity, TabId, ThemeMode } from '../types/finance';

interface ResumenViewProps {
  profile: FinancialProfile;
  opportunities: Opportunity[];
  capital: number;
  onCapitalChange: (val: number) => void;
  onNavigate: (tab: TabId) => void;
  onSelectOpportunity: (opp: Opportunity) => void;
  theme: ThemeMode;
}

const BAR_BASE_HEIGHTS = [30, 36, 40, 48, 54, 60, 66, 72, 76, 82, 88, 94];

export const ResumenView: React.FC<ResumenViewProps> = ({
  profile,
  opportunities,
  capital,
  onCapitalChange,
  onNavigate,
  onSelectOpportunity,
  theme,
}) => {
  const isDark = theme === 'dark';
  const totalExpenses = profile.fixedExpenses + profile.variableExpenses;
  const surplus = Math.max(0, profile.monthlyIncome - totalExpenses);
  const surplusPct = profile.monthlyIncome > 0
    ? Number(((surplus / profile.monthlyIncome) * 100).toFixed(1))
    : 0;
  const expensesPct = Number((100 - surplusPct).toFixed(1));

  const ringCircumference = 232.5;
  const ringOffset = Number(
    (ringCircumference * (1 - Math.min(100, profile.liquidityHealthPct) / 100)).toFixed(1)
  );

  // Scale isometric chart slightly with capital while preserving exact 5M baseline geometry
  const scaleFactor = 0.78 + ((capital - 1000000) / 19000000) * 0.36;
  const baselineY = 106;

  const barCoords = BAR_BASE_HEIGHTS.map((baseH, idx) => {
    const x = 20 + idx * 50;
    const h = Math.min(98, Math.max(18, Math.round(baseH * (scaleFactor / 0.8558))));
    const y = baselineY - h;
    return { x, y, h, isLast: idx === BAR_BASE_HEIGHTS.length - 1 };
  });

  const primaryLinePoints = barCoords
    .map((b) => `${b.x + 11},${Math.max(4, b.y - 6)}`)
    .join(' L ');
  const secondaryLinePoints = barCoords
    .map((b) => `${b.x + 11},${Math.min(100, b.y + 2)}`)
    .join(' L ');

  const featuredOpp =
    opportunities.find((opp) => opp.isFeaturedAlert) || opportunities[0] || null;
  const featuredAnnualGain = featuredOpp ? Math.round(capital * featuredOpp.annualRate) : 0;
  const featuredTermText = featuredOpp
    ? featuredOpp.termDays > 0
      ? `${featuredOpp.riskLabel} · ${featuredOpp.termDays} días`
      : `${featuredOpp.riskLabel} · Liquidez diaria`
    : 'Catálogo en actualización';

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* 1. Pulso Financiero + Alerta Inteligente */}
      <section
        aria-labelledby="pulso-title"
        className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch animate-3d-in"
      >
        {/* Pulso Financiero Card */}
        <article className="lg:col-span-7 glass-3d rounded-2xl p-gutter-xl flex flex-col justify-between gap-gutter-lg">
          <div className="flex items-center justify-between gap-gutter-sm">
            <h1
              id="pulso-title"
              className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface"
            >
              Pulso Financiero
            </h1>
            <span className="px-3 py-1 rounded-full clay-btn text-light-primary dark:text-dark-tertiary font-label text-label-sm whitespace-nowrap shrink-0">
              Tendencia positiva
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-gutter-xl">
            {/* 3D Extruded Torus Ring Gauge */}
            <div className="relative w-28 h-28 shrink-0 flex items-center justify-center rounded-full neu-well border border-light-surface-container-lowest dark:border-dark-outline-variant">
              <svg
                viewBox="0 0 100 100"
                className="w-24 h-24 -rotate-90 overflow-visible"
                role="img"
                aria-label={`Salud de liquidez ${profile.liquidityHealthPct}%`}
              >
                <defs>
                  <filter id="ringGlowPanel" x="-40%" y="-40%" width="180%" height="180%">
                    <feDropShadow
                      dx="0"
                      dy="4"
                      stdDeviation={isDark ? '4' : '3'}
                      floodColor={isDark ? '#10B981' : '#0D9488'}
                      floodOpacity={isDark ? '0.65' : '0.45'}
                    />
                  </filter>
                  <linearGradient id="ringGradPanel" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={isDark ? '#99F6E4' : '#2DD4BF'} />
                    <stop offset="45%" stopColor={isDark ? '#2DD4BF' : '#10B981'} />
                    <stop offset="100%" stopColor={isDark ? '#047857' : '#006A53'} />
                  </linearGradient>
                </defs>
                <circle
                  cx="50"
                  cy="50"
                  r="37"
                  fill="none"
                  stroke={isDark ? '#12161F' : '#DCE4E1'}
                  strokeWidth="14"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="37"
                  fill="none"
                  stroke="url(#ringGradPanel)"
                  strokeWidth="13"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  filter="url(#ringGlowPanel)"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="37"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity={isDark ? '0.45' : '0.65'}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeDasharray="70 180"
                  strokeDashoffset="-8"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-headline-md text-light-primary dark:text-dark-primary tabular-nums">
                  {profile.liquidityHealthPct}%
                </span>
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Liquidez
                </span>
              </div>
            </div>

            <div className="flex-1 flex flex-col gap-gutter-sm w-full">
              <div className="flex flex-col">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Patrimonio neto actual
                </span>
                <div className="flex items-center gap-gutter-sm flex-wrap">
                  <span className="font-display text-display-lg-mobile text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {formatCOP(profile.netWorth)}
                  </span>
                  <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary tabular-nums">
                    +{profile.monthlyGrowthPct}% mes
                  </span>
                </div>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                Salud de liquidez óptima (
                <strong className="text-light-on-surface dark:text-dark-on-surface">
                  {profile.coveredMonths.toFixed(1)} meses
                </strong>{' '}
                cubiertos). Tu excedente mensual de{' '}
                <strong className="text-light-primary dark:text-dark-primary tabular-nums">
                  {formatCOP(surplus)}
                </strong>{' '}
                está listo para invertirse.
              </p>
            </div>
          </div>
        </article>

        {/* Alerta Inteligente Card */}
        <article className="lg:col-span-5 glass-3d-amber rounded-2xl p-gutter-xl flex flex-col justify-between gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <svg viewBox="0 0 28 28" className="w-6 h-6 shrink-0 overflow-visible" aria-hidden="true">
                <defs>
                  <linearGradient id="warn3dPanel" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={isDark ? '#FDE68A' : '#FCD34D'} />
                    <stop offset="50%" stopColor={isDark ? '#F59E0B' : '#D97706'} />
                    <stop offset="100%" stopColor={isDark ? '#B45309' : '#92400E'} />
                  </linearGradient>
                  <filter id="warnGlowPanel" x="-30%" y="-30%" width="160%" height="160%">
                    <feDropShadow
                      dx="0"
                      dy="2"
                      stdDeviation={isDark ? '2.5' : '2'}
                      floodColor={isDark ? '#F59E0B' : '#B45309'}
                      floodOpacity={isDark ? '0.55' : '0.35'}
                    />
                  </filter>
                </defs>
                <path
                  d="M14 3L26 23H2L14 3Z"
                  fill="url(#warn3dPanel)"
                  stroke={isDark ? '#FEF3C7' : '#FFFFFF'}
                  strokeOpacity={isDark ? '0.6' : '0.7'}
                  strokeWidth="1"
                  strokeLinejoin="round"
                  filter="url(#warnGlowPanel)"
                />
                <rect x="13" y="10" width="2" height="6" rx="1" fill={isDark ? '#2B1700' : '#FFFFFF'} />
                <circle cx="14" cy="19" r="1.2" fill={isDark ? '#2B1700' : '#FFFFFF'} />
              </svg>
              <span className="font-title text-title-md text-light-on-secondary-container dark:text-dark-secondary">
                Alerta Inteligente
              </span>
            </div>
            <span className="font-mono text-mono-sm text-light-secondary dark:text-dark-secondary tabular-nums">
              {featuredOpp ? `+${featuredOpp.rateDisplayPanel}` : '—'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-gutter-md">
            {featuredOpp ? (
              <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface text-pretty">
                Oportunidad coherente detectada:{' '}
                <strong className="text-light-secondary dark:text-dark-secondary">
                  {featuredOpp.name}
                </strong>{' '}
                protege tu reserva y suma{' '}
                <strong className="text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  +{formatCOP(featuredAnnualGain)}/año
                </strong>
                .
              </p>
            ) : (
              <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface text-pretty">
                No hay oportunidades de inversión publicadas actualmente. Activa o publica nuevas
                opciones desde Administración.
              </p>
            )}
            <svg
              viewBox="0 0 80 40"
              className="w-20 h-10 shrink-0 overflow-visible"
              role="img"
              aria-label="Tendencia alcista 3D"
            >
              <defs>
                <filter id="sparkPanel" x="-30%" y="-30%" width="160%" height="160%">
                  <feDropShadow
                    dx="0"
                    dy="2"
                    stdDeviation={isDark ? '2' : '1.5'}
                    floodColor={isDark ? '#F59E0B' : '#B45309'}
                    floodOpacity={isDark ? '0.65' : '0.35'}
                  />
                </filter>
                <radialGradient id="sparkDotPanel" cx="35%" cy="35%" r="65%">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="50%" stopColor={isDark ? '#2DD4BF' : '#10B981'} />
                  <stop offset="100%" stopColor={isDark ? '#059669' : '#006A53'} />
                </radialGradient>
              </defs>
              <path
                d="M 4 34 L 22 28 L 40 24 L 58 14 L 76 6"
                fill="none"
                stroke={isDark ? '#F59E0B' : '#B45309'}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                filter="url(#sparkPanel)"
              />
              <circle cx="76" cy="6" r="4.5" fill="url(#sparkDotPanel)" />
            </svg>
          </div>

          <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs">
            <span className="font-label text-label-sm text-light-on-secondary-container dark:text-dark-secondary/90">
              {featuredTermText}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('inversiones')}
              className="inline-flex items-center justify-center px-5 py-1.5 rounded-full clay-btn text-light-on-surface dark:text-white font-label text-label-lg cursor-pointer whitespace-nowrap shrink-0"
            >
              Detalles
            </button>
          </div>
        </article>
      </section>

      {/* 2. Ingresos, Gastos y Excedente Invertible */}
      <section
        aria-labelledby="flujo-title"
        className="glass-3d rounded-2xl p-gutter-lg flex flex-col gap-gutter-md animate-3d-in"
        style={{ animationDelay: '80ms' }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm flex-wrap">
            <h2
              id="flujo-title"
              className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface"
            >
              Ingresos, gastos y excedente
            </h2>
            <span className="px-2.5 py-0.5 rounded-full clay-btn text-light-primary dark:text-dark-tertiary font-label text-label-sm tabular-nums">
              {surplusPct}% libre
            </span>
          </div>
          <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Promedio últimos 3 meses
          </span>
        </div>

        <div className="relative">
          {/* Flowing translucent cashflow glass ribbon */}
          <svg
            viewBox="0 0 900 90"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none hidden sm:block absolute -bottom-3 inset-x-0 w-full h-16 z-10 overflow-visible"
          >
            <defs>
              <linearGradient id="cashRibbonGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={isDark ? '#94A3B8' : '#64748B'} stopOpacity="0.06" />
                <stop offset="40%" stopColor={isDark ? '#E2E8F0' : '#94A3B8'} stopOpacity={isDark ? '0.28' : '0.18'} />
                <stop offset="72%" stopColor={isDark ? '#5EEAD4' : '#10B981'} stopOpacity={isDark ? '0.35' : '0.22'} />
                <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M 10 42 C 180 68, 340 74, 490 54 C 580 42, 650 34, 880 42 L 880 56 C 650 52, 570 68, 480 76 C 320 88, 150 74, 10 52 Z"
              fill="url(#cashRibbonGrad)"
            />
            <path
              d="M 20 46 C 185 70, 345 76, 490 55 C 580 43, 650 36, 860 44"
              fill="none"
              stroke={isDark ? '#E2E8F0' : '#0D9488'}
              strokeOpacity={isDark ? '0.35' : '0.24'}
              strokeWidth="1.2"
            />
          </svg>

          <div className="relative grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
            <div className="neu-well rounded-2xl p-gutter-md border border-light-surface-container-lowest dark:border-dark-outline-variant/80 flex items-center justify-between gap-gutter-sm">
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Ingresos
                </span>
                <span className="font-mono text-title-lg text-light-on-surface dark:text-white tabular-nums">
                  {formatCOP(profile.monthlyIncome)}
                </span>
              </div>
              <div className="w-9 h-9 rounded-full clay-btn flex items-center justify-center text-light-primary dark:text-slate-300 shrink-0">
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  arrow_downward
                </span>
              </div>
            </div>

            <div className="neu-well rounded-2xl p-gutter-md border border-light-surface-container-lowest dark:border-dark-outline-variant/80 flex items-center justify-between gap-gutter-sm">
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Gastos totales
                </span>
                <span className="font-mono text-title-lg text-light-on-surface dark:text-white tabular-nums">
                  {formatCOP(totalExpenses)}
                </span>
              </div>
              <div className="w-9 h-9 rounded-full clay-btn flex items-center justify-center text-light-secondary dark:text-dark-secondary shrink-0">
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  arrow_upward
                </span>
              </div>
            </div>

            <div className="surplus-glow-card rounded-2xl p-gutter-md flex items-center justify-between gap-gutter-sm">
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-label-sm text-light-primary dark:text-emerald-300">
                  Excedente invertible
                </span>
                <span className="font-mono text-title-lg text-light-primary dark:text-emerald-300 tabular-nums">
                  {formatCOP(surplus)}
                </span>
              </div>
              <div className="w-9 h-9 rounded-full clay-btn border border-emerald-400/50 flex items-center justify-center text-light-primary dark:text-emerald-300 shrink-0">
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  savings
                </span>
              </div>
            </div>
          </div>
        </div>

        <div
          className="w-full h-2 rounded-full neu-well overflow-hidden flex p-0.5 mt-1"
          role="img"
          aria-label={`${expensesPct}% gastos y ${surplusPct}% excedente invertible`}
        >
          <div
            className="bg-light-outline-variant dark:bg-slate-800/80 h-full rounded-l-full transition-all duration-500"
            style={{ width: `${expensesPct}%` }}
          />
          <div
            className="bg-light-primary dark:bg-emerald-400 h-full rounded-r-full transition-all duration-500 shadow-[0_0_12px_rgba(16,185,129,0.7)]"
            style={{ width: `${surplusPct}%` }}
          />
        </div>
      </section>

      {/* 3. Simulador de Escenarios y Oportunidades */}
      <section
        aria-labelledby="simulador-title"
        className="glass-3d rounded-2xl p-gutter-xl flex flex-col gap-gutter-lg animate-3d-in"
        style={{ animationDelay: '160ms' }}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
          <div>
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Simulador de Escenarios
            </span>
            <h2
              id="simulador-title"
              className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface"
            >
              Proyección de Flujo e Inversión 12M
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span className="font-mono text-headline-md text-light-primary dark:text-emerald-400 tabular-nums">
              {formatCOP(capital)}
            </span>
            {[2000000, 5000000, 10000000].map((preset) => {
              const active = capital === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onCapitalChange(preset)}
                  className={`px-3 py-1 rounded-full font-mono text-mono-sm transition-all duration-120 cursor-pointer whitespace-nowrap ${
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
        </div>

        {/* Custom 3D Emerald Crystal Range Slider */}
        <div className="relative h-8 flex items-center">
          <div className="w-full h-2 rounded-full neu-well border border-light-outline-variant/60 dark:border-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500/80 via-teal-400 to-emerald-300 shadow-[0_0_12px_rgba(45,212,191,0.7)] transition-all duration-75"
              style={{
                width: `${((capital - 1000000) / (20000000 - 1000000)) * 100}%`,
              }}
            />
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-lg emerald-gem-thumb flex items-center justify-center"
            style={{
              left: `${((capital - 1000000) / (20000000 - 1000000)) * 100}%`,
            }}
          >
            <svg viewBox="0 0 20 20" className="w-5 h-5">
              <defs>
                <linearGradient id="gemFacetTop" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#D1FAE5" />
                  <stop offset="100%" stopColor="#10B981" />
                </linearGradient>
                <linearGradient id="gemFacetSide" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#34D399" />
                  <stop offset="100%" stopColor="#047857" />
                </linearGradient>
              </defs>
              <polygon points="10,2 17,6 10,10 3,6" fill="url(#gemFacetTop)" />
              <polygon points="3,6 10,10 10,18 3,14" fill="url(#gemFacetSide)" />
              <polygon points="17,6 10,10 10,18 17,14" fill="#065F46" />
            </svg>
          </div>
          <input
            id="capital-slider"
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

        {/* Isometric Frosted Crystal 3D Bar Chart + Glowing Emerald Leader */}
        <div className="w-full neu-well rounded-2xl p-gutter-md border border-light-surface-container-lowest dark:border-white/10">
          <svg
            viewBox="0 0 600 118"
            className="w-full h-32 overflow-visible"
            role="img"
            aria-label="Proyección de flujo 3D isométrica a 12 meses"
          >
            <defs>
              <linearGradient id="isoFrontP" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor={isDark ? '#E2E8F0' : '#0D9488'}
                  stopOpacity={isDark ? '0.28' : '0.32'}
                />
                <stop
                  offset="100%"
                  stopColor={isDark ? '#334155' : '#006A53'}
                  stopOpacity={isDark ? '0.08' : '0.12'}
                />
              </linearGradient>
              <linearGradient id="isoSideP" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor={isDark ? '#94A3B8' : '#006A53'}
                  stopOpacity={isDark ? '0.2' : '0.24'}
                />
                <stop
                  offset="100%"
                  stopColor={isDark ? '#0F172A' : '#006A53'}
                  stopOpacity={isDark ? '0.08' : '0.1'}
                />
              </linearGradient>
              <linearGradient id="isoActiveP" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={isDark ? '#6EE7B7' : '#10B981'} stopOpacity="0.98" />
                <stop
                  offset="100%"
                  stopColor={isDark ? '#059669' : '#006A53'}
                  stopOpacity={isDark ? '0.82' : '0.88'}
                />
              </linearGradient>
              <filter id="glowLineP" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow
                  dx="0"
                  dy="1"
                  stdDeviation={isDark ? '3.5' : '2.5'}
                  floodColor={isDark ? '#5EEAD4' : '#0D9488'}
                  floodOpacity={isDark ? '0.9' : '0.45'}
                />
              </filter>
              <filter id="glowBarP" x="-40%" y="-40%" width="180%" height="180%">
                <feDropShadow
                  dx="0"
                  dy="0"
                  stdDeviation={isDark ? '6' : '3.5'}
                  floodColor="#10B981"
                  floodOpacity={isDark ? '0.85' : '0.55'}
                />
              </filter>
              <radialGradient id="nodeP" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="45%" stopColor={isDark ? '#5EEAD4' : '#10B981'} />
                <stop offset="100%" stopColor={isDark ? '#059669' : '#006A53'} />
              </radialGradient>
            </defs>

            {barCoords.map((b) =>
              b.isLast ? (
                <g key={b.x} filter="url(#glowBarP)">
                  <rect x={b.x} y={b.y} width="19" height={b.h} fill="url(#isoActiveP)" />
                  <polygon
                    points={`${b.x + 19},${b.y} ${b.x + 25},${b.y - 4} ${b.x + 25},${baselineY - 4} ${b.x + 19},${baselineY}`}
                    fill={isDark ? '#047857' : '#004D3C'}
                  />
                  <polygon
                    points={`${b.x},${b.y} ${b.x + 6},${b.y - 4} ${b.x + 25},${b.y - 4} ${b.x + 19},${b.y}`}
                    fill="#D1FAE5"
                    fillOpacity="0.95"
                  />
                </g>
              ) : (
                <g key={b.x}>
                  <rect
                    x={b.x}
                    y={b.y}
                    width="19"
                    height={b.h}
                    fill="url(#isoFrontP)"
                    stroke={isDark ? 'rgba(226,232,240,0.22)' : 'rgba(13,148,136,0.25)'}
                    strokeWidth="0.6"
                  />
                  <polygon
                    points={`${b.x + 19},${b.y} ${b.x + 25},${b.y - 4} ${b.x + 25},${baselineY - 4} ${b.x + 19},${baselineY}`}
                    fill="url(#isoSideP)"
                  />
                  <polygon
                    points={`${b.x},${b.y} ${b.x + 6},${b.y - 4} ${b.x + 25},${b.y - 4} ${b.x + 19},${b.y}`}
                    fill={isDark ? '#E2E8F0' : '#FFFFFF'}
                    fillOpacity={isDark ? '0.45' : '0.85'}
                  />
                </g>
              )
            )}

            <path
              d={`M ${primaryLinePoints}`}
              fill="none"
              stroke={isDark ? '#5EEAD4' : '#006A53'}
              strokeWidth="2.5"
              strokeLinecap="round"
              filter="url(#glowLineP)"
            />
            <path
              d={`M ${secondaryLinePoints}`}
              fill="none"
              stroke={isDark ? '#10B981' : '#0D9488'}
              strokeWidth="1.5"
              strokeDasharray="4 4"
              strokeLinecap="round"
              strokeOpacity="0.65"
            />
            {[0, 3, 6, 9, 11].map((idx) => {
              const b = barCoords[idx];
              return (
                <circle
                  key={idx}
                  cx={b.x + 11}
                  cy={Math.max(4, b.y - 6)}
                  r={idx === 11 ? 5.5 : 3.5}
                  fill="url(#nodeP)"
                />
              );
            })}
          </svg>
        </div>

        {/* Opportunity Cards */}
        {opportunities.length === 0 ? (
          <div className="neu-well rounded-2xl p-gutter-xl border border-light-outline-variant dark:border-dark-outline-variant text-center flex flex-col items-center gap-gutter-sm">
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Actualmente no hay oportunidades de inversión publicadas para mostrar.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="px-4 py-2 rounded-xl clay-btn font-label text-label-lg text-light-primary dark:text-dark-primary cursor-pointer whitespace-nowrap"
            >
              Administrar catálogo
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
            {opportunities.map((opp) => {
              const annualGain = Math.round(capital * opp.annualRate);
              const monthlyGain = Math.round(annualGain / 12);
              const isSecondary = opp.accentTone === 'secondary';

              return (
                <article
                  key={opp.id}
                  className="h-full glass-3d rounded-2xl p-gutter-lg flex flex-col justify-between gap-gutter-md"
                >
                  <div className="flex flex-col gap-gutter-sm">
                    <div className="flex items-start justify-between gap-gutter-sm">
                      <div>
                        <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                          {opp.name}
                        </h3>
                        <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {opp.subtitlePanel}
                        </span>
                      </div>
                      <span
                        className={`font-mono text-mono-sm tabular-nums whitespace-nowrap ${
                          isSecondary
                            ? 'text-light-secondary dark:text-dark-secondary'
                            : 'text-light-primary dark:text-dark-primary'
                        }`}
                      >
                        {opp.rateDisplayPanel}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between pt-gutter-xs gap-gutter-sm">
                      <span
                        className={`font-display text-headline-lg-mobile tabular-nums ${
                          isSecondary
                            ? 'text-light-secondary dark:text-dark-secondary'
                            : 'text-light-primary dark:text-dark-primary'
                        }`}
                      >
                        +{formatCOP(annualGain)}
                      </span>
                      <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        +{formatCOP(monthlyGain)}/mes
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectOpportunity(opp)}
                    className={`w-full py-2.5 px-4 rounded-full font-label text-label-lg cursor-pointer whitespace-nowrap ${
                      isSecondary
                        ? 'clay-btn text-light-on-surface dark:text-white'
                        : 'clay-primary text-light-on-primary dark:text-dark-on-primary'
                    }`}
                  >
                    {opp.ctaPanel}
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
