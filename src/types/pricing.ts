export type ProgramModality =
  | 'Curso de Proceso'
  | 'Diplomado'
  | 'Bootcamp'
  | 'Conferencia / Evento';

export type CategoryCode = 'TA' | 'TB' | 'TC' | 'TD';

export type ResultsTab = 'comparativa' | 'mixto';

export interface ProgramParams {
  programName: string;
  modality: ProgramModality;
  hours: string;
  baseCost: string;
  operationalMarkupPct: string;
  minBreakevenSeats: string;
  quotedParticipants: string;
}

export interface SubsidyConfig {
  TA: number;
  TB: number;
  TC: number;
  TD: number;
}

export interface MixedDistribution {
  TA: number;
  TB: number;
  TC: number;
  TD: number;
}

export interface CategoryPricingRow {
  code: CategoryCode;
  label: string;
  description: string;
  subsidyPct: number;
  payPct: number;
  perCapita: number;
  groupTotal: number;
  subsidyPerCapita: number;
  subsidyGroupTotal: number;
  baseCostCoveragePct: number;
  marginOverBaseCost: number;
}

export interface PricingCalculationResult {
  validBaseCost: number;
  validHours: number;
  validMarkupPct: number;
  validMinSeats: number;
  validQuotedParticipants: number;
  hasValidBreakeven: boolean;
  hasValidHours: boolean;
  hasValidParticipants: boolean;
  operationalTotalCost: number;
  operationalIncrementAmount: number;
  hourlyRate: number;
  fullPerCapitaTD: number;
  rows: CategoryPricingRow[];
  isBreakevenMet: boolean;
  participantsDiffFromMin: number;
  fullTariffGroupRevenue: number;
  fullTariffMarginOverBase: number;
  fullTariffBaseCoveragePct: number;
  fullTariffMarginOverOperational: number;
  fullTariffOperationalCoveragePct: number;
}

export interface MixedCategoryBreakdown {
  code: CategoryCode;
  label: string;
  subsidyPct: number;
  participants: number;
  perCapita: number;
  subtotal: number;
  subsidySubtotal: number;
  fullTariffSubtotal: number;
}

export interface MixedSimulationResult {
  breakdown: MixedCategoryBreakdown[];
  assignedTotal: number;
  remainingToAssign: number;
  mixedTotalRevenue: number;
  mixedFullTariffValue: number;
  mixedTotalSubsidy: number;
  mixedAveragePerCapita: number;
  mixedBaseCoveragePct: number;
  mixedMarginOverBase: number;
  mixedOperationalCoveragePct: number;
  mixedFullValueOperationalCoveragePct: number;
  isMixedBreakevenMet: boolean;
  mixedDiffFromMin: number;
}

export const MODALITIES: ProgramModality[] = [
  'Curso de Proceso',
  'Diplomado',
  'Bootcamp',
  'Conferencia / Evento',
];

export const DEFAULT_SUBSIDIES: SubsidyConfig = {
  TA: 60,
  TB: 40,
  TC: 15,
  TD: 0,
};

export const DEFAULT_PROGRAM_PARAMS: ProgramParams = {
  programName: 'Liderazgo Estratégico y Gestión de Equipos',
  modality: 'Curso de Proceso',
  hours: '24',
  baseCost: '6500000',
  operationalMarkupPct: '15',
  minBreakevenSeats: '15',
  quotedParticipants: '20',
};

export const DEFAULT_MIXED_DISTRIBUTION: MixedDistribution = {
  TA: 10,
  TB: 5,
  TC: 5,
  TD: 0,
};

export const CATEGORY_METADATA: Record<
  CategoryCode,
  { label: string; description: string }
> = {
  TA: {
    label: 'Categoría TA',
    description: 'Afiliado categoría A',
  },
  TB: {
    label: 'Categoría TB',
    description: 'Afiliado categoría B',
  },
  TC: {
    label: 'Categoría TC',
    description: 'Afiliado categoría C',
  },
  TD: {
    label: 'Categoría TD',
    description: 'No afiliado / Tarifa plena',
  },
};
