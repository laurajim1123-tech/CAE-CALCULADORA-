import { useState } from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';
import {
  CategoryCode,
  DEFAULT_SUBSIDIES,
  MODALITIES,
  ProgramModality,
  ProgramParams,
  SubsidyConfig,
} from '../types/pricing';
import {
  formatThousandsInput,
  parseSafeInt,
  parseSafeNumber,
  sanitizeIntegerInput,
} from '../utils/pricingEngine';

interface ParametersPanelProps {
  params: ProgramParams;
  subsidies: SubsidyConfig;
  onChangeParams: (patch: Partial<ProgramParams>) => void;
  onChangeSubsidy: (code: Exclude<CategoryCode, 'TD'>, value: number) => void;
  onResetSubsidies: () => void;
  onResetAll: () => void;
}

const EDITABLE_CATEGORIES: Array<{
  code: Exclude<CategoryCode, 'TD'>;
  name: string;
}> = [
  { code: 'TA', name: 'Categoría TA' },
  { code: 'TB', name: 'Categoría TB' },
  { code: 'TC', name: 'Categoría TC' },
];

export function ParametersPanel({
  params,
  subsidies,
  onChangeParams,
  onChangeSubsidy,
  onResetSubsidies,
  onResetAll,
}: ParametersPanelProps) {
  const [subsidiesOpen, setSubsidiesOpen] = useState(false);

  const minSeatsNum = parseSafeInt(params.minBreakevenSeats);
  const hoursNum = parseSafeNumber(params.hours, 0);
  const participantsNum = parseSafeInt(params.quotedParticipants);

  const isCustomSubsidy =
    subsidies.TA !== DEFAULT_SUBSIDIES.TA ||
    subsidies.TB !== DEFAULT_SUBSIDIES.TB ||
    subsidies.TC !== DEFAULT_SUBSIDIES.TC;

  const handleCurrencyChange = (raw: string) => {
    onChangeParams({ baseCost: sanitizeIntegerInput(raw) });
  };

  const handleDecimalChange = (
    field: 'hours' | 'operationalMarkupPct',
    raw: string
  ) => {
    const cleaned = raw.replace(/[^0-9.,]/g, '').replace(',', '.');
    const parts = cleaned.split('.');
    const normalized =
      parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : cleaned;
    onChangeParams({ [field]: normalized });
  };

  const handleIntegerChange = (
    field: 'minBreakevenSeats' | 'quotedParticipants',
    raw: string
  ) => {
    onChangeParams({ [field]: sanitizeIntegerInput(raw) });
  };

  const handleSubsidyInput = (
    code: Exclude<CategoryCode, 'TD'>,
    raw: string
  ) => {
    if (raw.trim() === '') {
      onChangeSubsidy(code, 0);
      return;
    }
    const parsed = parseFloat(raw.replace(',', '.'));
    if (!Number.isFinite(parsed)) return;
    const clamped = Math.min(100, Math.max(0, parsed));
    onChangeSubsidy(code, clamped);
  };

  return (
    <section
      aria-label="Parámetros de cotización"
      className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden print-clean-card"
    >
      {/* Section A Header */}
      <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-[#E2E8F0] flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-bold text-[#0F172A]">
            Datos del Programa y Costos Base
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Sección A · Parámetros operativos y de grupo
          </p>
        </div>
        <button
          type="button"
          onClick={onResetAll}
          title="Restablecer ejemplo inicial"
          className="no-print md:hidden inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Restablecer</span>
        </button>
      </div>

      {/* Section A Fields */}
      <div className="p-5 sm:p-6 space-y-5">
        {/* Program Name */}
        <div>
          <label
            htmlFor="program-name"
            className="block text-sm font-medium text-[#0F172A] mb-1.5"
          >
            Nombre del programa / curso
          </label>
          <input
            id="program-name"
            type="text"
            value={params.programName}
            onChange={(e) => onChangeParams({ programName: e.target.value })}
            placeholder="Ej. Analítica de Datos para Equipos Comerciales"
            className="w-full h-11 px-3.5 text-sm text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg placeholder:text-slate-400 focus:outline-none focus:border-[#D90452] focus:ring-2 focus:ring-[#D90452]/15 transition-colors"
          />
        </div>

        {/* Modality + Hours */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="program-modality"
              className="block text-sm font-medium text-[#0F172A] mb-1.5"
            >
              Modalidad / Formato
            </label>
            <div className="relative">
              <select
                id="program-modality"
                value={params.modality}
                onChange={(e) =>
                  onChangeParams({
                    modality: e.target.value as ProgramModality,
                  })
                }
                className="w-full h-11 pl-3.5 pr-9 text-sm text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg appearance-none focus:outline-none focus:border-[#D90452] focus:ring-2 focus:ring-[#D90452]/15 transition-colors cursor-pointer"
              >
                {MODALITIES.map((mod) => (
                  <option key={mod} value={mod}>
                    {mod}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="w-4 h-4 text-slate-500 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="program-hours"
              className="block text-sm font-medium text-[#0F172A] mb-1.5"
            >
              Intensidad horaria
            </label>
            <div className="relative">
              <input
                id="program-hours"
                type="text"
                inputMode="decimal"
                value={params.hours}
                onChange={(e) => handleDecimalChange('hours', e.target.value)}
                placeholder="24"
                className={`w-full h-11 pl-3.5 pr-14 text-sm font-mono tabular-nums text-[#0F172A] bg-white border rounded-lg placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${
                  hoursNum <= 0
                    ? 'border-amber-400 focus:border-amber-500 focus:ring-amber-500/15'
                    : 'border-[#E2E8F0] focus:border-[#D90452] focus:ring-[#D90452]/15'
                }`}
              />
              <span className="text-xs text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                horas
              </span>
            </div>
            {hoursNum <= 0 && (
              <p className="text-xs text-amber-700 mt-1">
                Ingresa horas mayores a 0 para calcular valor hora.
              </p>
            )}
          </div>
        </div>

        {/* Base Cost + Operational Markup */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
          <div className="sm:col-span-7">
            <label
              htmlFor="base-cost"
              className="block text-sm font-medium text-[#0F172A] mb-1.5"
            >
              Costo base proveedor (COP)
            </label>
            <div className="relative">
              <span className="text-sm font-mono font-medium text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                $
              </span>
              <input
                id="base-cost"
                type="text"
                inputMode="numeric"
                value={formatThousandsInput(params.baseCost)}
                onChange={(e) => handleCurrencyChange(e.target.value)}
                placeholder="6.500.000"
                className="w-full h-11 pl-8 pr-3.5 text-sm font-mono tabular-nums text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg placeholder:text-slate-400 focus:outline-none focus:border-[#D90452] focus:ring-2 focus:ring-[#D90452]/15 transition-colors"
              />
            </div>
          </div>

          <div className="sm:col-span-5">
            <label
              htmlFor="operational-markup"
              className="block text-sm font-medium text-[#0F172A] mb-1.5"
            >
              Incremento operativo
            </label>
            <div className="relative">
              <input
                id="operational-markup"
                type="text"
                inputMode="decimal"
                value={params.operationalMarkupPct}
                onChange={(e) =>
                  handleDecimalChange('operationalMarkupPct', e.target.value)
                }
                placeholder="15"
                className="w-full h-11 pl-3.5 pr-9 text-sm font-mono tabular-nums text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg placeholder:text-slate-400 focus:outline-none focus:border-[#D90452] focus:ring-2 focus:ring-[#D90452]/15 transition-colors"
              />
              <span className="text-sm font-mono text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                %
              </span>
            </div>
          </div>
        </div>

        {/* Min Breakeven Seats + Real Quoted Participants */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 border-t border-slate-100">
          <div>
            <label
              htmlFor="min-seats"
              className="block text-sm font-medium text-[#0F172A] mb-1.5"
            >
              Cupo mínimo de equilibrio
            </label>
            <div className="relative">
              <input
                id="min-seats"
                type="text"
                inputMode="numeric"
                value={params.minBreakevenSeats}
                onChange={(e) =>
                  handleIntegerChange('minBreakevenSeats', e.target.value)
                }
                placeholder="15"
                className={`w-full h-11 pl-3.5 pr-14 text-sm font-mono tabular-nums text-[#0F172A] bg-white border rounded-lg placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${
                  minSeatsNum <= 0
                    ? 'border-amber-400 focus:border-amber-500 focus:ring-amber-500/15'
                    : 'border-[#E2E8F0] focus:border-[#D90452] focus:ring-[#D90452]/15'
                }`}
              />
              <span className="text-xs text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                part.
              </span>
            </div>
            {minSeatsNum <= 0 ? (
              <p className="text-xs text-amber-700 mt-1">
                Debe ser mayor a 0 para calcular la tarifa unitaria.
              </p>
            ) : (
              <p className="text-xs text-slate-500 mt-1">
                Base para calcular la tarifa plena TD.
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="quoted-participants"
              className="block text-sm font-medium text-[#0F172A] mb-1.5"
            >
              Participantes a cotizar
            </label>
            <div className="relative">
              <input
                id="quoted-participants"
                type="text"
                inputMode="numeric"
                value={params.quotedParticipants}
                onChange={(e) =>
                  handleIntegerChange('quotedParticipants', e.target.value)
                }
                placeholder="20"
                className="w-full h-11 pl-3.5 pr-14 text-sm font-mono tabular-nums text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg placeholder:text-slate-400 focus:outline-none focus:border-[#D90452] focus:ring-2 focus:ring-[#D90452]/15 transition-colors"
              />
              <span className="text-xs text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                part.
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {participantsNum <= 0
                ? 'Ingresa participantes reales para proyectar el grupo.'
                : 'Tamaño real del grupo para proyectar ingresos.'}
            </p>
          </div>
        </div>
      </div>

      {/* Section B: Collapsible Subsidy Rules */}
      <div className="border-t border-[#E2E8F0]">
        <button
          type="button"
          onClick={() => setSubsidiesOpen((prev) => !prev)}
          aria-expanded={subsidiesOpen}
          className="w-full px-5 py-4 sm:px-6 flex items-center justify-between gap-4 text-left hover:bg-slate-50/80 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#D90452]"
        >
          <div className="min-w-0">
            <h3 className="font-display text-sm font-bold text-[#0F172A]">
              Esquema de Subsidios por Categoría
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums truncate">
              Sección B · TA {subsidies.TA}% · TB {subsidies.TB}% · TC{' '}
              {subsidies.TC}% · TD 0%
            </p>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
              subsidiesOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {subsidiesOpen && (
          <div className="px-5 pb-5 sm:px-6 sm:pb-6 pt-1 space-y-3 border-t border-slate-100">
            <div className="flex items-center justify-between gap-3 pt-2">
              <p className="text-xs text-slate-500">
                Porcentaje subsidiado sobre la tarifa plena (TD).
              </p>
              {isCustomSubsidy && (
                <button
                  type="button"
                  onClick={onResetSubsidies}
                  className="text-xs font-semibold text-[#D90452] hover:text-[#BE0347] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Restaurar base
                </button>
              )}
            </div>

            <div className="divide-y divide-slate-100">
              {EDITABLE_CATEGORIES.map(({ code, name }) => {
                const subPct = subsidies[code];
                const payPct = Math.max(0, 100 - subPct);
                return (
                  <div
                    key={code}
                    className="py-2.5 flex items-center justify-between gap-4"
                  >
                    <div>
                      <label
                        htmlFor={`subsidy-${code}`}
                        className="block text-sm font-medium text-[#0F172A]"
                      >
                        {name}
                      </label>
                      <span className="text-xs text-slate-500 font-mono tabular-nums">
                        Paga {payPct}% de tarifa TD
                      </span>
                    </div>
                    <div className="relative w-24 shrink-0">
                      <input
                        id={`subsidy-${code}`}
                        type="number"
                        min={0}
                        max={100}
                        step={1}
                        value={subPct}
                        onChange={(e) =>
                          handleSubsidyInput(code, e.target.value)
                        }
                        className="w-full h-10 pl-3 pr-7 text-right text-sm font-mono tabular-nums text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#D90452] focus:ring-2 focus:ring-[#D90452]/15 transition-colors"
                      />
                      <span className="text-xs font-mono text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                        %
                      </span>
                    </div>
                  </div>
                );
              })}

              {/* TD Read-only Reference */}
              <div className="py-2.5 flex items-center justify-between gap-4">
                <div>
                  <span className="block text-sm font-medium text-[#0F172A]">
                    Categoría TD (No afiliado / Plena)
                  </span>
                  <span className="text-xs text-slate-500 font-mono tabular-nums">
                    Paga 100% · Tarifa base de referencia
                  </span>
                </div>
                <div className="w-24 shrink-0 h-10 px-3 flex items-center justify-end text-sm font-mono tabular-nums text-slate-500 bg-slate-50 border border-[#E2E8F0] rounded-lg">
                  0%
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
