import React, { useMemo, useState } from 'react';
import { formatCompactM, formatCOP } from '../data/abacoData';
import { adminUpdateClientWealth, calculateAge } from '../services/abacoService';
import { ClientUserProfile, ThemeMode } from '../types/finance';

interface AdminUsersAnalyticsProps {
  users: ClientUserProfile[];
  theme: ThemeMode;
  onNotifyToast: (msg: string) => void;
}

interface EnrichedClient extends ClientUserProfile {
  age: number;
  bracket: string;
  delta: number;
  deltaPct: number;
  increased: boolean;
}

interface AgeBracketSummary {
  label: string;
  count: number;
  increasedCount: number;
  avgInitial: number;
  avgCurrent: number;
  avgDelta: number;
  growthPct: number;
}

const BRACKET_ORDER = ['Menor 18', '18–25', '26–35', '36–45', '46–55', '56+'] as const;

function getBracketLabel(age: number): string {
  if (age < 18) return 'Menor 18';
  if (age <= 25) return '18–25';
  if (age <= 35) return '26–35';
  if (age <= 45) return '36–45';
  if (age <= 55) return '46–55';
  return '56+';
}

export const AdminUsersAnalytics: React.FC<AdminUsersAnalyticsProps> = ({
  users,
  theme,
  onNotifyToast,
}) => {
  const isDark = theme === 'dark';
  const [chartMode, setChartMode] = useState<'brackets' | 'users'>('brackets');
  const [selectedBracket, setSelectedBracket] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<'all' | 'increased' | 'not_increased'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingWealthUid, setEditingWealthUid] = useState<string | null>(null);
  const [wealthDraft, setWealthDraft] = useState<string>('');
  const [savingUid, setSavingUid] = useState<string | null>(null);

  const enriched: EnrichedClient[] = useMemo(() => {
    return users.map((u) => {
      const age = calculateAge(u.birthDate) ?? 0;
      const delta = u.currentNetWorth - u.initialNetWorth;
      const deltaPct =
        u.initialNetWorth > 0
          ? Number(((delta / u.initialNetWorth) * 100).toFixed(1))
          : delta > 0
            ? 100
            : 0;
      return {
        ...u,
        age,
        bracket: getBracketLabel(age),
        delta,
        deltaPct,
        increased: delta > 0,
      };
    });
  }, [users]);

  const metrics = useMemo(() => {
    const total = enriched.length;
    const validAges = enriched.map((u) => u.age).filter((a) => a > 0);
    const avgAge =
      validAges.length > 0
        ? Number((validAges.reduce((s, a) => s + a, 0) / validAges.length).toFixed(1))
        : 0;
    const minAge = validAges.length > 0 ? Math.min(...validAges) : 0;
    const maxAge = validAges.length > 0 ? Math.max(...validAges) : 0;

    const increasedUsers = enriched.filter((u) => u.increased);
    const notIncreasedUsers = enriched.filter((u) => !u.increased);

    const totalInitial = enriched.reduce((s, u) => s + u.initialNetWorth, 0);
    const totalCurrent = enriched.reduce((s, u) => s + u.currentNetWorth, 0);
    const totalDelta = totalCurrent - totalInitial;
    const totalDeltaPct =
      totalInitial > 0 ? Number(((totalDelta / totalInitial) * 100).toFixed(1)) : 0;

    const avgAgeIncreased =
      increasedUsers.length > 0
        ? Number(
            (
              increasedUsers.reduce((s, u) => s + u.age, 0) / increasedUsers.length
            ).toFixed(1)
          )
        : null;
    const avgAgeNotIncreased =
      notIncreasedUsers.length > 0
        ? Number(
            (
              notIncreasedUsers.reduce((s, u) => s + u.age, 0) / notIncreasedUsers.length
            ).toFixed(1)
          )
        : null;

    // Dominant risk profile among users who increased net worth
    const riskCounts: Record<string, number> = {};
    for (const u of increasedUsers) {
      riskCounts[u.riskProfile] = (riskCounts[u.riskProfile] || 0) + 1;
    }
    const topRiskForGrowth =
      Object.entries(riskCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || null;

    return {
      total,
      avgAge,
      minAge,
      maxAge,
      increasedCount: increasedUsers.length,
      increasedRatePct: total > 0 ? Math.round((increasedUsers.length / total) * 100) : 0,
      totalInitial,
      totalCurrent,
      totalDelta,
      totalDeltaPct,
      avgAgeIncreased,
      avgAgeNotIncreased,
      topRiskForGrowth,
    };
  }, [enriched]);

  const brackets: AgeBracketSummary[] = useMemo(() => {
    const groups: Record<string, EnrichedClient[]> = {};
    for (const u of enriched) {
      if (!groups[u.bracket]) groups[u.bracket] = [];
      groups[u.bracket].push(u);
    }

    return BRACKET_ORDER.filter((b) => (groups[b]?.length || 0) > 0).map((label) => {
      const items = groups[label];
      const count = items.length;
      const increasedCount = items.filter((i) => i.increased).length;
      const avgInitial = Math.round(items.reduce((s, i) => s + i.initialNetWorth, 0) / count);
      const avgCurrent = Math.round(items.reduce((s, i) => s + i.currentNetWorth, 0) / count);
      const avgDelta = avgCurrent - avgInitial;
      const growthPct =
        avgInitial > 0
          ? Number(((avgDelta / avgInitial) * 100).toFixed(1))
          : avgDelta > 0
            ? 100
            : 0;
      return {
        label,
        count,
        increasedCount,
        avgInitial,
        avgCurrent,
        avgDelta,
        growthPct,
      };
    });
  }, [enriched]);

  const topGrowthBracket = useMemo(() => {
    if (brackets.length === 0) return null;
    return [...brackets].sort((a, b) => b.avgDelta - a.avgDelta)[0];
  }, [brackets]);

  const topAgeBracketByCount = useMemo(() => {
    if (brackets.length === 0) return null;
    return [...brackets].sort((a, b) => b.count - a.count)[0];
  }, [brackets]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enriched.filter((u) => {
      if (filterMode === 'increased' && !u.increased) return false;
      if (filterMode === 'not_increased' && u.increased) return false;
      if (selectedBracket && u.bracket !== selectedBracket) return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        String(u.age).includes(q)
      );
    });
  }, [enriched, filterMode, selectedBracket, searchQuery]);

  async function handleSaveAdminWealth(client: EnrichedClient) {
    setSavingUid(client.uid);
    try {
      await adminUpdateClientWealth(client, Number(wealthDraft) || 0);
      setEditingWealthUid(null);
      onNotifyToast(`Patrimonio de ${client.fullName} actualizado en Firestore`);
    } finally {
      setSavingUid(null);
    }
  }

  if (users.length === 0) {
    return (
      <section className="glass-3d rounded-2xl p-gutter-xl flex flex-col items-center text-center gap-gutter-md">
        <div className="w-12 h-12 rounded-xl clay-btn flex items-center justify-center text-light-primary dark:text-dark-primary">
          <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
            group
          </span>
        </div>
        <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
          Aún no hay clientes registrados con Google
        </h2>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-xl">
          Cuando los clientes inicien sesión con su correo de Google desde la pestaña{' '}
          <strong>Perfil</strong> y registren su nombre, fecha de nacimiento y patrimonio, aquí
          aparecerán sus edades, evolución patrimonial y análisis automático de la gráfica.
        </p>
      </section>
    );
  }

  // Chart scaling for SVG
  const chartItems =
    chartMode === 'brackets'
      ? brackets.map((b) => ({
          key: b.label,
          label: `${b.label} años`,
          sublabel: `${b.increasedCount}/${b.count} subió`,
          initialVal: b.avgInitial,
          currentVal: b.avgCurrent,
          delta: b.avgDelta,
          growthPct: b.growthPct,
          bracketKey: b.label,
        }))
      : [...enriched]
          .sort((a, b) => a.age - b.age)
          .slice(0, 8)
          .map((u) => ({
            key: u.uid,
            label: `${u.fullName.split(' ')[0]} (${u.age}a)`,
            sublabel: u.increased ? `+${u.deltaPct}%` : `${u.deltaPct}%`,
            initialVal: u.initialNetWorth,
            currentVal: u.currentNetWorth,
            delta: u.delta,
            growthPct: u.deltaPct,
            bracketKey: u.bracket,
          }));

  const maxChartVal = Math.max(
    1000000,
    ...chartItems.flatMap((item) => [item.initialVal, item.currentVal])
  );
  const svgWidth = Math.max(560, chartItems.length * 112 + 40);
  const svgHeight = 200;
  const baselineY = 160;
  const maxBarH = 115;

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* 1. KPI Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        <article className="glass-3d rounded-2xl p-gutter-lg flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Clientes vinculados
          </span>
          <span className="font-display text-headline-lg-mobile text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {metrics.total}
          </span>
          <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Cuentas Google verificadas
          </span>
        </article>

        <article className="glass-3d rounded-2xl p-gutter-lg flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Edad promedio
          </span>
          <span className="font-display text-headline-lg-mobile text-light-primary dark:text-dark-primary tabular-nums">
            {metrics.avgAge} años
          </span>
          <span className="font-mono text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            Rango: {metrics.minAge} – {metrics.maxAge} años
          </span>
        </article>

        <article className="glass-3d rounded-2xl p-gutter-lg flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Aumentaron patrimonio
          </span>
          <span className="font-display text-headline-lg-mobile text-light-primary dark:text-dark-primary tabular-nums">
            {metrics.increasedCount} de {metrics.total}
          </span>
          <span className="font-mono text-body-sm text-light-primary dark:text-dark-primary tabular-nums">
            {metrics.increasedRatePct}% con crecimiento positivo
          </span>
        </article>

        <article className="glass-3d rounded-2xl p-gutter-lg flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Variación patrimonial neta
          </span>
          <span
            className={`font-display text-headline-lg-mobile tabular-nums ${
              metrics.totalDelta >= 0
                ? 'text-light-primary dark:text-dark-primary'
                : 'text-light-secondary dark:text-dark-secondary'
            }`}
          >
            {metrics.totalDelta >= 0 ? '+' : ''}
            {formatCompactM(metrics.totalDelta)}
          </span>
          <span className="font-mono text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            {metrics.totalDelta >= 0 ? '+' : ''}
            {metrics.totalDeltaPct}% acumulado
          </span>
        </article>
      </section>

      {/* 2. Interactive 3D Chart: Age vs Initial & Current Patrimonio */}
      <section className="glass-3d rounded-2xl p-gutter-xl flex flex-col gap-gutter-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
          <div>
            <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
              Gráfica comparativa por edad
            </span>
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Edad de usuarios y evolución patrimonial
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Compara el patrimonio inicial registrado frente al patrimonio actual según la edad de
              cada cliente.
            </p>
          </div>

          <div className="flex items-center gap-gutter-sm flex-wrap">
            <div className="flex items-center gap-3 text-body-sm mr-2">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-slate-400 dark:bg-slate-500 inline-block" />
                Inicial
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-light-primary dark:bg-dark-primary inline-block" />
                Actual (aumentó)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-light-secondary dark:bg-dark-secondary inline-block" />
                Sin aumento
              </span>
            </div>

            <div className="flex items-center gap-1 p-1 neu-well rounded-xl border border-light-outline-variant/60 dark:border-dark-outline-variant">
              <button
                type="button"
                onClick={() => setChartMode('brackets')}
                className={`px-3 py-1 rounded-lg font-label text-label-sm cursor-pointer whitespace-nowrap ${
                  chartMode === 'brackets'
                    ? 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                Por edad
              </button>
              <button
                type="button"
                onClick={() => setChartMode('users')}
                className={`px-3 py-1 rounded-lg font-label text-label-sm cursor-pointer whitespace-nowrap ${
                  chartMode === 'users'
                    ? 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                Individual
              </button>
            </div>
          </div>
        </div>

        <div className="neu-well rounded-xl p-gutter-md border border-light-surface-container-lowest dark:border-dark-outline-variant overflow-x-auto">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full min-w-[520px] h-52 overflow-visible"
            role="img"
            aria-label="Gráfica comparativa de edad y aumento patrimonial"
          >
            <defs>
              <linearGradient id="wealthInitBar" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={isDark ? '#94A3B8' : '#94A3B8'} stopOpacity="0.85" />
                <stop offset="100%" stopColor={isDark ? '#475569' : '#64748B'} stopOpacity="0.6" />
              </linearGradient>
              <linearGradient id="wealthGrowBar" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={isDark ? '#2DD4BF' : '#10B981'} />
                <stop offset="100%" stopColor={isDark ? '#059669' : '#006A53'} />
              </linearGradient>
              <linearGradient id="wealthFlatBar" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={isDark ? '#FBBF24' : '#F59E0B'} />
                <stop offset="100%" stopColor={isDark ? '#B45309' : '#B45309'} />
              </linearGradient>
            </defs>

            {/* Horizontal grid lines */}
            {[0.25, 0.5, 0.75, 1].map((ratio) => {
              const y = baselineY - Math.round(maxBarH * ratio);
              return (
                <line
                  key={ratio}
                  x1="16"
                  y1={y}
                  x2={svgWidth - 16}
                  y2={y}
                  stroke={isDark ? '#334155' : '#CBD5E1'}
                  strokeOpacity="0.45"
                  strokeDasharray="4 4"
                />
              );
            })}

            <line
              x1="16"
              y1={baselineY}
              x2={svgWidth - 16}
              y2={baselineY}
              stroke={isDark ? '#475569' : '#94A3B8'}
              strokeWidth="1.2"
            />

            {chartItems.map((item, idx) => {
              const step = (svgWidth - 40) / chartItems.length;
              const centerX = 20 + idx * step + step / 2;
              const initH = Math.max(8, Math.round((item.initialVal / maxChartVal) * maxBarH));
              const currH = Math.max(8, Math.round((item.currentVal / maxChartVal) * maxBarH));
              const initY = baselineY - initH;
              const currY = baselineY - currH;
              const grew = item.delta > 0;
              const isSelected = selectedBracket === item.bracketKey;

              return (
                <g
                  key={item.key}
                  onClick={() =>
                    setSelectedBracket((prev) =>
                      prev === item.bracketKey ? null : item.bracketKey
                    )
                  }
                  className="cursor-pointer"
                >
                  {isSelected && (
                    <rect
                      x={centerX - 36}
                      y={22}
                      width="72"
                      height={baselineY - 18}
                      rx="10"
                      fill={isDark ? '#10B981' : '#006A53'}
                      fillOpacity="0.1"
                    />
                  )}

                  {/* Initial Bar */}
                  <rect
                    x={centerX - 22}
                    y={initY}
                    width="18"
                    height={initH}
                    rx="3"
                    fill="url(#wealthInitBar)"
                  />

                  {/* Current Bar + 3D top cap */}
                  <rect
                    x={centerX + 2}
                    y={currY}
                    width="20"
                    height={currH}
                    rx="3"
                    fill={grew ? 'url(#wealthGrowBar)' : 'url(#wealthFlatBar)'}
                  />
                  <polygon
                    points={`${centerX + 2},${currY} ${centerX + 7},${currY - 4} ${centerX + 27},${currY - 4} ${centerX + 22},${currY}`}
                    fill={grew ? (isDark ? '#99F6E4' : '#A7F3D0') : '#FDE68A'}
                    fillOpacity="0.85"
                  />

                  {/* Top value label */}
                  <text
                    x={centerX}
                    y={Math.min(initY, currY) - 10}
                    textAnchor="middle"
                    fontSize="10"
                    fontFamily="Space Mono, monospace"
                    fill={grew ? (isDark ? '#2DD4BF' : '#006A53') : isDark ? '#FBBF24' : '#B45309'}
                  >
                    {item.delta > 0 ? `+${formatCompactM(item.delta)}` : formatCompactM(item.currentVal)}
                  </text>

                  {/* X-axis label */}
                  <text
                    x={centerX}
                    y={baselineY + 16}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="600"
                    fill={isDark ? '#E2E8F0' : '#1E293B'}
                  >
                    {item.label}
                  </text>
                  <text
                    x={centerX}
                    y={baselineY + 30}
                    textAnchor="middle"
                    fontSize="10"
                    fontFamily="Space Mono, monospace"
                    fill={isDark ? '#94A3B8' : '#64748B'}
                  >
                    {item.sublabel}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {selectedBracket && (
          <div className="flex items-center justify-between gap-2 text-body-sm">
            <span className="text-light-primary dark:text-dark-primary font-label">
              Filtrando tabla por rango de edad: {selectedBracket} años
            </span>
            <button
              type="button"
              onClick={() => setSelectedBracket(null)}
              className="px-3 py-1 rounded-full clay-btn font-label text-label-sm cursor-pointer"
            >
              Mostrar todos los rangos
            </button>
          </div>
        )}
      </section>

      {/* 3. Sección de Análisis de la Gráfica */}
      <section
        aria-labelledby="analisis-grafica-title"
        className="glass-3d rounded-2xl p-gutter-xl flex flex-col gap-gutter-lg"
      >
        <div className="flex items-center gap-gutter-sm">
          <div className="w-10 h-10 rounded-xl clay-btn flex items-center justify-center text-light-primary dark:text-dark-primary shrink-0">
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              insights
            </span>
          </div>
          <div>
            <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
              Lectura analítica automática
            </span>
            <h2
              id="analisis-grafica-title"
              className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface"
            >
              Análisis de la gráfica: edad y aumento patrimonial
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <article className="neu-well rounded-xl p-gutter-lg border border-light-outline-variant/60 dark:border-dark-outline-variant flex flex-col gap-1.5">
            <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              1. Dinámica de crecimiento patrimonial
            </h3>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              De los <strong>{metrics.total}</strong> clientes vinculados con Google,{' '}
              <strong className="text-light-primary dark:text-dark-primary">
                {metrics.increasedCount} ({metrics.increasedRatePct}%)
              </strong>{' '}
              registran un aumento real frente a su patrimonio inicial. El patrimonio conjunto pasó
              de <strong className="tabular-nums">{formatCOP(metrics.totalInitial)}</strong> a{' '}
              <strong className="tabular-nums">{formatCOP(metrics.totalCurrent)}</strong> (
              {metrics.totalDelta >= 0 ? '+' : ''}
              {metrics.totalDeltaPct}%).
            </p>
          </article>

          <article className="neu-well rounded-xl p-gutter-lg border border-light-outline-variant/60 dark:border-dark-outline-variant flex flex-col gap-1.5">
            <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              2. Cohorte de edad con mayor expansión
            </h3>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              {topGrowthBracket ? (
                <>
                  El segmento de{' '}
                  <strong className="text-light-primary dark:text-dark-primary">
                    {topGrowthBracket.label} años
                  </strong>{' '}
                  lidera el incremento promedio con{' '}
                  <strong className="tabular-nums">
                    {topGrowthBracket.avgDelta >= 0 ? '+' : ''}
                    {formatCOP(topGrowthBracket.avgDelta)}
                  </strong>{' '}
                  ({topGrowthBracket.growthPct >= 0 ? '+' : ''}
                  {topGrowthBracket.growthPct}%) y {topGrowthBracket.increasedCount} de{' '}
                  {topGrowthBracket.count} usuarios al alza.
                </>
              ) : (
                'Registra clientes para identificar la cohorte líder.'
              )}
            </p>
          </article>

          <article className="neu-well rounded-xl p-gutter-lg border border-light-outline-variant/60 dark:border-dark-outline-variant flex flex-col gap-1.5">
            <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              3. Relación entre edad y acumulación
            </h3>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              {metrics.avgAgeIncreased !== null && metrics.avgAgeNotIncreased !== null ? (
                <>
                  Los usuarios que aumentaron su patrimonio tienen una edad promedio de{' '}
                  <strong>{metrics.avgAgeIncreased} años</strong>, frente a{' '}
                  <strong>{metrics.avgAgeNotIncreased} años</strong> en quienes mantienen su saldo
                  estable.
                  {metrics.topRiskForGrowth &&
                    ` Predomina el perfil ${metrics.topRiskForGrowth} entre los casos de crecimiento.`}
                </>
              ) : metrics.avgAgeIncreased !== null ? (
                <>
                  Todos los usuarios con crecimiento positivo promedian{' '}
                  <strong>{metrics.avgAgeIncreased} años</strong>
                  {metrics.topRiskForGrowth
                    ? ` con preferencia predominante por perfil ${metrics.topRiskForGrowth}.`
                    : '.'}
                </>
              ) : (
                <>
                  La edad promedio actual de la base es <strong>{metrics.avgAge} años</strong>. Aún
                  no se registran variaciones positivas sobre el patrimonio inicial.
                </>
              )}
            </p>
          </article>

          <article className="neu-well rounded-xl p-gutter-lg border border-light-primary/50 dark:border-dark-primary/50 flex flex-col gap-1.5">
            <h3 className="font-title text-title-md text-light-primary dark:text-dark-primary">
              4. Recomendación para oferta de inversiones
            </h3>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              {topAgeBracketByCount ? (
                <>
                  La mayor concentración de usuarios se ubica entre{' '}
                  <strong>{topAgeBracketByCount.label} años</strong> ({topAgeBracketByCount.count}{' '}
                  {topAgeBracketByCount.count === 1 ? 'cliente' : 'clientes'}).{' '}
                  {metrics.avgAge <= 35
                    ? 'Conviene priorizar opciones de liquidez escalonada y aportes mensuales recurrentes para acelerar su primer fondo de inversión.'
                    : 'Conviene destacar instrumentos de renta fija a plazo (CDT / bonos) y preservación de capital de mediano plazo.'}
                </>
              ) : (
                'Publica oportunidades acordes al rango etario predominante conforme crezca el registro.'
              )}
            </p>
          </article>
        </div>
      </section>

      {/* 4. Detailed Users Table / List */}
      <section className="glass-3d rounded-2xl p-gutter-xl flex flex-col gap-gutter-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Detalle por usuario ({filteredUsers.length})
          </h2>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar nombre, correo o edad..."
              className="neu-well rounded-xl px-3 py-1.5 border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-sm text-light-on-surface dark:text-dark-on-surface"
            />
            <div className="flex items-center gap-1 p-1 neu-well rounded-xl border border-light-outline-variant/60 dark:border-dark-outline-variant">
              {(
                [
                  { id: 'all', label: 'Todos' },
                  { id: 'increased', label: 'Aumentaron' },
                  { id: 'not_increased', label: 'Sin aumento' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFilterMode(opt.id)}
                  className={`px-2.5 py-1 rounded-lg font-label text-label-sm cursor-pointer whitespace-nowrap ${
                    filterMode === opt.id
                      ? 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          {filteredUsers.map((client) => (
            <article
              key={client.uid}
              className="neu-well rounded-xl p-gutter-lg border border-light-outline-variant/70 dark:border-dark-outline-variant flex flex-col gap-gutter-sm"
            >
              <div className="flex items-start justify-between gap-gutter-sm">
                <div>
                  <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    {client.fullName}
                  </h3>
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {client.email}
                  </span>
                </div>
                <span className="px-2.5 py-1 rounded-full clay-btn font-mono text-label-sm text-light-primary dark:text-dark-primary tabular-nums whitespace-nowrap">
                  {client.age} años
                </span>
              </div>

              <div className="grid grid-cols-3 gap-gutter-sm pt-1 text-body-sm">
                <div>
                  <span className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Nacimiento
                  </span>
                  <span className="font-mono text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {client.birthDate}
                  </span>
                </div>
                <div>
                  <span className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Patrimonio inicial
                  </span>
                  <span className="font-mono text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {formatCOP(client.initialNetWorth)}
                  </span>
                </div>
                <div>
                  <span className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Patrimonio actual
                  </span>
                  <span className="font-mono text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {formatCOP(client.currentNetWorth)}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-gutter-sm pt-2 border-t border-light-outline-variant/50 dark:border-dark-outline-variant">
                <span
                  className={`font-mono text-label-sm tabular-nums ${
                    client.increased
                      ? 'text-light-primary dark:text-dark-primary'
                      : client.delta < 0
                        ? 'text-light-secondary dark:text-dark-secondary'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {client.increased
                    ? `Aumentó +${formatCOP(client.delta)} (+${client.deltaPct}%)`
                    : client.delta < 0
                      ? `Disminuyó ${formatCOP(client.delta)} (${client.deltaPct}%)`
                      : 'Sin variación patrimonial aún'}
                </span>

                {editingWealthUid === client.uid ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={0}
                      step={100000}
                      value={wealthDraft}
                      onChange={(e) => setWealthDraft(e.target.value)}
                      className="w-32 rounded-lg px-2 py-1 border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface font-mono text-label-sm tabular-nums"
                    />
                    <button
                      type="button"
                      disabled={savingUid === client.uid}
                      onClick={() => handleSaveAdminWealth(client)}
                      className="px-2.5 py-1 rounded-lg clay-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm cursor-pointer"
                    >
                      OK
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingWealthUid(null)}
                      className="px-2 py-1 rounded-lg clay-btn font-label text-label-sm cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingWealthUid(client.uid);
                      setWealthDraft(String(client.currentNetWorth));
                    }}
                    className="px-2.5 py-1 rounded-lg clay-btn font-label text-label-sm text-light-primary dark:text-dark-primary cursor-pointer whitespace-nowrap"
                  >
                    Actualizar patrimonio
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
