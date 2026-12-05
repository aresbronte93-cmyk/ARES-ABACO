import {
  FinancialProfile,
  NotificationItem,
  Opportunity,
  Strategy,
} from '../types/finance';

export const INITIAL_PROFILE: FinancialProfile = {
  name: 'Carolina Mendoza',
  initials: 'CM',
  role: 'Consultora independiente · Ingresos variables',
  netWorth: 48650000,
  monthlyGrowthPct: 4.8,
  liquidityHealthPct: 92,
  coveredMonths: 4.2,
  targetMonths: 6.0,
  monthlyIncome: 8450000,
  fixedExpenses: 4200000,
  variableExpenses: 1850000,
  riskProfile: 'Equilibrado',
  isPublic: true,
};

export const INITIAL_STRATEGIES: Strategy[] = [
  {
    id: 'cdt-escalonado',
    title: 'Escalonar CDT en 3 tramos',
    description:
      'Divide tu inversión en plazos de 90, 180 y 360 días para tener efectivo disponible cada trimestre sin sacrificar rentabilidad.',
    icon: 'layers',
    iconTone: 'primary',
    allocationMonthly: 1250000,
    yieldLabel: '+11.4% E.A.',
    active: true,
    inactiveBadge: 'Pausada',
    annualImpact: 3500000,
    sortOrder: 1,
    isPublic: true,
  },
  {
    id: 'aporte-deducible',
    title: 'Aporte deducible mensual',
    description:
      'Destina un porcentaje fijo a cuenta AFC o pensión voluntaria para reducir tu base gravable y recuperar impuestos.',
    icon: 'savings',
    iconTone: 'secondary',
    allocationMonthly: 650000,
    yieldLabel: '+4.8% ahorro',
    active: true,
    inactiveBadge: 'Pausada',
    annualImpact: 4700000,
    sortOrder: 2,
    isPublic: true,
  },
  {
    id: 'blindar-reserva',
    title: 'Blindar reserva a 6 meses',
    description:
      'Completa 1.8 meses adicionales en cuenta remunerada a la vista para cubrir cualquier mes bajo de consultoría.',
    icon: 'shield',
    iconTone: 'tertiary',
    allocationMonthly: 500000,
    yieldLabel: '9.5% E.A.',
    active: false,
    inactiveBadge: 'Meta 70%',
    annualImpact: 1850000,
    sortOrder: 3,
    isPublic: true,
  },
];

export const OPPORTUNITIES: Opportunity[] = [
  {
    id: 'cdt-bancoldex',
    name: 'CDT Digital Bancoldex',
    subtitlePanel: '180 días · Riesgo bajo',
    subtitleInv: 'Renta fija · Respaldo Fogafín',
    riskLabel: 'Riesgo bajo',
    riskLevel: 'bajo',
    annualRate: 0.114,
    rateDisplayPanel: '11.4% E.A.',
    rateDisplayInv: '11.4%',
    rateMetricLabel: 'Tasa anual E.A.',
    historyLabel: 'Histórico 12m',
    historyValue: '10.8% → 11.4%',
    coherenceLabel: 'Coherencia',
    coherenceValue: '100% compatible',
    ctaPanel: 'Invertir',
    ctaInv: 'Simular apertura CDT',
    accentTone: 'primary',
    termDays: 180,
    description:
      'Certificado de depósito digital respaldado por Fogafín hasta $50M. Protege tu capital frente a la inflación manteniendo previsibilidad total en los flujos.',
    sortOrder: 1,
    isFeaturedAlert: true,
    isPublic: true,
    minSuggestedProfile: ['Conservador', 'Equilibrado', 'Dinámico'],
  },
  {
    id: 'fondo-renta-fija',
    name: 'Fondo Renta Fija Corp.',
    subtitlePanel: 'Liquidez 30d · Riesgo bajo',
    subtitleInv: 'Liquidez cada 30 días',
    riskLabel: 'Riesgo bajo',
    riskLevel: 'bajo',
    annualRate: 0.124,
    rateDisplayPanel: '12.4% E.A.',
    rateDisplayInv: '12.4%',
    rateMetricLabel: 'Tasa anual E.A.',
    historyLabel: 'Histórico 12m',
    historyValue: '11.1% → 12.4%',
    coherenceLabel: 'Coherencia',
    coherenceValue: 'Alta liquidez',
    ctaPanel: 'Invertir',
    ctaInv: 'Invertir en fondo',
    accentTone: 'primary',
    termDays: 30,
    description:
      'Portafolio diversificado en deuda corporativa AAA y títulos de corto plazo con ventanas de liquidez cada 30 días sin penalidad de retiro.',
    sortOrder: 2,
    isFeaturedAlert: false,
    isPublic: true,
    minSuggestedProfile: ['Conservador', 'Equilibrado', 'Dinámico'],
  },
  {
    id: 'microfranquicia-cafe',
    name: 'Micro-franquicia Café',
    subtitlePanel: 'Negocio · Riesgo moderado',
    subtitleInv: 'Negocio local · Flujo mensual',
    riskLabel: 'Moderado',
    riskLevel: 'moderado',
    annualRate: 0.188,
    rateDisplayPanel: '18.8% est.',
    rateDisplayInv: '18.8%',
    rateMetricLabel: 'Retorno anual est.',
    historyLabel: 'Histórico sector',
    historyValue: '16.5% → 19.2%',
    coherenceLabel: 'Tope sugerido',
    coherenceValue: 'Máx. 20% excedente',
    ctaPanel: 'Evaluar',
    ctaInv: 'Evaluar negocio',
    accentTone: 'secondary',
    termDays: 360,
    description:
      'Participación fraccionada en punto de café de especialidad con distribución mensual de utilidades. Recomendado limitar a máximo 20% de tu excedente.',
    sortOrder: 3,
    isFeaturedAlert: false,
    isPublic: true,
    minSuggestedProfile: ['Equilibrado', 'Dinámico'],
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    title: 'CDT Digital Bancoldex subió a 11.4% E.A.',
    detail: 'Suma +$570.000/año proyectando $5M con riesgo bajo.',
    time: 'Hace 18 min',
    unread: true,
    targetTab: 'inversiones',
  },
  {
    id: 'notif-2',
    title: 'Excedente mensual disponible',
    detail: 'Tienes $2.400.000 listos para distribuir en tus estrategias.',
    time: 'Hoy, 08:30',
    unread: true,
    targetTab: 'estrategias',
  },
  {
    id: 'notif-3',
    title: 'Reserva líquida al 70% de tu meta',
    detail: '4.2 de 6.0 meses cubiertos según tu perfil Equilibrado.',
    time: 'Ayer',
    unread: false,
    targetTab: 'perfil',
  },
];

export function formatCOP(value: number): string {
  return '$' + Math.round(value).toLocaleString('es-CO');
}

export function formatCompactM(value: number): string {
  const millions = value / 1000000;
  return '$' + millions.toFixed(1).replace(/\.0$/, '') + 'M';
}

export function calcEffectiveMonthlyPct(annualRate: number): string {
  const monthlyEff = (Math.pow(1 + annualRate, 1 / 12) - 1) * 100;
  return monthlyEff.toFixed(2);
}
