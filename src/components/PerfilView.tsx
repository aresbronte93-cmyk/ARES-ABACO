import React, { useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { formatCOP } from '../data/abacoData';
import { signInWithGooglePopup, signOutFirebase } from '../firebase';
import { calculateAge, saveClientProfile } from '../services/abacoService';
import {
  ClientUserProfile,
  FinancialProfile,
  RiskProfile,
  TabId,
} from '../types/finance';

interface PerfilViewProps {
  profile: FinancialProfile;
  user: User | null;
  authReady: boolean;
  clientProfile: ClientUserProfile | null;
  hasPublishedOverview: boolean;
  onUpdateRisk: (risk: RiskProfile) => void;
  onUpdateFinancials: (updates: Partial<FinancialProfile>) => void;
  onResetProfile: () => void;
  onNavigate: (tab: TabId) => void;
  onNotifyToast: (msg: string) => void;
}

const RISK_OPTIONS: RiskProfile[] = ['Conservador', 'Equilibrado', 'Dinámico'];

export const PerfilView: React.FC<PerfilViewProps> = ({
  profile,
  user,
  authReady,
  clientProfile,
  hasPublishedOverview,
  onUpdateRisk,
  onUpdateFinancials,
  onResetProfile,
  onNavigate,
  onNotifyToast,
}) => {
  const [editing, setEditing] = useState(false);
  const [incomeInput, setIncomeInput] = useState(String(profile.monthlyIncome));
  const [fixedInput, setFixedInput] = useState(String(profile.fixedExpenses));
  const [variableInput, setVariableInput] = useState(String(profile.variableExpenses));

  // Google Client Onboarding & Profile Form State
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [savingClient, setSavingClient] = useState(false);
  const [isPersonalDataCollapsed, setIsPersonalDataCollapsed] = useState<boolean>(() =>
    Boolean(clientProfile)
  );
  const autoCollapsedInitialRef = useRef<boolean>(Boolean(clientProfile));
  const [fullNameInput, setFullNameInput] = useState(
    clientProfile?.fullName || user?.displayName || profile.name
  );
  const [birthDateInput, setBirthDateInput] = useState(
    clientProfile?.birthDate || '1995-01-15'
  );
  const [clientNetWorthInput, setClientNetWorthInput] = useState(
    String(clientProfile?.currentNetWorth ?? profile.netWorth)
  );
  const [clientIncomeInput, setClientIncomeInput] = useState(
    String(clientProfile?.monthlyIncome ?? profile.monthlyIncome)
  );
  const [clientFixedInput, setClientFixedInput] = useState(
    String(clientProfile?.fixedExpenses ?? profile.fixedExpenses)
  );
  const [clientVariableInput, setClientVariableInput] = useState(
    String(clientProfile?.variableExpenses ?? profile.variableExpenses)
  );
  const [clientRiskInput, setClientRiskInput] = useState<RiskProfile>(
    clientProfile?.riskProfile || profile.riskProfile
  );

  useEffect(() => {
    if (!editing) {
      setIncomeInput(String(profile.monthlyIncome));
      setFixedInput(String(profile.fixedExpenses));
      setVariableInput(String(profile.variableExpenses));
    }
  }, [editing, profile.monthlyIncome, profile.fixedExpenses, profile.variableExpenses]);

  useEffect(() => {
    if (clientProfile) {
      setFullNameInput(clientProfile.fullName);
      setBirthDateInput(clientProfile.birthDate);
      setClientNetWorthInput(String(clientProfile.currentNetWorth));
      setClientIncomeInput(String(clientProfile.monthlyIncome));
      setClientFixedInput(String(clientProfile.fixedExpenses));
      setClientVariableInput(String(clientProfile.variableExpenses));
      setClientRiskInput(clientProfile.riskProfile);
      if (!autoCollapsedInitialRef.current) {
        setIsPersonalDataCollapsed(true);
        autoCollapsedInitialRef.current = true;
      }
    } else if (user) {
      setFullNameInput(user.displayName || profile.name);
      setClientNetWorthInput(String(profile.netWorth));
      setClientIncomeInput(String(profile.monthlyIncome));
      setClientFixedInput(String(profile.fixedExpenses));
      setClientVariableInput(String(profile.variableExpenses));
      setClientRiskInput(profile.riskProfile);
    } else {
      autoCollapsedInitialRef.current = false;
      setIsPersonalDataCollapsed(false);
    }
  }, [clientProfile, user, profile]);

  const surplus = Math.max(
    0,
    profile.monthlyIncome - (profile.fixedExpenses + profile.variableExpenses)
  );
  const reservePct = Math.min(
    100,
    Math.round((profile.coveredMonths / profile.targetMonths) * 100)
  );

  const todayIso = new Date().toISOString().split('T')[0];

  const clientWealthDelta = clientProfile
    ? clientProfile.currentNetWorth - clientProfile.initialNetWorth
    : 0;
  const clientWealthDeltaPct =
    clientProfile && clientProfile.initialNetWorth > 0
      ? ((clientWealthDelta / clientProfile.initialNetWorth) * 100).toFixed(1)
      : '0.0';

  function startEdit() {
    setIncomeInput(String(profile.monthlyIncome));
    setFixedInput(String(profile.fixedExpenses));
    setVariableInput(String(profile.variableExpenses));
    setEditing(true);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const monthlyIncome = Math.max(0, Number(incomeInput) || 0);
    const fixedExpenses = Math.max(0, Number(fixedInput) || 0);
    const variableExpenses = Math.max(0, Number(variableInput) || 0);
    onUpdateFinancials({ monthlyIncome, fixedExpenses, variableExpenses });
    setEditing(false);
  }

  async function handleClientGoogleSignIn() {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signInWithGooglePopup();
      onNotifyToast('Cuenta de Google vinculada correctamente');
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'No se pudo iniciar sesión con Google.'
      );
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleClientSignOut() {
    setAuthBusy(true);
    try {
      await signOutFirebase();
      onNotifyToast('Sesión cerrada');
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSaveClientAccount(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    if (calculateAge(birthDateInput) === null) {
      setAuthError('Ingresa una fecha de nacimiento válida (no futura).');
      return;
    }
    setAuthError(null);
    setSavingClient(true);
    try {
      await saveClientProfile(user, {
        fullName: fullNameInput,
        birthDate: birthDateInput,
        currentNetWorth: Number(clientNetWorthInput) || 0,
        monthlyIncome: Number(clientIncomeInput) || 0,
        fixedExpenses: Number(clientFixedInput) || 0,
        variableExpenses: Number(clientVariableInput) || 0,
        riskProfile: clientRiskInput,
      });
      autoCollapsedInitialRef.current = true;
      setIsPersonalDataCollapsed(true);
      onNotifyToast('Tu perfil y patrimonio se guardaron en Firestore');
    } finally {
      setSavingClient(false);
    }
  }

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Identity & Economic Profile Card */}
      <section
        aria-labelledby="perfil-title"
        className="glass-3d rounded-[28px] p-gutter-xl flex flex-col md:flex-row md:items-center justify-between gap-gutter-lg animate-3d-in"
      >
        <div className="flex items-center gap-gutter-lg">
          <div className="w-16 h-16 rounded-full clay-btn border border-light-outline-variant dark:border-slate-300/30 text-light-primary dark:text-slate-100 flex items-center justify-center font-display text-headline-lg-mobile font-bold shrink-0 dark:shadow-[inset_0_2px_4px_rgba(255,255,255,0.22),0_10px_22px_rgba(0,0,0,0.75)]">
            {profile.initials}
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center gap-gutter-sm flex-wrap">
              <h1
                id="perfil-title"
                className="font-display text-headline-lg-mobile text-light-on-surface dark:text-white font-bold"
              >
                {profile.name}
              </h1>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-slate-300/90">
              {user?.email ? `Cliente vinculado con Google · ${user.email}` : profile.role}
            </p>
          </div>
        </div>

        <div className="clay-primary rounded-2xl px-6 py-3 border border-light-primary/40 dark:border-emerald-200/60 flex flex-col gap-0.5 self-start md:self-auto dark:shadow-[inset_0_1.5px_3px_rgba(255,255,255,0.65),0_0_28px_-4px_rgba(16,185,129,0.55)]">
          <span className="font-label text-label-sm text-light-on-primary/90 dark:text-dark-on-primary/90 font-semibold">
            Perfil asignado
          </span>
          <span className="font-headline text-headline-md text-light-on-primary dark:text-dark-on-primary font-bold">
            {profile.riskProfile}
          </span>
        </div>
      </section>

      {/* Google Account & Client Personal Data Section */}
      <section
        aria-labelledby="google-client-title"
        className="glass-3d rounded-[28px] p-gutter-xl flex flex-col gap-gutter-lg animate-3d-in"
        style={{ animationDelay: '60ms' }}
      >
        {!authReady ? (
          <div className="h-24 w-full rounded-2xl bg-light-surface-container dark:bg-dark-surface-container animate-pulse" />
        ) : !user ? (
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-lg">
            <div className="flex items-start gap-gutter-md">
              <div className="w-12 h-12 rounded-full clay-btn border border-light-primary/35 dark:border-emerald-400/45 flex items-center justify-center text-light-primary dark:text-emerald-300 shrink-0">
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  account_circle
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <h2
                  id="google-client-title"
                  className="font-headline text-headline-md text-light-on-surface dark:text-white font-bold"
                >
                  Inicia sesión vinculando tu correo de Google
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-slate-300/90 text-pretty">
                  Guarda tu nombre completo, fecha de nacimiento y evolución patrimonial en tu
                  cuenta personal vinculada a Google.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={authBusy}
              onClick={handleClientGoogleSignIn}
              className="py-2.5 px-6 rounded-full clay-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg font-bold cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {authBusy ? 'Conectando...' : 'Vincular cuenta de Google'}
            </button>
          </div>
        ) : isPersonalDataCollapsed ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-md min-w-0">
              <div className="w-10 h-10 rounded-full clay-btn border border-light-primary/40 dark:border-emerald-400/50 flex items-center justify-center text-light-primary dark:text-emerald-300 shrink-0 dark:shadow-[0_0_12px_-3px_rgba(16,185,129,0.45)]">
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  check_circle
                </span>
              </div>
              <div className="min-w-0">
                <h2
                  id="google-client-title"
                  className="font-headline text-headline-md text-light-on-surface dark:text-white font-bold truncate"
                >
                  Tus datos personales y patrimonio
                </h2>
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-slate-300/90 block truncate">
                  Datos actualizados · {clientProfile?.fullName || fullNameInput} ({user.email})
                </span>
              </div>
            </div>
            <div className="flex items-center gap-gutter-xs flex-wrap shrink-0">
              {clientProfile && (
                <span
                  className={`px-3.5 py-1 rounded-full clay-btn border border-light-outline-variant dark:border-slate-300/20 font-mono text-label-sm tabular-nums ${
                    clientWealthDelta > 0
                      ? 'text-light-primary dark:text-emerald-300'
                      : clientWealthDelta < 0
                        ? 'text-light-secondary dark:text-amber-300'
                        : 'text-light-on-surface-variant dark:text-slate-300'
                  }`}
                >
                  {clientWealthDelta > 0
                    ? `Patrimonio +${formatCOP(clientWealthDelta)} (+${clientWealthDeltaPct}%)`
                    : clientWealthDelta < 0
                      ? `Patrimonio ${formatCOP(clientWealthDelta)} (${clientWealthDeltaPct}%)`
                      : 'Patrimonio base registrado'}
                </span>
              )}
              <button
                type="button"
                onClick={() => setIsPersonalDataCollapsed(false)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full clay-btn border border-light-primary/35 dark:border-emerald-400/45 font-label text-label-sm font-semibold text-light-primary dark:text-emerald-300 cursor-pointer whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  edit
                </span>
                Editar datos
              </button>
              <button
                type="button"
                disabled={authBusy}
                onClick={handleClientSignOut}
                className="px-4 py-1.5 rounded-full clay-btn border border-light-outline-variant dark:border-slate-300/25 font-label text-label-sm font-semibold text-light-on-surface-variant dark:text-slate-200 cursor-pointer whitespace-nowrap"
              >
                Cerrar sesión
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSaveClientAccount} className="flex flex-col gap-gutter-lg">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
              <div>
                <h2
                  id="google-client-title"
                  className="font-headline text-headline-md text-light-on-surface dark:text-white font-bold"
                >
                  {clientProfile
                    ? 'Tus datos personales y patrimonio'
                    : 'Completa tu registro de cliente'}
                </h2>
                <span className="font-label text-label-sm text-light-primary dark:text-emerald-400">
                  Cuenta de cliente vinculada · {user.email}
                </span>
              </div>
              <div className="flex items-center gap-gutter-xs flex-wrap">
                {clientProfile && (
                  <span
                    className={`px-3.5 py-1 rounded-full clay-btn border border-light-outline-variant dark:border-slate-300/20 font-mono text-label-sm tabular-nums ${
                      clientWealthDelta > 0
                        ? 'text-light-primary dark:text-emerald-300'
                        : clientWealthDelta < 0
                          ? 'text-light-secondary dark:text-amber-300'
                          : 'text-light-on-surface-variant dark:text-slate-300'
                    }`}
                  >
                    {clientWealthDelta > 0
                      ? `Patrimonio +${formatCOP(clientWealthDelta)} (+${clientWealthDeltaPct}%)`
                      : clientWealthDelta < 0
                        ? `Patrimonio ${formatCOP(clientWealthDelta)} (${clientWealthDeltaPct}%)`
                        : 'Patrimonio base registrado'}
                  </span>
                )}
                {clientProfile && (
                  <button
                    type="button"
                    onClick={() => setIsPersonalDataCollapsed(true)}
                    className="px-3.5 py-1.5 rounded-full clay-btn border border-light-outline-variant dark:border-slate-300/25 font-label text-label-sm font-semibold text-light-on-surface-variant dark:text-slate-200 cursor-pointer whitespace-nowrap"
                  >
                    Minimizar
                  </button>
                )}
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={handleClientSignOut}
                  className="px-4 py-1.5 rounded-full clay-btn border border-light-outline-variant dark:border-slate-300/25 font-label text-label-sm font-semibold text-light-on-surface-variant dark:text-slate-200 cursor-pointer whitespace-nowrap"
                >
                  Cerrar sesión
                </button>
              </div>
            </div>

            {authError && (
              <div className="neu-well rounded-2xl p-gutter-md border border-light-error dark:border-dark-error text-light-error dark:text-dark-error font-body text-body-sm">
                {authError}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-slate-400 px-1">
                  Nombre completo
                </span>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={fullNameInput}
                  onChange={(e) => setFullNameInput(e.target.value)}
                  placeholder="Tu nombre y apellido"
                  className="neu-well rounded-full px-4 py-2.5 border border-light-outline-variant dark:border-slate-300/20 font-body text-title-md font-semibold text-light-on-surface dark:text-white focus:outline-none focus:border-light-primary dark:focus:border-emerald-400/60"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-slate-400 px-1">
                  Correo de Google vinculado
                </span>
                <input
                  type="email"
                  readOnly
                  value={user.email || ''}
                  className="neu-well rounded-full px-4 py-2.5 border border-light-outline-variant/60 dark:border-slate-300/15 font-body text-body-md text-light-on-surface-variant dark:text-slate-300 opacity-85"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-slate-400 px-1">
                  Fecha de nacimiento
                </span>
                <input
                  type="date"
                  required
                  min="1920-01-01"
                  max={todayIso}
                  value={birthDateInput}
                  onChange={(e) => setBirthDateInput(e.target.value)}
                  className="neu-well rounded-full px-4 py-2.5 border border-light-outline-variant dark:border-slate-300/20 font-mono text-title-md font-semibold text-light-on-surface dark:text-white focus:outline-none focus:border-light-primary dark:focus:border-emerald-400/60"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2 px-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-slate-400">
                    Patrimonio actual (COP)
                  </span>
                  {clientProfile && (
                    <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-slate-300 tabular-nums">
                      Inicial: {formatCOP(clientProfile.initialNetWorth)}
                    </span>
                  )}
                </div>
                <input
                  type="number"
                  required
                  min={0}
                  step={100000}
                  value={clientNetWorthInput}
                  onChange={(e) => setClientNetWorthInput(e.target.value)}
                  className="neu-well rounded-full px-4 py-2.5 border border-light-outline-variant dark:border-slate-300/20 font-mono text-title-md font-semibold text-light-on-surface dark:text-white tabular-nums focus:outline-none focus:border-light-primary dark:focus:border-emerald-400/60"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-slate-400 px-1">
                  Ingresos mensuales (COP)
                </span>
                <input
                  type="number"
                  required
                  min={0}
                  step={50000}
                  value={clientIncomeInput}
                  onChange={(e) => setClientIncomeInput(e.target.value)}
                  className="neu-well rounded-full px-4 py-2.5 border border-light-outline-variant dark:border-slate-300/20 font-mono text-title-md font-semibold text-light-on-surface dark:text-white tabular-nums focus:outline-none focus:border-light-primary dark:focus:border-emerald-400/60"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-slate-400 px-1">
                  Gastos fijos y variables (COP)
                </span>
                <div className="grid grid-cols-2 gap-gutter-xs">
                  <input
                    type="number"
                    required
                    min={0}
                    step={50000}
                    aria-label="Gastos fijos"
                    value={clientFixedInput}
                    onChange={(e) => setClientFixedInput(e.target.value)}
                    className="neu-well rounded-full px-4 py-2.5 border border-light-outline-variant dark:border-slate-300/20 font-mono text-body-md font-semibold text-light-on-surface dark:text-white tabular-nums focus:outline-none focus:border-light-primary dark:focus:border-emerald-400/60"
                  />
                  <input
                    type="number"
                    required
                    min={0}
                    step={50000}
                    aria-label="Gastos variables"
                    value={clientVariableInput}
                    onChange={(e) => setClientVariableInput(e.target.value)}
                    className="neu-well rounded-full px-4 py-2.5 border border-light-outline-variant dark:border-slate-300/20 font-mono text-body-md font-semibold text-light-on-surface dark:text-white tabular-nums focus:outline-none focus:border-light-primary dark:focus:border-emerald-400/60"
                  />
                </div>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-gutter-md pt-1">
              <div className="flex items-center gap-gutter-xs flex-wrap">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-slate-400 mr-1">
                  Perfil:
                </span>
                {RISK_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setClientRiskInput(opt)}
                    className={`px-3.5 py-1.5 rounded-full font-label text-label-sm font-bold cursor-pointer whitespace-nowrap transition-all duration-150 ${
                      clientRiskInput === opt
                        ? 'clay-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'clay-btn text-light-on-surface dark:text-slate-200'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={savingClient}
                className="py-2.5 px-7 rounded-full clay-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg font-bold cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                {savingClient
                  ? 'Guardando...'
                  : clientProfile
                    ? 'Actualizar perfil y patrimonio'
                    : 'Guardar mi perfil en BD'}
              </button>
            </div>
          </form>
        )}

        {authError && !user && (
          <div className="neu-well rounded-2xl p-gutter-md border border-light-error dark:border-dark-error text-light-error dark:text-dark-error font-body text-body-sm">
            {authError}
          </div>
        )}
      </section>

      {/* Economic Structure & Risk Preferences */}
      <section
        className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch animate-3d-in"
        style={{ animationDelay: '100ms' }}
      >
        {/* Current Economic Breakdown */}
        <article className="glass-3d rounded-[26px] p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-white font-bold">
                  Tu estructura económica
                </h2>
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-slate-400">
                  {clientProfile
                    ? 'Usando tus cifras personales guardadas · Simulación local disponible'
                    : hasPublishedOverview
                      ? 'Datos publicados en base de datos · Simulación local disponible'
                      : 'Valores base activos · Publica cambios permanentes en Admin'}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-gutter-xs flex-wrap">
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className="px-3.5 py-1.5 rounded-full clay-primary font-label text-label-sm font-bold text-light-on-primary dark:text-dark-on-primary cursor-pointer whitespace-nowrap"
              >
                Editar en Admin
              </button>
              {!editing ? (
                <button
                  type="button"
                  onClick={startEdit}
                  className="px-3.5 py-1.5 rounded-full clay-btn font-label text-label-sm font-semibold text-light-primary dark:text-emerald-300 cursor-pointer whitespace-nowrap"
                >
                  Simular cifras
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onResetProfile();
                    setEditing(false);
                  }}
                  className="px-3.5 py-1.5 rounded-full clay-btn font-label text-label-sm font-semibold text-light-on-surface-variant dark:text-slate-200 cursor-pointer whitespace-nowrap"
                >
                  Restablecer
                </button>
              )}
            </div>
          </div>

          {!editing ? (
            <div className="flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between py-2 border-b border-light-outline-variant dark:border-white/10">
                <span className="font-body text-body-md text-light-on-surface-variant dark:text-slate-300">
                  Ingresos mensuales promedio
                </span>
                <span className="font-mono text-title-md font-bold text-light-on-surface dark:text-white tabular-nums">
                  {formatCOP(profile.monthlyIncome)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-light-outline-variant dark:border-white/10">
                <span className="font-body text-body-md text-light-on-surface-variant dark:text-slate-300">
                  Gastos fijos esenciales
                </span>
                <span className="font-mono text-title-md font-bold text-light-on-surface dark:text-white tabular-nums">
                  {formatCOP(profile.fixedExpenses)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-light-outline-variant dark:border-white/10">
                <span className="font-body text-body-md text-light-on-surface-variant dark:text-slate-300">
                  Gastos variables
                </span>
                <span className="font-mono text-title-md font-bold text-light-on-surface dark:text-white tabular-nums">
                  {formatCOP(profile.variableExpenses)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="font-title text-title-md font-bold text-light-primary dark:text-emerald-400">
                  Excedente libre para invertir
                </span>
                <span className="font-mono text-title-lg font-bold text-light-primary dark:text-emerald-400 tabular-nums">
                  {formatCOP(surplus)}
                </span>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSave} className="flex flex-col gap-gutter-sm">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-slate-400 px-1">
                  Ingresos mensuales promedio (COP)
                </span>
                <input
                  type="number"
                  min={0}
                  step={50000}
                  value={incomeInput}
                  onChange={(e) => setIncomeInput(e.target.value)}
                  className="neu-well rounded-full px-4 py-2 border border-light-outline-variant dark:border-slate-300/20 font-mono text-title-md text-light-on-surface dark:text-white tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-slate-400 px-1">
                  Gastos fijos esenciales (COP)
                </span>
                <input
                  type="number"
                  min={0}
                  step={50000}
                  value={fixedInput}
                  onChange={(e) => setFixedInput(e.target.value)}
                  className="neu-well rounded-full px-4 py-2 border border-light-outline-variant dark:border-slate-300/20 font-mono text-title-md text-light-on-surface dark:text-white tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-slate-400 px-1">
                  Gastos variables (COP)
                </span>
                <input
                  type="number"
                  min={0}
                  step={50000}
                  value={variableInput}
                  onChange={(e) => setVariableInput(e.target.value)}
                  className="neu-well rounded-full px-4 py-2 border border-light-outline-variant dark:border-slate-300/20 font-mono text-title-md text-light-on-surface dark:text-white tabular-nums"
                />
              </label>
              <div className="flex items-center gap-gutter-sm pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="flex-1 py-2.5 px-3 rounded-full clay-btn font-label text-label-lg font-bold text-light-on-surface dark:text-white cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 px-3 rounded-full clay-primary font-label text-label-lg font-bold text-light-on-primary dark:text-dark-on-primary cursor-pointer"
                >
                  Guardar
                </button>
              </div>
            </form>
          )}
        </article>

        {/* Risk & Liquidity Settings */}
        <article className="glass-3d rounded-[26px] p-gutter-lg flex flex-col justify-between gap-gutter-lg">
          <div className="flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-white font-bold">
              Tolerancia al riesgo
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-slate-300/90 text-pretty">
              Ábaco filtra automáticamente los CDT y negocios potenciales según tu comodidad con el
              riesgo y tu meta de liquidez.
            </p>

            <div className="grid grid-cols-3 gap-gutter-sm" role="group" aria-label="Nivel de riesgo">
              {RISK_OPTIONS.map((option) => {
                const active = profile.riskProfile === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => onUpdateRisk(option)}
                    className={`py-2.5 px-3 rounded-full font-label text-label-lg font-bold transition-all duration-150 cursor-pointer whitespace-nowrap ${
                      active
                        ? 'clay-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'clay-btn text-light-on-surface dark:text-slate-200'
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="neu-well border border-light-primary/65 dark:border-emerald-400/55 rounded-2xl px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-sm dark:shadow-[0_0_20px_-6px_rgba(16,185,129,0.35)]">
            <div className="flex flex-col gap-0.5">
              <span className="font-label text-label-sm font-semibold text-light-primary dark:text-emerald-400">
                Meta de reserva líquida
              </span>
              <span className="font-body text-body-sm text-light-on-primary-container dark:text-emerald-200/80 tabular-nums">
                {profile.coveredMonths.toFixed(1)} de {profile.targetMonths.toFixed(1)} meses cubiertos
              </span>
            </div>
            <div className="flex items-center gap-gutter-sm">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Reducir meta de meses"
                  onClick={() =>
                    onUpdateFinancials({
                      targetMonths: Math.max(3, Number((profile.targetMonths - 1).toFixed(1))),
                    })
                  }
                  className="w-8 h-8 rounded-full clay-btn border border-light-outline-variant dark:border-slate-300/25 flex items-center justify-center text-light-on-surface dark:text-white font-bold cursor-pointer"
                >
                  -
                </button>
                <button
                  type="button"
                  aria-label="Aumentar meta de meses"
                  onClick={() =>
                    onUpdateFinancials({
                      targetMonths: Math.min(12, Number((profile.targetMonths + 1).toFixed(1))),
                    })
                  }
                  className="w-8 h-8 rounded-full clay-btn border border-light-outline-variant dark:border-slate-300/25 flex items-center justify-center text-light-on-surface dark:text-white font-bold cursor-pointer"
                >
                  +
                </button>
              </div>
              <span className="font-mono text-title-lg font-bold text-light-primary dark:text-emerald-400 tabular-nums">
                {reservePct}%
              </span>
            </div>
          </div>
        </article>
      </section>
    </div>
  );
};
