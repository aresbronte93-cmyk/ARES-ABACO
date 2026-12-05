import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  formatCOP,
  INITIAL_PROFILE,
  INITIAL_STRATEGIES,
  OPPORTUNITIES,
} from '../data/abacoData';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  signInWithGooglePopup,
  signOutFirebase,
} from '../firebase';
import {
  removeInvestment,
  saveInvestment,
  savePublicOverview,
  saveStrategy,
  seedInitialDatabase,
  slugifyId,
} from '../services/abacoService';
import {
  ClientUserProfile,
  FinancialProfile,
  Opportunity,
  RiskProfile,
  Strategy,
  ThemeMode,
} from '../types/finance';
import { AdminUsersAnalytics } from './AdminUsersAnalytics';

interface AdminViewProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  dbConnected: boolean;
  hasPublishedOverview: boolean;
  hasPublishedInvestments: boolean;
  profile: FinancialProfile;
  investments: Opportunity[];
  strategies: Strategy[];
  clientUsers: ClientUserProfile[];
  theme: ThemeMode;
  onNotifyToast: (msg: string) => void;
  onBackToPublic: () => void;
}

type AdminSectionTab = 'ingresos' | 'inversiones' | 'estrategias' | 'usuarios';

function createBlankInvestment(nextOrder: number): Opportunity {
  return {
    id: '',
    name: '',
    subtitlePanel: '180 días · Riesgo bajo',
    subtitleInv: 'Renta fija · Capital protegido',
    riskLabel: 'Riesgo bajo',
    riskLevel: 'bajo',
    annualRate: 0.12,
    rateDisplayPanel: '12.0% E.A.',
    rateDisplayInv: '12.0%',
    rateMetricLabel: 'Tasa anual E.A.',
    historyLabel: 'Histórico 12m',
    historyValue: '11.0% → 12.0%',
    coherenceLabel: 'Coherencia',
    coherenceValue: '100% compatible',
    ctaPanel: 'Invertir',
    ctaInv: 'Simular inversión',
    accentTone: 'primary',
    termDays: 180,
    description: 'Instrumento financiero administrado desde el panel de Ábaco.',
    sortOrder: nextOrder,
    isFeaturedAlert: false,
    isPublic: true,
  };
}

export const AdminView: React.FC<AdminViewProps> = ({
  user,
  authReady,
  isAdmin,
  dbConnected,
  hasPublishedOverview,
  hasPublishedInvestments,
  profile,
  investments,
  strategies,
  clientUsers,
  theme,
  onNotifyToast,
  onBackToPublic,
}) => {
  const [section, setSection] = useState<AdminSectionTab>('ingresos');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  // Salary & Economic Structure Draft State
  const [salaryForm, setSalaryForm] = useState<FinancialProfile>(profile);
  useEffect(() => {
    setSalaryForm(profile);
  }, [profile]);

  // Investment Editor State
  const [editingInv, setEditingInv] = useState<Opportunity | null>(null);
  const [isNewInv, setIsNewInv] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Strategy Editor State
  const [editingStrategy, setEditingStrategy] = useState<Strategy | null>(null);

  const surplusPreview = Math.max(
    0,
    salaryForm.monthlyIncome - (salaryForm.fixedExpenses + salaryForm.variableExpenses)
  );
  const freePctPreview =
    salaryForm.monthlyIncome > 0
      ? ((surplusPreview / salaryForm.monthlyIncome) * 100).toFixed(1)
      : '0.0';

  async function handleSignIn() {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithGooglePopup();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'No se pudo completar el inicio de sesión.'
      );
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleSignOut() {
    setAuthLoading(true);
    try {
      await signOutFirebase();
      onNotifyToast('Sesión de administrador cerrada');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleSeedDatabase() {
    setBusyAction('seed');
    try {
      await seedInitialDatabase();
      onNotifyToast('Catálogo inicial publicado en la base de datos');
    } finally {
      setBusyAction(null);
    }
  }

  async function handleSaveSalary(e: React.FormEvent) {
    e.preventDefault();
    setBusyAction('salary');
    try {
      await savePublicOverview(salaryForm);
      onNotifyToast('Ingresos salariales y estructura guardados en Firestore');
    } finally {
      setBusyAction(null);
    }
  }

  async function handleSaveInvestment(e: React.FormEvent) {
    e.preventDefault();
    if (!editingInv) return;
    setBusyAction('investment');
    try {
      const payload: Opportunity = {
        ...editingInv,
        id: isNewInv ? slugifyId(editingInv.name) : editingInv.id,
      };
      await saveInvestment(payload);
      setEditingInv(null);
      setIsNewInv(false);
      onNotifyToast(`Inversión "${payload.name}" guardada en la base de datos`);
    } finally {
      setBusyAction(null);
    }
  }

  async function handleToggleInvestmentVisibility(opp: Opportunity) {
    setBusyAction(`vis-${opp.id}`);
    try {
      await saveInvestment({ ...opp, isPublic: !opp.isPublic });
      onNotifyToast(
        !opp.isPublic
          ? `"${opp.name}" publicada en la web`
          : `"${opp.name}" ocultada de la vista pública`
      );
    } finally {
      setBusyAction(null);
    }
  }

  async function handleDeleteInvestment(id: string, name: string) {
    setBusyAction(`del-${id}`);
    try {
      await removeInvestment(id);
      setConfirmDeleteId(null);
      onNotifyToast(`Inversión "${name}" eliminada de Firestore`);
    } finally {
      setBusyAction(null);
    }
  }

  async function handleSaveStrategy(e: React.FormEvent) {
    e.preventDefault();
    if (!editingStrategy) return;
    setBusyAction('strategy');
    try {
      await saveStrategy(editingStrategy);
      setEditingStrategy(null);
      onNotifyToast(`Estrategia "${editingStrategy.title}" actualizada`);
    } finally {
      setBusyAction(null);
    }
  }

  // Gate 1: Auth loading
  if (!authReady) {
    return (
      <section className="glass-3d rounded-2xl p-gutter-xl flex flex-col gap-gutter-md animate-3d-in">
        <div className="h-6 w-48 rounded-lg bg-light-surface-container dark:bg-dark-surface-container animate-pulse" />
        <div className="h-24 w-full rounded-xl bg-light-surface-container dark:bg-dark-surface-container animate-pulse" />
      </section>
    );
  }

  // Gate 2: Not signed in
  if (!user) {
    return (
      <section className="glass-3d rounded-2xl p-gutter-xl flex flex-col gap-gutter-lg max-w-2xl mx-auto w-full animate-3d-in">
        <div className="flex items-start justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <div className="w-12 h-12 rounded-xl clay-btn flex items-center justify-center text-light-primary dark:text-dark-primary shrink-0">
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                admin_panel_settings
              </span>
            </div>
            <div>
              <h1 className="font-display text-headline-md text-light-on-surface dark:text-dark-on-surface">
                Administración de Datos Públicos
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Inicia sesión como administrador para editar ingresos salariales, detalles de
                inversiones y estrategias guardadas en Firestore.
              </p>
            </div>
          </div>
        </div>

        <div className="neu-well rounded-xl p-gutter-md border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Control de acceso verificado
          </span>
          <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
            Solo la cuenta administradora autorizada ({BOOTSTRAPPED_ADMIN_EMAIL}) puede publicar
            cambios hacia la página web pública.
          </p>
        </div>

        {authError && (
          <div className="neu-well rounded-xl p-gutter-md border border-light-error dark:border-dark-error text-light-error dark:text-dark-error font-body text-body-sm">
            {authError}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            disabled={authLoading}
            onClick={handleSignIn}
            className="flex-1 py-2.5 px-5 rounded-xl clay-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            {authLoading ? 'Conectando...' : 'Iniciar sesión con Google'}
          </button>
          <button
            type="button"
            onClick={onBackToPublic}
            className="py-2.5 px-5 rounded-xl clay-btn text-light-on-surface dark:text-dark-on-surface font-label text-label-lg cursor-pointer whitespace-nowrap"
          >
            Volver a vista pública
          </button>
        </div>
      </section>
    );
  }

  // Gate 3: Signed in but not authorized admin
  if (!isAdmin) {
    return (
      <section className="glass-3d rounded-2xl p-gutter-xl flex flex-col gap-gutter-lg max-w-2xl mx-auto w-full animate-3d-in">
        <div className="flex items-center gap-gutter-md">
          <div className="w-12 h-12 rounded-xl clay-btn flex items-center justify-center text-light-secondary dark:text-dark-secondary shrink-0">
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              lock
            </span>
          </div>
          <div>
            <h1 className="font-display text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Acceso restringido
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Sesión iniciada como <strong>{user.email}</strong>, pero esta cuenta no tiene rol de
              administrador en Firestore.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            disabled={authLoading}
            onClick={handleSignOut}
            className="py-2.5 px-5 rounded-xl clay-btn text-light-on-surface dark:text-dark-on-surface font-label text-label-lg cursor-pointer whitespace-nowrap"
          >
            Cambiar de cuenta
          </button>
          <button
            type="button"
            onClick={onBackToPublic}
            className="py-2.5 px-5 rounded-xl clay-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer whitespace-nowrap"
          >
            Ir a la página pública
          </button>
        </div>
      </section>
    );
  }

  const displayedInvestments = investments.length > 0 ? investments : OPPORTUNITIES;
  const displayedStrategies = strategies.length > 0 ? strategies : INITIAL_STRATEGIES;

  return (
    <div className="flex flex-col gap-gutter-xl animate-3d-in">
      {/* Admin Header Card */}
      <section className="glass-3d rounded-2xl p-gutter-xl flex flex-col gap-gutter-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
          <div>
            <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
              Panel de Administración · {user.email}
            </span>
            <h1 className="font-display text-headline-lg-mobile text-light-on-surface dark:text-dark-on-surface">
              Gestión de Base de Datos Pública
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Cada cambio guardado en Firestore se refleja en tiempo real en la página web pública.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
            <button
              type="button"
              disabled={busyAction === 'seed'}
              onClick={handleSeedDatabase}
              className="py-2 px-4 rounded-xl clay-btn text-light-primary dark:text-dark-primary font-label text-label-lg cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              {busyAction === 'seed'
                ? 'Publicando...'
                : hasPublishedOverview && hasPublishedInvestments
                  ? 'Restablecer catálogo base'
                  : 'Publicar catálogo inicial en BD'}
            </button>
            <button
              type="button"
              onClick={onBackToPublic}
              className="py-2 px-4 rounded-xl clay-btn text-light-on-surface dark:text-dark-on-surface font-label text-label-lg cursor-pointer whitespace-nowrap"
            >
              Ver web pública
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="py-2 px-4 rounded-xl clay-btn text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-lg cursor-pointer whitespace-nowrap"
            >
              Cerrar sesión
            </button>
          </div>
        </div>

        {/* Status Bar + Section Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant">
          <div className="flex items-center gap-2 font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span>
              Estado BD:{' '}
              <strong className="text-light-primary dark:text-dark-primary">
                {dbConnected ? 'Firestore conectado' : 'Sin conexión'}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {hasPublishedOverview ? 'Ingresos publicados' : 'Pendiente publicar ingresos'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {hasPublishedInvestments
                ? `${investments.filter((i) => i.isPublic).length} inversiones activas`
                : 'Usando catálogo inicial'}
            </span>
          </div>

          <div className="flex items-center gap-1 p-1 neu-well rounded-xl border border-light-outline-variant/60 dark:border-dark-outline-variant self-start sm:self-auto flex-wrap">
            {(
              [
                { id: 'ingresos', label: 'Ingresos salariales' },
                { id: 'inversiones', label: 'Inversiones' },
                { id: 'estrategias', label: 'Estrategias' },
                { id: 'usuarios', label: `Usuarios (${clientUsers.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSection(tab.id)}
                className={`px-3 py-1.5 rounded-lg font-label text-label-sm transition-colors cursor-pointer whitespace-nowrap ${
                  section === tab.id
                    ? 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 1: Ingresos Salariales y Estructura Económica */}
      {section === 'ingresos' && (
        <section className="glass-3d rounded-2xl p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                Editar ingresos salariales y estructura financiera
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                El excedente libre y los indicadores de Resumen, Inversiones y Perfil se recalculan
                automáticamente con estos valores.
              </p>
            </div>
            <div className="neu-well rounded-xl px-4 py-2 border border-light-primary dark:border-dark-primary flex items-center gap-3 shrink-0">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Excedente calculado
              </span>
              <span className="font-mono text-title-lg text-light-primary dark:text-dark-primary tabular-nums">
                {formatCOP(surplusPreview)} ({freePctPreview}%)
              </span>
            </div>
          </div>

          <form onSubmit={handleSaveSalary} className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Ingresos salariales mensuales (COP)
              </span>
              <input
                type="number"
                required
                min={0}
                step={50000}
                value={salaryForm.monthlyIncome}
                onChange={(e) =>
                  setSalaryForm((p) => ({ ...p, monthlyIncome: Number(e.target.value) || 0 }))
                }
                className="neu-well rounded-xl px-3 py-2 border border-light-outline-variant dark:border-dark-outline-variant font-mono text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Gastos fijos esenciales (COP)
              </span>
              <input
                type="number"
                required
                min={0}
                step={50000}
                value={salaryForm.fixedExpenses}
                onChange={(e) =>
                  setSalaryForm((p) => ({ ...p, fixedExpenses: Number(e.target.value) || 0 }))
                }
                className="neu-well rounded-xl px-3 py-2 border border-light-outline-variant dark:border-dark-outline-variant font-mono text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Gastos variables (COP)
              </span>
              <input
                type="number"
                required
                min={0}
                step={50000}
                value={salaryForm.variableExpenses}
                onChange={(e) =>
                  setSalaryForm((p) => ({ ...p, variableExpenses: Number(e.target.value) || 0 }))
                }
                className="neu-well rounded-xl px-3 py-2 border border-light-outline-variant dark:border-dark-outline-variant font-mono text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Patrimonio neto actual (COP)
              </span>
              <input
                type="number"
                required
                min={0}
                step={100000}
                value={salaryForm.netWorth}
                onChange={(e) =>
                  setSalaryForm((p) => ({ ...p, netWorth: Number(e.target.value) || 0 }))
                }
                className="neu-well rounded-xl px-3 py-2 border border-light-outline-variant dark:border-dark-outline-variant font-mono text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Crecimiento mensual (%)
              </span>
              <input
                type="number"
                required
                step={0.1}
                min={-100}
                max={1000}
                value={salaryForm.monthlyGrowthPct}
                onChange={(e) =>
                  setSalaryForm((p) => ({ ...p, monthlyGrowthPct: Number(e.target.value) || 0 }))
                }
                className="neu-well rounded-xl px-3 py-2 border border-light-outline-variant dark:border-dark-outline-variant font-mono text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Salud de liquidez (0 - 100%)
              </span>
              <input
                type="number"
                required
                min={0}
                max={100}
                value={salaryForm.liquidityHealthPct}
                onChange={(e) =>
                  setSalaryForm((p) => ({ ...p, liquidityHealthPct: Number(e.target.value) || 0 }))
                }
                className="neu-well rounded-xl px-3 py-2 border border-light-outline-variant dark:border-dark-outline-variant font-mono text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Meses cubiertos (reserva)
              </span>
              <input
                type="number"
                required
                step={0.1}
                min={0}
                max={240}
                value={salaryForm.coveredMonths}
                onChange={(e) =>
                  setSalaryForm((p) => ({ ...p, coveredMonths: Number(e.target.value) || 0 }))
                }
                className="neu-well rounded-xl px-3 py-2 border border-light-outline-variant dark:border-dark-outline-variant font-mono text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Meta de reserva (meses)
              </span>
              <input
                type="number"
                required
                step={0.5}
                min={1}
                max={120}
                value={salaryForm.targetMonths}
                onChange={(e) =>
                  setSalaryForm((p) => ({ ...p, targetMonths: Number(e.target.value) || 1 }))
                }
                className="neu-well rounded-xl px-3 py-2 border border-light-outline-variant dark:border-dark-outline-variant font-mono text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Perfil de riesgo asignado
              </span>
              <select
                value={salaryForm.riskProfile}
                onChange={(e) =>
                  setSalaryForm((p) => ({ ...p, riskProfile: e.target.value as RiskProfile }))
                }
                className="neu-well rounded-xl px-3 py-2 border border-light-outline-variant dark:border-dark-outline-variant font-body text-title-md text-light-on-surface dark:text-dark-on-surface"
              >
                <option value="Conservador">Conservador</option>
                <option value="Equilibrado">Equilibrado</option>
                <option value="Dinámico">Dinámico</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Nombre público
              </span>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={salaryForm.name}
                onChange={(e) => setSalaryForm((p) => ({ ...p, name: e.target.value }))}
                className="neu-well rounded-xl px-3 py-2 border border-light-outline-variant dark:border-dark-outline-variant font-body text-title-md text-light-on-surface dark:text-dark-on-surface"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Iniciales (ej. CM)
              </span>
              <input
                type="text"
                required
                minLength={1}
                maxLength={4}
                value={salaryForm.initials}
                onChange={(e) =>
                  setSalaryForm((p) => ({ ...p, initials: e.target.value.toUpperCase() }))
                }
                className="neu-well rounded-xl px-3 py-2 border border-light-outline-variant dark:border-dark-outline-variant font-mono text-title-md text-light-on-surface dark:text-dark-on-surface"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Ocupación / Subtítulo
              </span>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={salaryForm.role}
                onChange={(e) => setSalaryForm((p) => ({ ...p, role: e.target.value }))}
                className="neu-well rounded-xl px-3 py-2 border border-light-outline-variant dark:border-dark-outline-variant font-body text-title-md text-light-on-surface dark:text-dark-on-surface"
              />
            </label>

            <div className="md:col-span-3 flex flex-wrap items-center justify-end gap-gutter-sm pt-2">
              <button
                type="button"
                onClick={() => setSalaryForm(INITIAL_PROFILE)}
                className="py-2.5 px-4 rounded-xl clay-btn text-light-on-surface dark:text-dark-on-surface font-label text-label-lg cursor-pointer"
              >
                Cargar valores base
              </button>
              <button
                type="submit"
                disabled={busyAction === 'salary'}
                className="py-2.5 px-6 rounded-xl clay-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer disabled:opacity-60"
              >
                {busyAction === 'salary'
                  ? 'Guardando...'
                  : 'Guardar ingresos salariales en BD'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* SECTION 2: Administrar Inversiones */}
      {section === 'inversiones' && (
        <section className="flex flex-col gap-gutter-lg">
          <div className="glass-3d rounded-2xl p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                Catálogo de inversiones ({displayedInvestments.length})
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Edita tasas, plazos, histórico, nivel de riesgo, descripción o crea nuevas opciones
                para la vista pública.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsNewInv(true);
                setEditingInv(createBlankInvestment(displayedInvestments.length + 1));
              }}
              className="py-2.5 px-4 rounded-xl clay-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer whitespace-nowrap shrink-0"
            >
              + Nueva inversión
            </button>
          </div>

          {editingInv && (
            <form
              onSubmit={handleSaveInvestment}
              className="glass-3d rounded-2xl p-gutter-xl flex flex-col gap-gutter-md border border-light-primary dark:border-dark-primary"
            >
              <div className="flex items-center justify-between gap-gutter-sm">
                <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  {isNewInv ? 'Crear nueva inversión' : `Editando: ${editingInv.name}`}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setEditingInv(null);
                    setIsNewInv(false);
                  }}
                  className="px-3 py-1 rounded-full clay-btn font-label text-label-sm cursor-pointer"
                >
                  Cerrar editor
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Nombre de la inversión
                  </span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={editingInv.name}
                    onChange={(e) => setEditingInv({ ...editingInv, name: e.target.value })}
                    placeholder="Ej. CDT Digital Bancolombia"
                    className="neu-well rounded-xl px-3 py-2 border border-light-outline-variant dark:border-dark-outline-variant font-body text-title-md text-light-on-surface dark:text-dark-on-surface"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Tasa anual efectiva (%)
                  </span>
                  <input
                    type="number"
                    required
                    step={0.1}
                    min={0}
                    max={200}
                    value={Number((editingInv.annualRate * 100).toFixed(2))}
                    onChange={(e) => {
                      const pct = Number(e.target.value) || 0;
                      const dec = Number((pct / 100).toFixed(4));
                      setEditingInv({
                        ...editingInv,
                        annualRate: dec,
                        rateDisplayPanel: `${pct.toFixed(1)}% E.A.`,
                        rateDisplayInv: `${pct.toFixed(1)}%`,
                      });
                    }}
                    className="neu-well rounded-xl px-3 py-2 border border-light-outline-variant dark:border-dark-outline-variant font-mono text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Plazo / Liquidez (días)
                  </span>
                  <input
                    type="number"
                    required
                    min={0}
                    max={3650}
                    value={editingInv.termDays}
                    onChange={(e) =>
                      setEditingInv({ ...editingInv, termDays: Number(e.target.value) || 0 })
                    }
                    className="neu-well rounded-xl px-3 py-2 border border-light-outline-variant dark:border-dark-outline-variant font-mono text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Subtítulo (Resumen)
                  </span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={editingInv.subtitlePanel}
                    onChange={(e) =>
                      setEditingInv({ ...editingInv, subtitlePanel: e.target.value })
                    }
                    className="neu-well rounded-xl px-3 py-2 border border-light-outline-variant dark:border-dark-outline-variant font-body text-title-md text-light-on-surface dark:text-dark-on-surface"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Subtítulo (Inversiones)
                  </span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={editingInv.subtitleInv}
                    onChange={(e) =>
                      setEditingInv({ ...editingInv, subtitleInv: e.target.value })
                    }
                    className="neu-well rounded-xl px-3 py-2 border border-light-outline-variant dark:border-dark-outline-variant font-body text-title-md text-light-on-surface dark:text-dark-on-surface"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Nivel de riesgo
                  </span>
                  <select
                    value={editingInv.riskLevel}
                    onChange={(e) => {
                      const level = e.target.value as 'bajo' | 'moderado' | 'alto';
                      const label =
                        level === 'bajo'
                          ? 'Riesgo bajo'
                          : level === 'moderado'
                            ? 'Moderado'
                            : 'Riesgo alto';
                      setEditingInv({
                        ...editingInv,
                        riskLevel: level,
                        riskLabel: label,
                        accentTone: level === 'bajo' ? 'primary' : 'secondary',
                      });
                    }}
                    className="neu-well rounded-xl px-3 py-2 border border-light-outline-variant dark:border-dark-outline-variant font-body text-title-md text-light-on-surface dark:text-dark-on-surface"
                  >
                    <option value="bajo">Riesgo bajo</option>
                    <option value="moderado">Riesgo moderado</option>
                    <option value="alto">Riesgo alto</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Histórico 12m
                  </span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={50}
                    value={editingInv.historyValue}
                    onChange={(e) =>
                      setEditingInv({ ...editingInv, historyValue: e.target.value })
                    }
                    className="neu-well rounded-xl px-3 py-2 border border-light-outline-variant dark:border-dark-outline-variant font-mono text-title-md text-light-on-surface dark:text-dark-on-surface"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Coherencia / Tope
                  </span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    value={editingInv.coherenceValue}
                    onChange={(e) =>
                      setEditingInv({ ...editingInv, coherenceValue: e.target.value })
                    }
                    className="neu-well rounded-xl px-3 py-2 border border-light-outline-variant dark:border-dark-outline-variant font-body text-title-md text-light-on-surface dark:text-dark-on-surface"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Orden de aparición
                  </span>
                  <input
                    type="number"
                    required
                    min={0}
                    max={1000}
                    value={editingInv.sortOrder}
                    onChange={(e) =>
                      setEditingInv({ ...editingInv, sortOrder: Number(e.target.value) || 0 })
                    }
                    className="neu-well rounded-xl px-3 py-2 border border-light-outline-variant dark:border-dark-outline-variant font-mono text-title-md text-light-on-surface dark:text-dark-on-surface"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Botón en Resumen
                  </span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={40}
                    value={editingInv.ctaPanel}
                    onChange={(e) => setEditingInv({ ...editingInv, ctaPanel: e.target.value })}
                    className="neu-well rounded-xl px-3 py-2 border border-light-outline-variant dark:border-dark-outline-variant font-body text-title-md text-light-on-surface dark:text-dark-on-surface"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Botón en Inversiones
                  </span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={40}
                    value={editingInv.ctaInv}
                    onChange={(e) => setEditingInv({ ...editingInv, ctaInv: e.target.value })}
                    className="neu-well rounded-xl px-3 py-2 border border-light-outline-variant dark:border-dark-outline-variant font-body text-title-md text-light-on-surface dark:text-dark-on-surface"
                  />
                </label>

                <div className="flex items-center gap-gutter-md pt-5">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingInv.isPublic}
                      onChange={(e) =>
                        setEditingInv({ ...editingInv, isPublic: e.target.checked })
                      }
                      className="rounded accent-light-primary dark:accent-dark-primary"
                    />
                    <span className="font-label text-label-sm">Pública</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingInv.isFeaturedAlert}
                      onChange={(e) =>
                        setEditingInv({ ...editingInv, isFeaturedAlert: e.target.checked })
                      }
                      className="rounded accent-light-secondary dark:accent-dark-secondary"
                    />
                    <span className="font-label text-label-sm">Alerta destacada</span>
                  </label>
                </div>

                <label className="md:col-span-3 flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Descripción detallada (para simulador)
                  </span>
                  <textarea
                    required
                    minLength={5}
                    maxLength={500}
                    rows={3}
                    value={editingInv.description}
                    onChange={(e) =>
                      setEditingInv({ ...editingInv, description: e.target.value })
                    }
                    className="neu-well rounded-xl px-3 py-2 border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
                  />
                </label>
              </div>

              <div className="flex items-center justify-end gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => {
                    setEditingInv(null);
                    setIsNewInv(false);
                  }}
                  className="py-2.5 px-4 rounded-xl clay-btn font-label text-label-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busyAction === 'investment'}
                  className="py-2.5 px-6 rounded-xl clay-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer disabled:opacity-60"
                >
                  {busyAction === 'investment' ? 'Guardando...' : 'Guardar inversión en BD'}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
            {displayedInvestments.map((opp) => (
              <article
                key={opp.id}
                className="glass-3d rounded-2xl p-gutter-lg flex flex-col justify-between gap-gutter-md"
              >
                <div className="flex flex-col gap-gutter-sm">
                  <div className="flex items-start justify-between gap-gutter-sm">
                    <div>
                      <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                        {opp.name}
                      </h3>
                      <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {opp.subtitleInv}
                      </span>
                    </div>
                    <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary tabular-nums shrink-0">
                      {(opp.annualRate * 100).toFixed(1)}% E.A.
                    </span>
                  </div>

                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-3">
                    {opp.description}
                  </p>

                  <div className="neu-well rounded-xl p-gutter-sm border border-light-outline-variant/60 dark:border-dark-outline-variant flex items-center justify-between text-body-sm">
                    <span>
                      {opp.riskLabel} · {opp.termDays}d
                    </span>
                    <span
                      className={`font-label text-label-sm ${
                        opp.isPublic
                          ? 'text-light-primary dark:text-dark-primary'
                          : 'text-light-secondary dark:text-dark-secondary'
                      }`}
                    >
                      {opp.isPublic ? 'Pública' : 'Oculta'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-gutter-xs pt-1">
                  <div className="flex items-center gap-gutter-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setIsNewInv(false);
                        setEditingInv(opp);
                      }}
                      className="flex-1 py-2 px-3 rounded-xl clay-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm cursor-pointer"
                    >
                      Editar detalles
                    </button>
                    <button
                      type="button"
                      disabled={busyAction === `vis-${opp.id}`}
                      onClick={() => handleToggleInvestmentVisibility(opp)}
                      className="py-2 px-3 rounded-xl clay-btn font-label text-label-sm cursor-pointer"
                    >
                      {opp.isPublic ? 'Ocultar' : 'Publicar'}
                    </button>
                  </div>

                  {confirmDeleteId === opp.id ? (
                    <div className="flex items-center gap-gutter-xs">
                      <button
                        type="button"
                        disabled={busyAction === `del-${opp.id}`}
                        onClick={() => handleDeleteInvestment(opp.id, opp.name)}
                        className="flex-1 py-1.5 px-3 rounded-xl bg-light-error text-light-on-error dark:bg-dark-error dark:text-dark-on-error font-label text-label-sm cursor-pointer"
                      >
                        Confirmar eliminar
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="py-1.5 px-3 rounded-xl clay-btn font-label text-label-sm cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(opp.id)}
                      className="w-full py-1.5 px-3 rounded-xl clay-btn text-light-error dark:text-dark-error font-label text-label-sm cursor-pointer"
                    >
                      Eliminar
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* SECTION 3: Administrar Estrategias */}
      {section === 'estrategias' && (
        <section className="flex flex-col gap-gutter-lg">
          {editingStrategy && (
            <form
              onSubmit={handleSaveStrategy}
              className="glass-3d rounded-2xl p-gutter-xl flex flex-col gap-gutter-md border border-light-primary dark:border-dark-primary"
            >
              <div className="flex items-center justify-between gap-gutter-sm">
                <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  Editando estrategia: {editingStrategy.title}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingStrategy(null)}
                  className="px-3 py-1 rounded-full clay-btn font-label text-label-sm cursor-pointer"
                >
                  Cerrar
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Título</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={editingStrategy.title}
                    onChange={(e) =>
                      setEditingStrategy({ ...editingStrategy, title: e.target.value })
                    }
                    className="neu-well rounded-xl px-3 py-2 border border-light-outline-variant dark:border-dark-outline-variant font-body text-title-md"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Asignación mensual (COP)</span>
                  <input
                    type="number"
                    required
                    min={0}
                    step={50000}
                    value={editingStrategy.allocationMonthly}
                    onChange={(e) =>
                      setEditingStrategy({
                        ...editingStrategy,
                        allocationMonthly: Number(e.target.value) || 0,
                      })
                    }
                    className="neu-well rounded-xl px-3 py-2 border border-light-outline-variant dark:border-dark-outline-variant font-mono text-title-md tabular-nums"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Impacto anual estimado (COP)</span>
                  <input
                    type="number"
                    required
                    min={0}
                    step={100000}
                    value={editingStrategy.annualImpact}
                    onChange={(e) =>
                      setEditingStrategy({
                        ...editingStrategy,
                        annualImpact: Number(e.target.value) || 0,
                      })
                    }
                    className="neu-well rounded-xl px-3 py-2 border border-light-outline-variant dark:border-dark-outline-variant font-mono text-title-md tabular-nums"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Etiqueta de rendimiento</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={40}
                    value={editingStrategy.yieldLabel}
                    onChange={(e) =>
                      setEditingStrategy({ ...editingStrategy, yieldLabel: e.target.value })
                    }
                    className="neu-well rounded-xl px-3 py-2 border border-light-outline-variant dark:border-dark-outline-variant font-mono text-title-md"
                  />
                </label>

                <div className="flex items-center gap-gutter-md pt-5">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingStrategy.active}
                      onChange={(e) =>
                        setEditingStrategy({ ...editingStrategy, active: e.target.checked })
                      }
                      className="rounded accent-light-primary dark:accent-dark-primary"
                    />
                    <span className="font-label text-label-sm">Activa por defecto</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingStrategy.isPublic}
                      onChange={(e) =>
                        setEditingStrategy({ ...editingStrategy, isPublic: e.target.checked })
                      }
                      className="rounded accent-light-primary dark:accent-dark-primary"
                    />
                    <span className="font-label text-label-sm">Pública</span>
                  </label>
                </div>

                <label className="md:col-span-3 flex flex-col gap-1">
                  <span className="font-label text-label-sm">Descripción</span>
                  <textarea
                    required
                    minLength={5}
                    maxLength={320}
                    rows={2}
                    value={editingStrategy.description}
                    onChange={(e) =>
                      setEditingStrategy({ ...editingStrategy, description: e.target.value })
                    }
                    className="neu-well rounded-xl px-3 py-2 border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
                  />
                </label>
              </div>

              <div className="flex items-center justify-end gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => setEditingStrategy(null)}
                  className="py-2 px-4 rounded-xl clay-btn font-label text-label-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busyAction === 'strategy'}
                  className="py-2 px-5 rounded-xl clay-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer"
                >
                  {busyAction === 'strategy' ? 'Guardando...' : 'Guardar estrategia en BD'}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
            {displayedStrategies.map((s) => (
              <article
                key={s.id}
                className="glass-3d rounded-2xl p-gutter-lg flex flex-col justify-between gap-gutter-md"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                      {s.title}
                    </h3>
                    <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary">
                      {s.yieldLabel}
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {s.description}
                  </p>
                  <div className="neu-well rounded-xl p-gutter-sm border border-light-outline-variant/60 dark:border-dark-outline-variant flex items-center justify-between font-mono text-mono-sm">
                    <span>{formatCOP(s.allocationMonthly)}/mes</span>
                    <span>+{formatCOP(s.annualImpact)}/año</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setEditingStrategy(s)}
                  className="w-full py-2 px-4 rounded-xl clay-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer"
                >
                  Editar estrategia
                </button>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* SECTION 4: Usuarios, Edades y Análisis Patrimonial */}
      {section === 'usuarios' && (
        <AdminUsersAnalytics
          users={clientUsers}
          theme={theme}
          onNotifyToast={onNotifyToast}
        />
      )}
    </div>
  );
};
