import { useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { AdminView } from './components/AdminView';
import { BottomNav } from './components/BottomNav';
import { EstrategiasView } from './components/EstrategiasView';
import { Header } from './components/Header';
import { InversionesView } from './components/InversionesView';
import { InvestmentModal } from './components/InvestmentModal';
import { PerfilView } from './components/PerfilView';
import { ResumenView } from './components/ResumenView';
import {
  formatCOP,
  INITIAL_NOTIFICATIONS,
  INITIAL_PROFILE,
  INITIAL_STRATEGIES,
  OPPORTUNITIES,
} from './data/abacoData';
import { auth, signInWithGooglePopup, testConnection } from './firebase';
import {
  checkIsAdminUser,
  getInitialsFromName,
  subscribeAllClientUsersAdmin,
  subscribeAllInvestmentsAdmin,
  subscribeAllStrategiesAdmin,
  subscribeClientProfile,
  subscribePublicInvestments,
  subscribePublicOverview,
  subscribePublicStrategies,
} from './services/abacoService';
import {
  ClientUserProfile,
  FinancialProfile,
  NotificationItem,
  Opportunity,
  RiskProfile,
  SimulatedPosition,
  Strategy,
  TabId,
  ThemeMode,
} from './types/finance';

const CLIENT_PREFS_KEY = 'abaco_client_prefs_v2';

interface ClientPrefs {
  theme: ThemeMode;
  positions: SimulatedPosition[];
}

function loadClientPrefs(): ClientPrefs {
  try {
    const raw = localStorage.getItem(CLIENT_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ClientPrefs>;
      return {
        theme: parsed.theme === 'light' ? 'light' : 'dark',
        positions: Array.isArray(parsed.positions) ? parsed.positions : [],
      };
    }
  } catch {
    // Ignore storage errors and fall back to defaults
  }
  return {
    theme: 'dark',
    positions: [],
  };
}

export default function App() {
  const [initialPrefs] = useState<ClientPrefs>(() => loadClientPrefs());
  const [theme, setTheme] = useState<ThemeMode>(initialPrefs.theme);
  const [activeTab, setActiveTab] = useState<TabId>('resumen');

  // Firebase Auth & Connectivity
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [dbConnected, setDbConnected] = useState(false);

  // Live Public Data from Firestore
  const [dbOverview, setDbOverview] = useState<FinancialProfile | null>(null);
  const [hasPublishedOverview, setHasPublishedOverview] = useState(false);
  const [dbPublicInvestments, setDbPublicInvestments] = useState<Opportunity[]>([]);
  const [hasPublishedInvestments, setHasPublishedInvestments] = useState(false);
  const [dbPublicStrategies, setDbPublicStrategies] = useState<Strategy[]>([]);
  const [hasPublishedStrategies, setHasPublishedStrategies] = useState(false);

  // Authenticated Client Personal Profile
  const [clientProfile, setClientProfile] = useState<ClientUserProfile | null>(null);

  // Live Admin Catalog & Client Registry (admin only)
  const [adminInvestments, setAdminInvestments] = useState<Opportunity[]>([]);
  const [adminStrategies, setAdminStrategies] = useState<Strategy[]>([]);
  const [adminClientUsers, setAdminClientUsers] = useState<ClientUserProfile[]>([]);

  // Client-side ephemeral simulation overrides
  const [localProfileOverride, setLocalProfileOverride] = useState<Partial<FinancialProfile> | null>(
    null
  );
  const [strategyActiveOverrides, setStrategyActiveOverrides] = useState<Record<string, boolean>>(
    {}
  );

  // Client UX state
  const [positions, setPositions] = useState<SimulatedPosition[]>(initialPrefs.positions);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [capital, setCapital] = useState<number>(5000000);
  const [horizonMonths, setHorizonMonths] = useState<6 | 12>(12);
  const [selectedOpportunity, setSelectedOpportunity] = useState<Opportunity | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    try {
      const payload: ClientPrefs = { theme, positions };
      localStorage.setItem(CLIENT_PREFS_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [theme, positions]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  // Verify Firestore connection on boot
  useEffect(() => {
    let active = true;
    testConnection().then((ok) => {
      if (active) setDbConnected(ok);
    });
    return () => {
      active = false;
    };
  }, []);

  // Auth listener + admin claim/allowlist check
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        const adminStatus = await checkIsAdminUser(nextUser);
        setIsAdmin(adminStatus);
      } else {
        setIsAdmin(false);
        setClientProfile(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Authenticated client profile subscription
  useEffect(() => {
    if (!authReady || !user) {
      setClientProfile(null);
      return;
    }
    const unsubscribe = subscribeClientProfile(user.uid, (nextClient) => {
      setClientProfile(nextClient);
      setLocalProfileOverride(null);
    });
    return unsubscribe;
  }, [authReady, user]);

  // Public Firestore real-time subscriptions
  useEffect(() => {
    const unsubOverview = subscribePublicOverview((nextProfile, exists) => {
      setDbOverview(nextProfile);
      setHasPublishedOverview(exists);
      setLocalProfileOverride(null);
    });

    const unsubInvestments = subscribePublicInvestments((items, hasDocs) => {
      setDbPublicInvestments(items);
      setHasPublishedInvestments(hasDocs);
    });

    const unsubStrategies = subscribePublicStrategies((items, hasDocs) => {
      setDbPublicStrategies(items);
      setHasPublishedStrategies(hasDocs);
    });

    return () => {
      unsubOverview();
      unsubInvestments();
      unsubStrategies();
    };
  }, []);

  // Admin Firestore real-time subscriptions (only when authenticated admin)
  useEffect(() => {
    if (!authReady || !isAdmin) {
      setAdminInvestments([]);
      setAdminStrategies([]);
      setAdminClientUsers([]);
      return;
    }

    const unsubAdminInv = subscribeAllInvestmentsAdmin(setAdminInvestments);
    const unsubAdminStrat = subscribeAllStrategiesAdmin(setAdminStrategies);
    const unsubAdminUsers = subscribeAllClientUsersAdmin(setAdminClientUsers);

    return () => {
      unsubAdminInv();
      unsubAdminStrat();
      unsubAdminUsers();
    };
  }, [authReady, isAdmin]);

  // Base profile from Firestore public_config (or default seed), then personalized by signed-in clientProfile if saved
  const publicBaseProfile: FinancialProfile =
    hasPublishedOverview && dbOverview ? dbOverview : INITIAL_PROFILE;

  const personalizedBaseProfile: FinancialProfile = clientProfile
    ? {
        ...publicBaseProfile,
        name: clientProfile.fullName,
        initials: getInitialsFromName(clientProfile.fullName),
        role: 'Cliente vinculado con Google',
        netWorth: clientProfile.currentNetWorth,
        monthlyIncome: clientProfile.monthlyIncome,
        fixedExpenses: clientProfile.fixedExpenses,
        variableExpenses: clientProfile.variableExpenses,
        riskProfile: clientProfile.riskProfile,
      }
    : publicBaseProfile;

  const effectiveProfile: FinancialProfile = localProfileOverride
    ? { ...personalizedBaseProfile, ...localProfileOverride }
    : personalizedBaseProfile;

  const isDatabaseSeeded =
    hasPublishedOverview || hasPublishedInvestments || hasPublishedStrategies;

  const effectiveOpportunities: Opportunity[] = isDatabaseSeeded
    ? dbPublicInvestments
    : OPPORTUNITIES;

  const baseStrategies: Strategy[] = isDatabaseSeeded
    ? dbPublicStrategies
    : INITIAL_STRATEGIES;

  const effectiveStrategies: Strategy[] = baseStrategies.map((s) =>
    Object.prototype.hasOwnProperty.call(strategyActiveOverrides, s.id)
      ? { ...s, active: strategyActiveOverrides[s.id] }
      : s
  );

  const firstName = effectiveProfile.name.split(' ')[0] || 'Carolina';
  const surplus = Math.max(
    0,
    effectiveProfile.monthlyIncome -
      (effectiveProfile.fixedExpenses + effectiveProfile.variableExpenses)
  );

  function handleToggleTheme() {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }

  async function handleHeaderGoogleSignIn() {
    try {
      await signInWithGooglePopup();
      setActiveTab('perfil');
      setToastMessage('Sesión iniciada · Completa tu perfil de cliente');
    } catch {
      setActiveTab('perfil');
    }
  }

  function handleToggleStrategy(id: string) {
    const current = effectiveStrategies.find((s) => s.id === id);
    if (!current) return;
    setStrategyActiveOverrides((prev) => ({
      ...prev,
      [id]: !current.active,
    }));
  }

  function handleUpdateRisk(risk: RiskProfile) {
    setLocalProfileOverride((prev) => ({ ...(prev ?? {}), riskProfile: risk }));
    setToastMessage(`Simulación de perfil actualizada a ${risk}`);
  }

  function handleUpdateFinancials(updates: Partial<FinancialProfile>) {
    setLocalProfileOverride((prev) => ({ ...(prev ?? {}), ...updates }));
    setToastMessage('Simulación local actualizada');
  }

  function handleResetProfile() {
    setLocalProfileOverride(null);
    setToastMessage(
      clientProfile || hasPublishedOverview
        ? 'Cifras restauradas desde la base de datos'
        : 'Cifras restablecidas a valores base'
    );
  }

  function handleConfirmSimulation(
    opportunity: Opportunity,
    amount: number,
    months: 6 | 12,
    gain: number
  ) {
    const newPos: SimulatedPosition = {
      id: `pos-${Date.now()}`,
      opportunityId: opportunity.id,
      name: opportunity.name,
      amount,
      months,
      projectedGain: gain,
      createdAt: new Date().toISOString(),
    };
    setPositions((prev) => [newPos, ...prev]);
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        title: `Simulación registrada: ${opportunity.name}`,
        detail: `${formatCOP(amount)} a ${months} meses (+${formatCOP(gain)}).`,
        time: 'Ahora',
        unread: true,
        targetTab: 'inversiones',
      },
      ...prev,
    ]);
    setSelectedOpportunity(null);
    setActiveTab('inversiones');
    setToastMessage(`Proyección en ${opportunity.name} registrada`);
  }

  function handleRemovePosition(id: string) {
    setPositions((prev) => prev.filter((p) => p.id !== id));
  }

  return (
    <div className="min-h-screen w-full bg-light-surface text-light-on-surface dark:bg-dark-surface dark:text-dark-on-surface font-body antialiased transition-colors duration-200">
      <div className="relative min-h-screen w-full max-w-6xl mx-auto flex flex-col bg-light-surface dark:bg-dark-surface overflow-x-clip">
        {/* Volumetric Studio Lighting Orbs */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -left-16 w-80 h-80 rounded-full bg-light-primary-container dark:bg-dark-primary opacity-20 dark:opacity-15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-40 right-0 w-72 h-72 rounded-full bg-light-secondary dark:bg-dark-secondary opacity-15 dark:opacity-10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-24 left-1/3 w-96 h-96 rounded-full bg-light-tertiary dark:bg-dark-tertiary opacity-15 dark:opacity-10 blur-3xl"
        />

        <Header
          firstName={firstName}
          initials={effectiveProfile.initials}
          theme={theme}
          activeTab={activeTab}
          user={user}
          isAdmin={isAdmin}
          onSignInGoogle={handleHeaderGoogleSignIn}
          onToggleTheme={handleToggleTheme}
          notifications={notifications}
          onMarkAllRead={() =>
            setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
          }
          onNavigate={setActiveTab}
        />

        <main className="relative z-10 flex-1 px-page-margin md:px-gutter-xl pt-gutter-lg pb-8 flex flex-col">
          {activeTab === 'resumen' && (
            <ResumenView
              profile={effectiveProfile}
              opportunities={effectiveOpportunities}
              capital={capital}
              onCapitalChange={setCapital}
              onNavigate={setActiveTab}
              onSelectOpportunity={setSelectedOpportunity}
              theme={theme}
            />
          )}

          {activeTab === 'estrategias' && (
            <EstrategiasView
              profile={effectiveProfile}
              strategies={effectiveStrategies}
              onToggleStrategy={handleToggleStrategy}
            />
          )}

          {activeTab === 'inversiones' && (
            <InversionesView
              profile={effectiveProfile}
              opportunities={effectiveOpportunities}
              capital={capital}
              onCapitalChange={setCapital}
              horizonMonths={horizonMonths}
              onHorizonChange={setHorizonMonths}
              onSelectOpportunity={setSelectedOpportunity}
              positions={positions}
              onRemovePosition={handleRemovePosition}
              theme={theme}
            />
          )}

          {activeTab === 'perfil' && (
            <PerfilView
              profile={effectiveProfile}
              user={user}
              authReady={authReady}
              clientProfile={clientProfile}
              hasPublishedOverview={hasPublishedOverview}
              onUpdateRisk={handleUpdateRisk}
              onUpdateFinancials={handleUpdateFinancials}
              onResetProfile={handleResetProfile}
              onNavigate={setActiveTab}
              onNotifyToast={setToastMessage}
            />
          )}

          {activeTab === 'admin' && (
            <AdminView
              user={user}
              authReady={authReady}
              isAdmin={isAdmin}
              dbConnected={dbConnected}
              hasPublishedOverview={hasPublishedOverview}
              hasPublishedInvestments={hasPublishedInvestments}
              profile={publicBaseProfile}
              investments={adminInvestments}
              strategies={adminStrategies}
              clientUsers={adminClientUsers}
              theme={theme}
              onNotifyToast={setToastMessage}
              onBackToPublic={() => setActiveTab('resumen')}
            />
          )}
        </main>

        <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} theme={theme} />

        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 glass-3d rounded-full px-5 py-2.5 flex items-center gap-2 border border-light-primary/40 dark:border-dark-primary/40 animate-3d-in"
          >
            <span
              className="material-symbols-outlined text-title-md text-light-primary dark:text-dark-primary"
              aria-hidden="true"
            >
              check_circle
            </span>
            <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
              {toastMessage}
            </span>
          </div>
        )}

        {selectedOpportunity && (
          <InvestmentModal
            opportunity={selectedOpportunity}
            initialAmount={capital}
            initialMonths={horizonMonths}
            surplus={surplus}
            riskProfile={effectiveProfile.riskProfile}
            onClose={() => setSelectedOpportunity(null)}
            onConfirmSimulation={handleConfirmSimulation}
          />
        )}
      </div>
    </div>
  );
}
