export type TabId = 'resumen' | 'estrategias' | 'inversiones' | 'perfil' | 'admin';

export type ThemeMode = 'dark' | 'light';

export type RiskProfile = 'Conservador' | 'Equilibrado' | 'Dinámico';

export interface Opportunity {
  id: string;
  name: string;
  subtitlePanel: string;
  subtitleInv: string;
  riskLabel: string;
  riskLevel: 'bajo' | 'moderado' | 'alto';
  annualRate: number;
  rateDisplayPanel: string;
  rateDisplayInv: string;
  rateMetricLabel: string;
  historyLabel: string;
  historyValue: string;
  coherenceLabel: string;
  coherenceValue: string;
  ctaPanel: string;
  ctaInv: string;
  accentTone: 'primary' | 'secondary';
  termDays: number;
  description: string;
  sortOrder: number;
  isFeaturedAlert: boolean;
  isPublic: boolean;
  minSuggestedProfile?: RiskProfile[];
}

export interface Strategy {
  id: string;
  title: string;
  description: string;
  icon: 'layers' | 'savings' | 'shield';
  iconTone: 'primary' | 'secondary' | 'tertiary';
  allocationMonthly: number;
  yieldLabel: string;
  active: boolean;
  inactiveBadge: string;
  annualImpact: number;
  sortOrder: number;
  isPublic: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  unread: boolean;
  targetTab: TabId;
}

export interface SimulatedPosition {
  id: string;
  opportunityId: string;
  name: string;
  amount: number;
  months: number;
  projectedGain: number;
  createdAt: string;
}

export interface FinancialProfile {
  name: string;
  initials: string;
  role: string;
  netWorth: number;
  monthlyGrowthPct: number;
  liquidityHealthPct: number;
  coveredMonths: number;
  targetMonths: number;
  monthlyIncome: number;
  fixedExpenses: number;
  variableExpenses: number;
  riskProfile: RiskProfile;
  isPublic?: boolean;
}

export interface ClientUserProfile {
  uid: string;
  email: string;
  fullName: string;
  birthDate: string;
  initialNetWorth: number;
  previousNetWorth: number;
  currentNetWorth: number;
  monthlyIncome: number;
  fixedExpenses: number;
  variableExpenses: number;
  riskProfile: RiskProfile;
  createdAt?: string;
  updatedAt?: string;
}

