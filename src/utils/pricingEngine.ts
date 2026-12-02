import {
  CATEGORY_METADATA,
  CategoryCode,
  CategoryPricingRow,
  MixedCategoryBreakdown,
  MixedDistribution,
  MixedSimulationResult,
  PricingCalculationResult,
  ProgramParams,
  ResultsTab,
  SubsidyConfig,
} from '../types/pricing';

const CATEGORY_ORDER: CategoryCode[] = ['TA', 'TB', 'TC', 'TD'];

/**
 * Formats an amount in Colombian Pesos without decimals (e.g., "$ 1.250.000").
 */
export function formatCOP(value: number): string {
  if (!Number.isFinite(value)) return '$ 0';
  const rounded = Math.round(value);
  const sign = rounded < 0 ? '- ' : '';
  const absFormatted = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}$ ${absFormatted}`;
}

/**
 * Formats an integer numeric string with thousand dots for COP input display (e.g., "6.500.000").
 */
export function formatThousandsInput(rawDigits: string): string {
  const cleaned = rawDigits.replace(/\D/g, '');
  if (!cleaned) return '';
  const stripped = cleaned.replace(/^0+(?=\d)/, '');
  return stripped.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/**
 * Strips non-digit characters to keep a clean numeric string for currency fields.
 */
export function sanitizeIntegerInput(value: string): string {
  const cleaned = value.replace(/\D/g, '');
  if (!cleaned) return '';
  return cleaned.replace(/^0+(?=\d)/, '');
}

/**
 * Parses a decimal string safely, returning 0 if empty or invalid.
 */
export function parseSafeNumber(value: string, min = 0): number {
  if (!value || value.trim() === '') return 0;
  const normalized = value.replace(',', '.');
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed) || parsed < min) return min;
  return parsed;
}

/**
 * Parses a positive integer safely, returning 0 if empty or invalid.
 */
export function parseSafeInt(value: string): number {
  if (!value || value.trim() === '') return 0;
  const parsed = parseInt(value.replace(/\D/g, ''), 10);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return parsed;
}

/**
 * Rounds UP to the nearest $100 COP multiple with floating-point epsilon protection.
 */
export function roundUpTo100(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  const stabilized = Math.round(value * 1e6) / 1e6;
  return Math.ceil(stabilized / 100) * 100;
}

/**
 * Rounds to the nearest $100 COP multiple with floating-point epsilon protection.
 */
export function roundToNearest100(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  const stabilized = Math.round(value * 1e6) / 1e6;
  return Math.round(stabilized / 100) * 100;
}

export function formatPercent(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return '0%';
  const fixed = Number(value.toFixed(decimals));
  return `${fixed.toString().replace('.', ',')}%`;
}

/**
 * Core real-time calculation engine for corporate training pricing.
 */
export function calculatePricing(
  params: ProgramParams,
  subsidies: SubsidyConfig
): PricingCalculationResult {
  const validBaseCost = parseSafeInt(params.baseCost);
  const validHours = parseSafeNumber(params.hours, 0);
  const validMarkupPct = parseSafeNumber(params.operationalMarkupPct, 0);
  const validMinSeats = parseSafeInt(params.minBreakevenSeats);
  const validQuotedParticipants = parseSafeInt(params.quotedParticipants);

  const hasValidBreakeven = validMinSeats > 0;
  const hasValidHours = validHours > 0;
  const hasValidParticipants = validQuotedParticipants > 0;

  const operationalTotalCost = validBaseCost * (1 + validMarkupPct / 100);
  const operationalIncrementAmount = operationalTotalCost - validBaseCost;

  const hourlyRate = hasValidHours ? operationalTotalCost / validHours : 0;

  const fullPerCapitaTD = hasValidBreakeven
    ? roundUpTo100(operationalTotalCost / validMinSeats)
    : 0;

  const rows: CategoryPricingRow[] = CATEGORY_ORDER.map((code) => {
    const rawSubsidy = code === 'TD' ? 0 : Math.min(100, Math.max(0, subsidies[code]));
    const payPct = Math.max(0, 100 - rawSubsidy);
    const perCapita =
      code === 'TD'
        ? fullPerCapitaTD
        : roundToNearest100(fullPerCapitaTD * (1 - rawSubsidy / 100));

    const groupTotal = perCapita * validQuotedParticipants;
    const subsidyPerCapita = Math.max(0, fullPerCapitaTD - perCapita);
    const subsidyGroupTotal = subsidyPerCapita * validQuotedParticipants;
    const baseCostCoveragePct =
      validBaseCost > 0 ? (groupTotal / validBaseCost) * 100 : 0;
    const marginOverBaseCost = groupTotal - validBaseCost;

    return {
      code,
      label: CATEGORY_METADATA[code].label,
      description: CATEGORY_METADATA[code].description,
      subsidyPct: rawSubsidy,
      payPct,
      perCapita,
      groupTotal,
      subsidyPerCapita,
      subsidyGroupTotal,
      baseCostCoveragePct,
      marginOverBaseCost,
    };
  });

  const isBreakevenMet =
    hasValidBreakeven && validQuotedParticipants >= validMinSeats;
  const participantsDiffFromMin = hasValidBreakeven
    ? validQuotedParticipants - validMinSeats
    : 0;

  const fullTariffGroupRevenue = fullPerCapitaTD * validQuotedParticipants;
  const fullTariffMarginOverBase = fullTariffGroupRevenue - validBaseCost;
  const fullTariffBaseCoveragePct =
    validBaseCost > 0 ? (fullTariffGroupRevenue / validBaseCost) * 100 : 0;
  const fullTariffMarginOverOperational =
    fullTariffGroupRevenue - operationalTotalCost;
  const fullTariffOperationalCoveragePct =
    operationalTotalCost > 0
      ? (fullTariffGroupRevenue / operationalTotalCost) * 100
      : 0;

  return {
    validBaseCost,
    validHours,
    validMarkupPct,
    validMinSeats,
    validQuotedParticipants,
    hasValidBreakeven,
    hasValidHours,
    hasValidParticipants,
    operationalTotalCost,
    operationalIncrementAmount,
    hourlyRate,
    fullPerCapitaTD,
    rows,
    isBreakevenMet,
    participantsDiffFromMin,
    fullTariffGroupRevenue,
    fullTariffMarginOverBase,
    fullTariffBaseCoveragePct,
    fullTariffMarginOverOperational,
    fullTariffOperationalCoveragePct,
  };
}

/**
 * Calculates heterogeneous / multi-company group totals across TA, TB, TC, TD.
 */
export function calculateMixedSimulation(
  calc: PricingCalculationResult,
  distribution: MixedDistribution
): MixedSimulationResult {
  const breakdown: MixedCategoryBreakdown[] = calc.rows.map((row) => {
    const participants = Math.max(0, Math.floor(distribution[row.code] || 0));
    const subtotal = participants * row.perCapita;
    const fullTariffSubtotal = participants * calc.fullPerCapitaTD;
    const subsidySubtotal = Math.max(0, fullTariffSubtotal - subtotal);

    return {
      code: row.code,
      label: row.label,
      subsidyPct: row.subsidyPct,
      participants,
      perCapita: row.perCapita,
      subtotal,
      subsidySubtotal,
      fullTariffSubtotal,
    };
  });

  const assignedTotal = breakdown.reduce((sum, item) => sum + item.participants, 0);
  const remainingToAssign = calc.validQuotedParticipants - assignedTotal;
  const mixedTotalRevenue = breakdown.reduce((sum, item) => sum + item.subtotal, 0);
  const mixedFullTariffValue = breakdown.reduce(
    (sum, item) => sum + item.fullTariffSubtotal,
    0
  );
  const mixedTotalSubsidy = breakdown.reduce(
    (sum, item) => sum + item.subsidySubtotal,
    0
  );
  const mixedAveragePerCapita =
    assignedTotal > 0 ? mixedTotalRevenue / assignedTotal : 0;

  const mixedBaseCoveragePct =
    calc.validBaseCost > 0 ? (mixedTotalRevenue / calc.validBaseCost) * 100 : 0;
  const mixedMarginOverBase = mixedTotalRevenue - calc.validBaseCost;
  const mixedOperationalCoveragePct =
    calc.operationalTotalCost > 0
      ? (mixedTotalRevenue / calc.operationalTotalCost) * 100
      : 0;
  const mixedFullValueOperationalCoveragePct =
    calc.operationalTotalCost > 0
      ? (mixedFullTariffValue / calc.operationalTotalCost) * 100
      : 0;

  const isMixedBreakevenMet =
    calc.hasValidBreakeven && assignedTotal >= calc.validMinSeats;
  const mixedDiffFromMin = calc.hasValidBreakeven
    ? assignedTotal - calc.validMinSeats
    : 0;

  return {
    breakdown,
    assignedTotal,
    remainingToAssign,
    mixedTotalRevenue,
    mixedFullTariffValue,
    mixedTotalSubsidy,
    mixedAveragePerCapita,
    mixedBaseCoveragePct,
    mixedMarginOverBase,
    mixedOperationalCoveragePct,
    mixedFullValueOperationalCoveragePct,
    isMixedBreakevenMet,
    mixedDiffFromMin,
  };
}

/**
 * Generates a clean, formal commercial quote summary ready to paste into email or proposals.
 */
export function generateQuoteSummaryText(
  params: ProgramParams,
  calc: PricingCalculationResult,
  mixed: MixedSimulationResult,
  activeTab: ResultsTab
): string {
  const programTitle = params.programName.trim() || 'Programa de Formación Empresarial';
  const today = new Intl.DateTimeFormat('es-CO', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  const lines: string[] = [
    'COTIZACIÓN — FORMACIÓN EMPRESARIAL',
    '==================================================',
    `Fecha: ${today}`,
    `Programa: ${programTitle}`,
    `Modalidad: ${params.modality}`,
    `Intensidad horaria: ${calc.hasValidHours ? `${calc.validHours} horas` : 'Por definir'}`,
    `Participantes cotizados: ${calc.validQuotedParticipants} (Cupo mínimo de equilibrio: ${calc.validMinSeats})`,
    '',
  ];

  if (activeTab === 'mixto' && mixed.assignedTotal > 0) {
    lines.push('PROPUESTA DE GRUPO MIXTO (DISTRIBUCIÓN POR CATEGORÍA)');
    lines.push('--------------------------------------------------');
    mixed.breakdown
      .filter((item) => item.participants > 0)
      .forEach((item) => {
        lines.push(
          `• ${item.label} (${item.subsidyPct}% subsidio): ${item.participants} part. × ${formatCOP(item.perCapita)} = ${formatCOP(item.subtotal)}`
        );
      });
    lines.push('');
    lines.push(`Total participantes distribuidos: ${mixed.assignedTotal}`);
    lines.push(`Valor total grupo mixto (inversión cliente): ${formatCOP(mixed.mixedTotalRevenue)}`);
    lines.push(`Promedio por participante: ${formatCOP(mixed.mixedAveragePerCapita)}`);
    if (mixed.mixedTotalSubsidy > 0) {
      lines.push(`Beneficio aplicado por subsidio: ${formatCOP(mixed.mixedTotalSubsidy)}`);
    }
    lines.push('');
    lines.push('TARIFAS DE REFERENCIA PER CÁPITA');
    lines.push('--------------------------------------------------');
    calc.rows.forEach((row) => {
      lines.push(
        `• ${row.code} (${row.subsidyPct}% subsidio): ${formatCOP(row.perCapita)} por participante`
      );
    });
  } else {
    lines.push('CUADRO DE TARIFAS POR CATEGORÍA (COP)');
    lines.push('--------------------------------------------------');
    calc.rows.forEach((row) => {
      lines.push(
        `• ${row.label} (${row.subsidyPct}% subsidio): ${formatCOP(row.perCapita)} per cápita | Total grupo (${calc.validQuotedParticipants} part.): ${formatCOP(row.groupTotal)}`
      );
    });
  }

  lines.push('');
  lines.push('OBSERVACIONES COMERCIALES');
  lines.push('--------------------------------------------------');
  lines.push(
    `• Valores expresados en pesos colombianos (COP), redondeados al múltiplo de $ 100 más cercano.`
  );
  if (calc.hasValidBreakeven) {
    const countToCheck = activeTab === 'mixto' ? mixed.assignedTotal : calc.validQuotedParticipants;
    if (countToCheck < calc.validMinSeats) {
      lines.push(
        `• Nota operativa: El grupo actual (${countToCheck} participantes) está por debajo del cupo mínimo de equilibrio (${calc.validMinSeats} participantes).`
      );
    } else {
      lines.push(
        `• Grupo habilitado: Cumple con el cupo mínimo de equilibrio requerido (${calc.validMinSeats} participantes).`
      );
    }
  }

  return lines.join('\n');
}
