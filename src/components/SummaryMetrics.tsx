import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import {
  MixedSimulationResult,
  PricingCalculationResult,
  ProgramModality,
  ResultsTab,
} from '../types/pricing';
import { formatCOP, formatPercent } from '../utils/pricingEngine';

interface SummaryMetricsProps {
  calc: PricingCalculationResult;
  mixed: MixedSimulationResult;
  modality: ProgramModality;
  activeTab: ResultsTab;
}

export function SummaryMetrics({
  calc,
  mixed,
  modality,
  activeTab,
}: SummaryMetricsProps) {
  const isMixedView = activeTab === 'mixto';
  const activeCount = isMixedView
    ? mixed.assignedTotal
    : calc.validQuotedParticipants;
  const isBreakevenMet = isMixedView
    ? mixed.isMixedBreakevenMet
    : calc.isBreakevenMet;
  const diffFromMin = isMixedView
    ? mixed.mixedDiffFromMin
    : calc.participantsDiffFromMin;
  const operationalCoverage = isMixedView
    ? mixed.mixedFullValueOperationalCoveragePct
    : calc.fullTariffOperationalCoveragePct;

  return (
    <section
      aria-label="Resumen operativo y punto de equilibrio"
      className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden print-clean-card"
    >
      <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E2E8F0]">
        {/* Metric 1: Costo Total Operativo */}
        <div className="p-5 sm:p-6 flex flex-col justify-between">
          <span className="text-xs font-medium text-slate-500">
            Costo Total Operativo
          </span>
          <p className="mt-2 font-mono text-2xl sm:text-[26px] font-semibold tracking-tight text-[#0F172A] tabular-nums leading-none">
            {formatCOP(calc.operationalTotalCost)}
          </p>
          <p className="mt-2.5 text-xs text-slate-500 tabular-nums">
            Base {formatCOP(calc.validBaseCost)} · +
            {formatPercent(calc.validMarkupPct, 1)} operativo
          </p>
        </div>

        {/* Metric 2: Valor Hora Programa */}
        <div className="p-5 sm:p-6 flex flex-col justify-between">
          <span className="text-xs font-medium text-slate-500">
            Valor Hora Programa
          </span>
          <p className="mt-2 font-mono text-2xl sm:text-[26px] font-semibold tracking-tight text-[#0F172A] tabular-nums leading-none">
            {calc.hasValidHours ? formatCOP(calc.hourlyRate) : '—'}
          </p>
          <p className="mt-2.5 text-xs text-slate-500 tabular-nums">
            {calc.hasValidHours
              ? `${calc.validHours} horas · ${modality}`
              : 'Define la intensidad horaria'}
          </p>
        </div>

        {/* Metric 3: Alerta Inteligente de Equilibrio */}
        <div
          className={`p-5 sm:p-6 flex flex-col justify-between transition-colors ${
            !calc.hasValidBreakeven
              ? 'bg-slate-50/70'
              : isBreakevenMet
                ? 'bg-[#F0FDF4]'
                : 'bg-[#FFFBEB]'
          }`}
        >
          <div className="flex items-center gap-2">
            {!calc.hasValidBreakeven ? (
              <Info
                className="w-4 h-4 text-slate-500 shrink-0"
                aria-hidden="true"
              />
            ) : isBreakevenMet ? (
              <CheckCircle2
                className="w-4 h-4 text-[#16A34A] shrink-0"
                aria-hidden="true"
              />
            ) : (
              <AlertTriangle
                className="w-4 h-4 text-[#D97706] shrink-0"
                aria-hidden="true"
              />
            )}
            <span
              className={`text-xs font-semibold ${
                !calc.hasValidBreakeven
                  ? 'text-slate-600'
                  : isBreakevenMet
                    ? 'text-[#15803D]'
                    : 'text-[#B45309]'
              }`}
            >
              {!calc.hasValidBreakeven
                ? 'Sin cupo mínimo definido'
                : isBreakevenMet
                  ? 'Punto de equilibrio cubierto'
                  : 'Por debajo del equilibrio'}
            </span>
          </div>

          <p
            className={`mt-2 font-mono text-lg sm:text-xl font-semibold tracking-tight tabular-nums leading-snug ${
              !calc.hasValidBreakeven
                ? 'text-slate-600'
                : isBreakevenMet
                  ? 'text-[#14532D]'
                  : 'text-[#92400E]'
            }`}
          >
            {!calc.hasValidBreakeven
              ? 'Requiere cupo > 0'
              : isBreakevenMet
                ? diffFromMin === 0
                  ? `${activeCount} de ${calc.validMinSeats} part. (Exacto)`
                  : `+${diffFromMin} sobre el mínimo`
                : `Faltan ${Math.abs(diffFromMin)} participantes`}
          </p>

          <p
            className={`mt-2 text-xs tabular-nums ${
              !calc.hasValidBreakeven
                ? 'text-slate-500'
                : isBreakevenMet
                  ? 'text-[#166534]'
                  : 'text-[#92400E]'
            }`}
          >
            {!calc.hasValidBreakeven
              ? 'Ingresa el cupo mínimo en el panel izquierdo.'
              : isBreakevenMet
                ? `Cobertura operativa TD: ${formatPercent(operationalCoverage, 0)}`
                : `${activeCount} de ${calc.validMinSeats} mín. · Cobertura TD: ${formatPercent(operationalCoverage, 0)}`}
          </p>
        </div>
      </div>
    </section>
  );
}
