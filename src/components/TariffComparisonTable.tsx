import { PricingCalculationResult } from '../types/pricing';
import { formatCOP, formatPercent } from '../utils/pricingEngine';

interface TariffComparisonTableProps {
  calc: PricingCalculationResult;
}

export function TariffComparisonTable({ calc }: TariffComparisonTableProps) {
  if (!calc.hasValidBreakeven) {
    return (
      <div className="px-6 py-12 text-center">
        <p className="font-display text-sm font-bold text-[#0F172A]">
          Ingresa un cupo mínimo de equilibrio mayor a cero
        </p>
        <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
          El cupo mínimo define la tarifa plena per cápita (Categoría TD) a
          partir de la cual se calculan automáticamente los subsidios TA, TB y
          TC.
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* Main Comparative Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#E2E8F0] bg-slate-50/70 text-xs font-semibold text-slate-600">
              <th scope="col" className="py-3.5 pl-5 sm:pl-6 pr-3">
                Categoría
              </th>
              <th scope="col" className="py-3.5 px-3 text-right whitespace-nowrap">
                % Subsidio
              </th>
              <th scope="col" className="py-3.5 px-3 text-right whitespace-nowrap">
                Valor Per Cápita ($ COP)
              </th>
              <th scope="col" className="py-3.5 px-3 text-right whitespace-nowrap">
                Total Grupo Cerrado ($ COP)
              </th>
              <th
                scope="col"
                className="py-3.5 pl-3 pr-5 sm:pr-6 text-right whitespace-nowrap"
              >
                Cobertura s/ Base
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {calc.rows.map((row) => {
              const isFullTariff = row.code === 'TD';
              const coversBase = row.baseCostCoveragePct >= 100;
              return (
                <tr
                  key={row.code}
                  className={`transition-colors hover:bg-slate-50/80 ${
                    isFullTariff ? 'bg-[#FFF1F5]/40' : ''
                  }`}
                >
                  <td className="py-4 pl-5 sm:pl-6 pr-3">
                    <div className="flex items-baseline gap-2">
                      <span
                        className={`font-display font-bold ${
                          isFullTariff ? 'text-[#D90452]' : 'text-[#0F172A]'
                        }`}
                      >
                        {row.code}
                      </span>
                      <span className="text-xs text-slate-500">
                        {row.description}
                      </span>
                    </div>
                  </td>

                  <td className="py-4 px-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                    {row.subsidyPct}%
                  </td>

                  <td className="py-4 px-3 text-right font-mono tabular-nums font-semibold text-[#0F172A] whitespace-nowrap">
                    {formatCOP(row.perCapita)}
                  </td>

                  <td
                    className={`py-4 px-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                      isFullTariff ? 'text-[#D90452]' : 'text-[#0F172A]'
                    }`}
                  >
                    {formatCOP(row.groupTotal)}
                  </td>

                  <td className="py-4 pl-3 pr-5 sm:pr-6 text-right whitespace-nowrap">
                    <span
                      className={`font-mono text-xs font-medium tabular-nums ${
                        calc.validBaseCost <= 0
                          ? 'text-slate-400'
                          : coversBase
                            ? 'text-[#15803D]'
                            : 'text-slate-600'
                      }`}
                    >
                      {calc.validBaseCost > 0
                        ? formatPercent(row.baseCostCoveragePct, 1)
                        : '—'}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Group Financial Projection Footer Strip */}
      <div className="border-t border-[#E2E8F0] px-5 py-4 sm:px-6 sm:py-5 bg-slate-50/40">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 mb-3">
          <h3 className="text-xs font-semibold text-[#0F172A]">
            Proyección financiera del grupo ({calc.validQuotedParticipants}{' '}
            participantes a tarifa plena TD)
          </h3>
          <span className="text-xs text-slate-500">
            Redondeo al múltiplo de $ 100 COP
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
          <div>
            <span className="block text-xs text-slate-500">
              Valor total pleno (TD)
            </span>
            <span className="block mt-1 font-mono text-base font-semibold text-[#0F172A] tabular-nums">
              {formatCOP(calc.fullTariffGroupRevenue)}
            </span>
          </div>

          <div>
            <span className="block text-xs text-slate-500">
              Margen sobre costo base
            </span>
            <span
              className={`block mt-1 font-mono text-base font-semibold tabular-nums ${
                calc.fullTariffMarginOverBase >= 0
                  ? 'text-[#15803D]'
                  : 'text-[#B45309]'
              }`}
            >
              {calc.fullTariffMarginOverBase >= 0 ? '+' : ''}
              {formatCOP(calc.fullTariffMarginOverBase)}
              {calc.validBaseCost > 0 && (
                <span className="text-xs font-normal text-slate-500 ml-1.5">
                  ({formatPercent(calc.fullTariffBaseCoveragePct, 0)})
                </span>
              )}
            </span>
          </div>

          <div>
            <span className="block text-xs text-slate-500">
              Resultado vs costo operativo
            </span>
            <span
              className={`block mt-1 font-mono text-base font-semibold tabular-nums ${
                calc.fullTariffMarginOverOperational >= 0
                  ? 'text-[#15803D]'
                  : 'text-[#B45309]'
              }`}
            >
              {calc.fullTariffMarginOverOperational >= 0 ? '+' : ''}
              {formatCOP(calc.fullTariffMarginOverOperational)}
              {calc.operationalTotalCost > 0 && (
                <span className="text-xs font-normal text-slate-500 ml-1.5">
                  ({formatPercent(calc.fullTariffOperationalCoveragePct, 0)})
                </span>
              )}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
