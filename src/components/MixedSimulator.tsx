import { Minus, Plus } from 'lucide-react';
import {
  CategoryCode,
  MixedDistribution,
  MixedSimulationResult,
  PricingCalculationResult,
} from '../types/pricing';
import { formatCOP, formatPercent, sanitizeIntegerInput } from '../utils/pricingEngine';

interface MixedSimulatorProps {
  calc: PricingCalculationResult;
  mixed: MixedSimulationResult;
  distribution: MixedDistribution;
  onChangeDistribution: (code: CategoryCode, count: number) => void;
  onSyncToQuoted: () => void;
  onDistributeEvenly: () => void;
  onClearDistribution: () => void;
}

export function MixedSimulator({
  calc,
  mixed,
  distribution,
  onChangeDistribution,
  onSyncToQuoted,
  onDistributeEvenly,
  onClearDistribution,
}: MixedSimulatorProps) {
  if (!calc.hasValidBreakeven) {
    return (
      <div className="px-6 py-12 text-center">
        <p className="font-display text-sm font-bold text-[#0F172A]">
          Define primero el cupo mínimo de equilibrio
        </p>
        <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
          Ingresa un cupo mínimo mayor a cero en el panel izquierdo para
          habilitar la simulación de grupos mixtos.
        </p>
      </div>
    );
  }

  const target = calc.validQuotedParticipants;
  const isExactMatch = target > 0 && mixed.remainingToAssign === 0;
  const isOverAssigned = mixed.remainingToAssign < 0;
  const progressPct =
    target > 0 ? Math.min(100, (mixed.assignedTotal / target) * 100) : 0;

  const handleStep = (code: CategoryCode, delta: number) => {
    const next = Math.max(0, (distribution[code] || 0) + delta);
    onChangeDistribution(code, next);
  };

  const handleDirectInput = (code: CategoryCode, raw: string) => {
    const cleaned = sanitizeIntegerInput(raw);
    const parsed = cleaned === '' ? 0 : parseInt(cleaned, 10);
    onChangeDistribution(code, Math.max(0, parsed));
  };

  return (
    <div>
      {/* Distribution Alignment Header */}
      <div className="px-5 py-4 sm:px-6 border-b border-[#E2E8F0] bg-slate-50/50">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[#0F172A] tabular-nums">
              Participantes distribuidos: {mixed.assignedTotal}{' '}
              <span className="font-normal text-slate-500">
                de {target} cotizados
              </span>
            </p>
            <p
              className={`text-xs mt-0.5 tabular-nums ${
                isExactMatch
                  ? 'text-[#15803D]'
                  : isOverAssigned
                    ? 'text-[#B45309]'
                    : 'text-slate-500'
              }`}
            >
              {isExactMatch
                ? 'Distribución completa y alineada con el grupo cotizado.'
                : isOverAssigned
                  ? `Excede el grupo cotizado en ${Math.abs(mixed.remainingToAssign)} participantes.`
                  : target > 0
                    ? `Faltan ${mixed.remainingToAssign} participantes por asignar.`
                    : 'Asigna participantes en cada categoría para simular.'}
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-3 text-xs font-medium">
            {!isExactMatch && target > 0 && (
              <button
                type="button"
                onClick={onSyncToQuoted}
                className="text-[#D90452] hover:text-[#BE0347] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Ajustar a {target}
              </button>
            )}
            <button
              type="button"
              onClick={onDistributeEvenly}
              className="text-slate-600 hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reparto equitativo
            </button>
            <button
              type="button"
              onClick={onClearDistribution}
              className="text-slate-500 hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Limpiar
            </button>
          </div>
        </div>

        {/* Clean thin progress indicator */}
        {target > 0 && (
          <div className="mt-3 h-1.5 w-full bg-slate-200/80 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-200 ${
                isOverAssigned
                  ? 'bg-[#D97706]'
                  : isExactMatch
                    ? 'bg-[#16A34A]'
                    : 'bg-[#D90452]'
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}
      </div>

      {/* Category Distribution Rows */}
      <div className="divide-y divide-slate-100">
        {mixed.breakdown.map((item) => (
          <div
            key={item.code}
            className="px-5 py-3.5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
          >
            <div className="flex items-baseline justify-between sm:justify-start gap-3 min-w-0">
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-sm font-bold text-[#0F172A]">
                    {item.code}
                  </span>
                  <span className="text-xs text-slate-500 font-mono tabular-nums">
                    {item.subsidyPct}% subsidio · {formatCOP(item.perCapita)} /
                    part.
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-5">
              {/* Stepper Input */}
              <div className="inline-flex items-center border border-[#E2E8F0] rounded-lg bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={() => handleStep(item.code, -1)}
                  disabled={item.participants <= 0}
                  aria-label={`Restar participante en ${item.label}`}
                  className="no-print w-9 h-9 flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label={`Participantes en ${item.label}`}
                  value={item.participants}
                  onChange={(e) => handleDirectInput(item.code, e.target.value)}
                  className="w-12 h-9 text-center text-sm font-mono tabular-nums font-semibold text-[#0F172A] border-x border-[#E2E8F0] focus:outline-none focus:bg-[#FFF1F5]/50"
                />
                <button
                  type="button"
                  onClick={() => handleStep(item.code, 1)}
                  aria-label={`Sumar participante en ${item.label}`}
                  className="no-print w-9 h-9 flex items-center justify-center text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              {/* Row Subtotal */}
              <div className="w-32 text-right">
                <span className="block font-mono text-sm font-semibold text-[#0F172A] tabular-nums">
                  {formatCOP(item.subtotal)}
                </span>
                {item.subsidySubtotal > 0 && (
                  <span className="block text-[11px] font-mono text-slate-500 tabular-nums">
                    Sub. {formatCOP(item.subsidySubtotal)}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Mixed Financial Totals */}
      <div className="border-t border-[#E2E8F0] px-5 py-5 sm:px-6 bg-slate-50/40">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          <div>
            <span className="block text-xs text-slate-500">
              Total Grupo Mixto (Cliente)
            </span>
            <span className="block mt-1 font-mono text-lg font-bold text-[#D90452] tabular-nums">
              {formatCOP(mixed.mixedTotalRevenue)}
            </span>
          </div>

          <div>
            <span className="block text-xs text-slate-500">
              Promedio Per Cápita
            </span>
            <span className="block mt-1 font-mono text-lg font-semibold text-[#0F172A] tabular-nums">
              {mixed.assignedTotal > 0
                ? formatCOP(mixed.mixedAveragePerCapita)
                : '$ 0'}
            </span>
          </div>

          <div>
            <span className="block text-xs text-slate-500">
              Aporte Subsidio Total
            </span>
            <span className="block mt-1 font-mono text-lg font-semibold text-[#0F172A] tabular-nums">
              {formatCOP(mixed.mixedTotalSubsidy)}
            </span>
          </div>

          <div>
            <span className="block text-xs text-slate-500">
              Cobertura Directa s/ Base
            </span>
            <span
              className={`block mt-1 font-mono text-lg font-semibold tabular-nums ${
                calc.validBaseCost <= 0
                  ? 'text-slate-400'
                  : mixed.mixedBaseCoveragePct >= 100
                    ? 'text-[#15803D]'
                    : 'text-[#B45309]'
              }`}
            >
              {calc.validBaseCost > 0
                ? formatPercent(mixed.mixedBaseCoveragePct, 1)
                : '—'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
