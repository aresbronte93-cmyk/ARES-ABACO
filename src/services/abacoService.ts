import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { INITIAL_PROFILE, INITIAL_STRATEGIES, OPPORTUNITIES } from '../data/abacoData';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  ClientUserProfile,
  FinancialProfile,
  Opportunity,
  RiskProfile,
  Strategy,
} from '../types/finance';

const PUBLIC_CONFIG_COL = 'public_config';
const PUBLIC_OVERVIEW_DOC = 'overview';
const INVESTMENTS_COL = 'investments';
const STRATEGIES_COL = 'strategies';
const USERS_COL = 'users';
const ADMINS_COL = 'admins';

function clampString(val: string, fallback: string, minLen: number, maxLen: number): string {
  const trimmed = (val || '').trim();
  if (trimmed.length < minLen) return fallback.slice(0, maxLen);
  return trimmed.slice(0, maxLen);
}

function clampNumber(val: number, min: number, max: number): number {
  if (Number.isNaN(val) || !Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

function sanitizeInitials(val: string): string {
  const cleaned = (val || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4);
  return cleaned.length >= 1 ? cleaned : 'CM';
}

export function slugifyId(text: string): string {
  const slug = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return slug || `item-${Date.now()}`;
}

export function calculateAge(birthDate: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return null;
  const [y, m, d] = birthDate.split('-').map(Number);
  if (!y || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const birth = new Date(y, m - 1, d);
  if (
    birth.getFullYear() !== y ||
    birth.getMonth() !== m - 1 ||
    birth.getDate() !== d
  ) {
    return null;
  }
  const today = new Date();
  if (birth > today) return null;
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age >= 0 && age <= 120 ? age : null;
}

export function getInitialsFromName(name: string): string {
  const parts = (name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'AB';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export async function checkIsAdminUser(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email === BOOTSTRAPPED_ADMIN_EMAIL) return true;
  try {
    const snap = await getDoc(doc(db, ADMINS_COL, user.uid));
    return snap.exists();
  } catch {
    // Non-admins get permission-denied when reading /admins/{uid}; treat as not admin
    return false;
  }
}

function mapDocToProfile(data: Record<string, unknown>): FinancialProfile {
  const riskRaw = data.riskProfile;
  const riskProfile: RiskProfile =
    riskRaw === 'Conservador' || riskRaw === 'Dinámico' ? riskRaw : 'Equilibrado';

  return {
    name: typeof data.displayName === 'string' ? data.displayName : INITIAL_PROFILE.name,
    initials: typeof data.initials === 'string' ? data.initials : INITIAL_PROFILE.initials,
    role: typeof data.roleTitle === 'string' ? data.roleTitle : INITIAL_PROFILE.role,
    monthlyIncome:
      typeof data.monthlyIncome === 'number' ? data.monthlyIncome : INITIAL_PROFILE.monthlyIncome,
    fixedExpenses:
      typeof data.fixedExpenses === 'number' ? data.fixedExpenses : INITIAL_PROFILE.fixedExpenses,
    variableExpenses:
      typeof data.variableExpenses === 'number'
        ? data.variableExpenses
        : INITIAL_PROFILE.variableExpenses,
    netWorth: typeof data.netWorth === 'number' ? data.netWorth : INITIAL_PROFILE.netWorth,
    monthlyGrowthPct:
      typeof data.monthlyGrowthPct === 'number'
        ? data.monthlyGrowthPct
        : INITIAL_PROFILE.monthlyGrowthPct,
    liquidityHealthPct:
      typeof data.liquidityHealthPct === 'number'
        ? data.liquidityHealthPct
        : INITIAL_PROFILE.liquidityHealthPct,
    coveredMonths:
      typeof data.coveredMonths === 'number' ? data.coveredMonths : INITIAL_PROFILE.coveredMonths,
    targetMonths:
      typeof data.targetMonths === 'number' ? data.targetMonths : INITIAL_PROFILE.targetMonths,
    riskProfile,
    isPublic: typeof data.isPublic === 'boolean' ? data.isPublic : true,
  };
}

function mapDocToInvestment(id: string, data: Record<string, unknown>): Opportunity {
  const riskLevel =
    data.riskLevel === 'moderado' || data.riskLevel === 'alto' ? data.riskLevel : 'bajo';
  const accentTone = data.accentTone === 'secondary' ? 'secondary' : 'primary';
  return {
    id,
    name: typeof data.name === 'string' ? data.name : 'Inversión',
    subtitlePanel: typeof data.subtitlePanel === 'string' ? data.subtitlePanel : '',
    subtitleInv: typeof data.subtitleInv === 'string' ? data.subtitleInv : '',
    riskLabel: typeof data.riskLabel === 'string' ? data.riskLabel : 'Riesgo bajo',
    riskLevel,
    annualRate: typeof data.annualRate === 'number' ? data.annualRate : 0.1,
    rateDisplayPanel: typeof data.rateDisplayPanel === 'string' ? data.rateDisplayPanel : '10.0% E.A.',
    rateDisplayInv: typeof data.rateDisplayInv === 'string' ? data.rateDisplayInv : '10.0%',
    rateMetricLabel:
      typeof data.rateMetricLabel === 'string' ? data.rateMetricLabel : 'Tasa anual E.A.',
    historyLabel: typeof data.historyLabel === 'string' ? data.historyLabel : 'Histórico 12m',
    historyValue: typeof data.historyValue === 'string' ? data.historyValue : '—',
    coherenceLabel: typeof data.coherenceLabel === 'string' ? data.coherenceLabel : 'Coherencia',
    coherenceValue:
      typeof data.coherenceValue === 'string' ? data.coherenceValue : 'Compatible',
    ctaPanel: typeof data.ctaPanel === 'string' ? data.ctaPanel : 'Invertir',
    ctaInv: typeof data.ctaInv === 'string' ? data.ctaInv : 'Simular',
    accentTone,
    termDays: typeof data.termDays === 'number' ? data.termDays : 180,
    description: typeof data.description === 'string' ? data.description : '',
    sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 1,
    isFeaturedAlert: Boolean(data.isFeaturedAlert),
    isPublic: typeof data.isPublic === 'boolean' ? data.isPublic : true,
  };
}

function mapDocToStrategy(id: string, data: Record<string, unknown>): Strategy {
  const icon =
    data.icon === 'savings' || data.icon === 'shield' ? data.icon : 'layers';
  const iconTone =
    data.iconTone === 'secondary' || data.iconTone === 'tertiary'
      ? data.iconTone
      : 'primary';
  return {
    id,
    title: typeof data.title === 'string' ? data.title : 'Estrategia',
    description: typeof data.description === 'string' ? data.description : '',
    icon,
    iconTone,
    allocationMonthly: typeof data.allocationMonthly === 'number' ? data.allocationMonthly : 0,
    yieldLabel: typeof data.yieldLabel === 'string' ? data.yieldLabel : '0% E.A.',
    active: Boolean(data.active),
    inactiveBadge: typeof data.inactiveBadge === 'string' ? data.inactiveBadge : 'Pausada',
    annualImpact: typeof data.annualImpact === 'number' ? data.annualImpact : 0,
    sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 1,
    isPublic: typeof data.isPublic === 'boolean' ? data.isPublic : true,
  };
}

function formatTimestampIso(val: unknown): string | undefined {
  if (
    val &&
    typeof val === 'object' &&
    'toDate' in val &&
    typeof (val as { toDate: () => Date }).toDate === 'function'
  ) {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return undefined;
}

function mapDocToClientUser(id: string, data: Record<string, unknown>): ClientUserProfile {
  const riskRaw = data.riskProfile;
  const riskProfile: RiskProfile =
    riskRaw === 'Conservador' || riskRaw === 'Dinámico' ? riskRaw : 'Equilibrado';

  return {
    uid: typeof data.uid === 'string' ? data.uid : id,
    email: typeof data.email === 'string' ? data.email : '',
    fullName: typeof data.fullName === 'string' ? data.fullName : 'Cliente Ábaco',
    birthDate: typeof data.birthDate === 'string' ? data.birthDate : '1995-01-01',
    initialNetWorth: typeof data.initialNetWorth === 'number' ? data.initialNetWorth : 0,
    previousNetWorth: typeof data.previousNetWorth === 'number' ? data.previousNetWorth : 0,
    currentNetWorth: typeof data.currentNetWorth === 'number' ? data.currentNetWorth : 0,
    monthlyIncome: typeof data.monthlyIncome === 'number' ? data.monthlyIncome : 0,
    fixedExpenses: typeof data.fixedExpenses === 'number' ? data.fixedExpenses : 0,
    variableExpenses: typeof data.variableExpenses === 'number' ? data.variableExpenses : 0,
    riskProfile,
    createdAt: formatTimestampIso(data.createdAt),
    updatedAt: formatTimestampIso(data.updatedAt),
  };
}

export function subscribePublicOverview(
  onData: (profile: FinancialProfile | null, exists: boolean) => void
) {
  const path = `${PUBLIC_CONFIG_COL}/${PUBLIC_OVERVIEW_DOC}`;
  const ref = doc(db, PUBLIC_CONFIG_COL, PUBLIC_OVERVIEW_DOC);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(null, false);
        return;
      }
      onData(mapDocToProfile(snap.data() as Record<string, unknown>), true);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribePublicInvestments(
  onData: (items: Opportunity[], hasDocs: boolean) => void
) {
  const path = INVESTMENTS_COL;
  const q = query(
    collection(db, INVESTMENTS_COL),
    where('isPublic', '==', true),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) {
        onData([], false);
        return;
      }
      const list = snap.docs
        .map((d) => mapDocToInvestment(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.sortOrder - b.sortOrder);
      onData(list, true);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeAllInvestmentsAdmin(
  onData: (items: Opportunity[]) => void
) {
  const path = INVESTMENTS_COL;
  const q = query(collection(db, INVESTMENTS_COL), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => mapDocToInvestment(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.sortOrder - b.sortOrder);
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribePublicStrategies(
  onData: (items: Strategy[], hasDocs: boolean) => void
) {
  const path = STRATEGIES_COL;
  const q = query(
    collection(db, STRATEGIES_COL),
    where('isPublic', '==', true),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) {
        onData([], false);
        return;
      }
      const list = snap.docs
        .map((d) => mapDocToStrategy(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.sortOrder - b.sortOrder);
      onData(list, true);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeAllStrategiesAdmin(
  onData: (items: Strategy[]) => void
) {
  const path = STRATEGIES_COL;
  const q = query(collection(db, STRATEGIES_COL), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => mapDocToStrategy(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.sortOrder - b.sortOrder);
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeClientProfile(
  uid: string,
  onData: (profile: ClientUserProfile | null) => void
) {
  const path = `${USERS_COL}/${uid}`;
  const ref = doc(db, USERS_COL, uid);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(mapDocToClientUser(snap.id, snap.data() as Record<string, unknown>));
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeAllClientUsersAdmin(
  onData: (users: ClientUserProfile[]) => void
) {
  const path = USERS_COL;
  const q = query(collection(db, USERS_COL), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => mapDocToClientUser(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

function buildOverviewPayload(profile: FinancialProfile) {
  return {
    displayName: clampString(profile.name, INITIAL_PROFILE.name, 2, 80),
    initials: sanitizeInitials(profile.initials),
    roleTitle: clampString(profile.role, INITIAL_PROFILE.role, 2, 120),
    monthlyIncome: Math.round(clampNumber(profile.monthlyIncome, 0, 10000000000)),
    fixedExpenses: Math.round(clampNumber(profile.fixedExpenses, 0, 10000000000)),
    variableExpenses: Math.round(clampNumber(profile.variableExpenses, 0, 10000000000)),
    netWorth: Math.round(clampNumber(profile.netWorth, 0, 100000000000)),
    monthlyGrowthPct: Number(clampNumber(profile.monthlyGrowthPct, -100, 1000).toFixed(2)),
    liquidityHealthPct: Math.round(clampNumber(profile.liquidityHealthPct, 0, 100)),
    coveredMonths: Number(clampNumber(profile.coveredMonths, 0, 240).toFixed(1)),
    targetMonths: Number(clampNumber(profile.targetMonths, 1, 120).toFixed(1)),
    riskProfile: profile.riskProfile,
    isPublic: profile.isPublic !== false,
  };
}

export async function savePublicOverview(profile: FinancialProfile): Promise<void> {
  const path = `${PUBLIC_CONFIG_COL}/${PUBLIC_OVERVIEW_DOC}`;
  const ref = doc(db, PUBLIC_CONFIG_COL, PUBLIC_OVERVIEW_DOC);
  const payload = buildOverviewPayload(profile);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function buildInvestmentPayload(opp: Opportunity) {
  return {
    name: clampString(opp.name, 'Inversión', 2, 80),
    subtitlePanel: clampString(opp.subtitlePanel, 'Renta fija · Riesgo bajo', 2, 80),
    subtitleInv: clampString(opp.subtitleInv, 'Oportunidad de inversión', 2, 80),
    riskLabel: clampString(opp.riskLabel, 'Riesgo bajo', 2, 40),
    riskLevel: opp.riskLevel,
    annualRate: Number(clampNumber(opp.annualRate, 0, 2).toFixed(4)),
    rateDisplayPanel: clampString(opp.rateDisplayPanel, '10.0% E.A.', 2, 30),
    rateDisplayInv: clampString(opp.rateDisplayInv, '10.0%', 2, 30),
    rateMetricLabel: clampString(opp.rateMetricLabel, 'Tasa anual E.A.', 2, 50),
    historyLabel: clampString(opp.historyLabel, 'Histórico 12m', 2, 50),
    historyValue: clampString(opp.historyValue, '10.0% → 10.5%', 2, 50),
    coherenceLabel: clampString(opp.coherenceLabel, 'Coherencia', 2, 50),
    coherenceValue: clampString(opp.coherenceValue, 'Compatible', 2, 60),
    ctaPanel: clampString(opp.ctaPanel, 'Invertir', 2, 40),
    ctaInv: clampString(opp.ctaInv, 'Simular inversión', 2, 40),
    accentTone: opp.accentTone,
    termDays: Math.round(clampNumber(opp.termDays, 0, 3650)),
    description: clampString(
      opp.description,
      'Instrumento de inversión administrado desde Ábaco.',
      5,
      500
    ),
    sortOrder: Math.round(clampNumber(opp.sortOrder, 0, 1000)),
    isFeaturedAlert: Boolean(opp.isFeaturedAlert),
    isPublic: Boolean(opp.isPublic),
  };
}

export async function saveInvestment(opp: Opportunity): Promise<void> {
  const safeId = slugifyId(opp.id || opp.name);
  const path = `${INVESTMENTS_COL}/${safeId}`;
  const ref = doc(db, INVESTMENTS_COL, safeId);
  const payload = buildInvestmentPayload(opp);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeInvestment(id: string): Promise<void> {
  const path = `${INVESTMENTS_COL}/${id}`;
  try {
    await deleteDoc(doc(db, INVESTMENTS_COL, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function buildStrategyPayload(strategy: Strategy) {
  return {
    title: clampString(strategy.title, 'Estrategia', 2, 80),
    description: clampString(strategy.description, 'Estrategia patrimonial', 5, 320),
    icon: strategy.icon,
    iconTone: strategy.iconTone,
    allocationMonthly: Math.round(clampNumber(strategy.allocationMonthly, 0, 10000000000)),
    yieldLabel: clampString(strategy.yieldLabel, '+10.0% E.A.', 2, 40),
    active: Boolean(strategy.active),
    inactiveBadge: clampString(strategy.inactiveBadge, 'Pausada', 2, 40),
    annualImpact: Math.round(clampNumber(strategy.annualImpact, 0, 10000000000)),
    sortOrder: Math.round(clampNumber(strategy.sortOrder, 0, 1000)),
    isPublic: Boolean(strategy.isPublic),
  };
}

export async function saveStrategy(strategy: Strategy): Promise<void> {
  const safeId = slugifyId(strategy.id || strategy.title);
  const path = `${STRATEGIES_COL}/${safeId}`;
  const ref = doc(db, STRATEGIES_COL, safeId);
  const payload = buildStrategyPayload(strategy);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedInitialDatabase(): Promise<void> {
  const path = 'batch/seedInitialDatabase';
  try {
    const batch = writeBatch(db);
    const overviewRef = doc(db, PUBLIC_CONFIG_COL, PUBLIC_OVERVIEW_DOC);
    const overviewSnap = await getDoc(overviewRef);
    const overviewPayload = buildOverviewPayload(INITIAL_PROFILE);

    if (overviewSnap.exists()) {
      batch.update(overviewRef, { ...overviewPayload, updatedAt: serverTimestamp() });
    } else {
      batch.set(overviewRef, {
        ...overviewPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const opp of OPPORTUNITIES) {
      const oppRef = doc(db, INVESTMENTS_COL, opp.id);
      const oppSnap = await getDoc(oppRef);
      const oppPayload = buildInvestmentPayload(opp);
      if (oppSnap.exists()) {
        batch.update(oppRef, { ...oppPayload, updatedAt: serverTimestamp() });
      } else {
        batch.set(oppRef, {
          ...oppPayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    for (const strat of INITIAL_STRATEGIES) {
      const stratRef = doc(db, STRATEGIES_COL, strat.id);
      const stratSnap = await getDoc(stratRef);
      const stratPayload = buildStrategyPayload(strat);
      if (stratSnap.exists()) {
        batch.update(stratRef, { ...stratPayload, updatedAt: serverTimestamp() });
      } else {
        batch.set(stratRef, {
          ...stratPayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface SaveClientProfileInput {
  fullName: string;
  birthDate: string;
  currentNetWorth: number;
  monthlyIncome: number;
  fixedExpenses: number;
  variableExpenses: number;
  riskProfile: RiskProfile;
}

export async function saveClientProfile(
  user: User,
  input: SaveClientProfileInput
): Promise<void> {
  const path = `${USERS_COL}/${user.uid}`;
  const ref = doc(db, USERS_COL, user.uid);
  const fullName = clampString(input.fullName, user.displayName || 'Cliente Ábaco', 2, 80);
  const birthDate = /^\d{4}-\d{2}-\d{2}$/.test(input.birthDate) ? input.birthDate : '1995-01-01';
  const currentNetWorth = Math.round(clampNumber(input.currentNetWorth, 0, 100000000000));
  const monthlyIncome = Math.round(clampNumber(input.monthlyIncome, 0, 10000000000));
  const fixedExpenses = Math.round(clampNumber(input.fixedExpenses, 0, 10000000000));
  const variableExpenses = Math.round(clampNumber(input.variableExpenses, 0, 10000000000));
  const riskProfile: RiskProfile =
    input.riskProfile === 'Conservador' || input.riskProfile === 'Dinámico'
      ? input.riskProfile
      : 'Equilibrado';

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      const data = existing.data() as Record<string, unknown>;
      const prevCurr =
        typeof data.currentNetWorth === 'number' ? data.currentNetWorth : currentNetWorth;
      const prevStored =
        typeof data.previousNetWorth === 'number' ? data.previousNetWorth : prevCurr;
      const previousNetWorth = prevCurr !== currentNetWorth ? prevCurr : prevStored;

      await updateDoc(ref, {
        fullName,
        birthDate,
        previousNetWorth,
        currentNetWorth,
        monthlyIncome,
        fixedExpenses,
        variableExpenses,
        riskProfile,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid: user.uid,
        email: clampString(user.email || '', 'cliente@gmail.com', 3, 160),
        fullName,
        birthDate,
        initialNetWorth: currentNetWorth,
        previousNetWorth: currentNetWorth,
        currentNetWorth,
        monthlyIncome,
        fixedExpenses,
        variableExpenses,
        riskProfile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminUpdateClientWealth(
  client: ClientUserProfile,
  nextNetWorth: number
): Promise<void> {
  const path = `${USERS_COL}/${client.uid}`;
  const ref = doc(db, USERS_COL, client.uid);
  const sanitized = Math.round(clampNumber(nextNetWorth, 0, 100000000000));
  const previousNetWorth =
    client.currentNetWorth !== sanitized ? client.currentNetWorth : client.previousNetWorth;

  try {
    await updateDoc(ref, {
      previousNetWorth,
      currentNetWorth: sanitized,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

