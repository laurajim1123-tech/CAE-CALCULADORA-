import { useMemo, useState } from 'react';
import { AccessGate } from './components/AccessGate';
import { Header } from './components/Header';
import { MixedSimulator } from './components/MixedSimulator';
import { ParametersPanel } from './components/ParametersPanel';
import { QuoteActionBar } from './components/QuoteActionBar';
import { SummaryMetrics } from './components/SummaryMetrics';
import { TariffComparisonTable } from './components/TariffComparisonTable';
import {
  CategoryCode,
  DEFAULT_MIXED_DISTRIBUTION,
  DEFAULT_PROGRAM_PARAMS,
  DEFAULT_SUBSIDIES,
  MixedDistribution,
  ProgramParams,
  ResultsTab,
  SubsidyConfig,
} from './types/pricing';
import {
  calculateMixedSimulation,
  calculatePricing,
  generateQuoteSummaryText,
} from './utils/pricingEngine';

export default function App() {
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [params, setParams] = useState<ProgramParams>(DEFAULT_PROGRAM_PARAMS);
  const [subsidies, setSubsidies] = useState<SubsidyConfig>(DEFAULT_SUBSIDIES);
  const [distribution, setDistribution] = useState<MixedDistribution>(
    DEFAULT_MIXED_DISTRIBUTION
  );
  const [activeTab, setActiveTab] = useState<ResultsTab>('comparativa');

  const calc = useMemo(
    () => calculatePricing(params, subsidies),
    [params, subsidies]
  );

  const mixed = useMemo(
    () => calculateMixedSimulation(calc, distribution),
    [calc, distribution]
  );

  const summaryText = useMemo(
    () => generateQuoteSummaryText(params, calc, mixed, activeTab),
    [params, calc, mixed, activeTab]
  );

  const handleChangeParams = (patch: Partial<ProgramParams>) => {
    setParams((prev) => ({ ...prev, ...patch }));
  };

  const handleChangeSubsidy = (
    code: Exclude<CategoryCode, 'TD'>,
    value: number
  ) => {
    setSubsidies((prev) => ({ ...prev, [code]: value }));
  };

  const handleResetSubsidies = () => {
    setSubsidies(DEFAULT_SUBSIDIES);
  };

  const handleResetAll = () => {
    setParams(DEFAULT_PROGRAM_PARAMS);
    setSubsidies(DEFAULT_SUBSIDIES);
    setDistribution(DEFAULT_MIXED_DISTRIBUTION);
  };

  const handleChangeDistribution = (code: CategoryCode, count: number) => {
    setDistribution((prev) => ({ ...prev, [code]: Math.max(0, count) }));
  };

  const handleSyncToQuoted = () => {
    const target = calc.validQuotedParticipants;
    if (target <= 0) {
      setDistribution({ TA: 0, TB: 0, TC: 0, TD: 0 });
      return;
    }

    const currentTotal =
      distribution.TA + distribution.TB + distribution.TC + distribution.TD;

    if (currentTotal === 0) {
      setDistribution({ TA: target, TB: 0, TC: 0, TD: 0 });
      return;
    }

    const codes: CategoryCode[] = ['TA', 'TB', 'TC', 'TD'];
    const scaled: MixedDistribution = { TA: 0, TB: 0, TC: 0, TD: 0 };
    let allocated = 0;

    codes.forEach((code) => {
      const share = Math.floor((distribution[code] / currentTotal) * target);
      scaled[code] = share;
      allocated += share;
    });

    let remainder = target - allocated;
    const sortedByRemainder = [...codes].sort((a, b) => {
      const remA = (distribution[a] / currentTotal) * target - scaled[a];
      const remB = (distribution[b] / currentTotal) * target - scaled[b];
      return remB - remA;
    });

    for (let i = 0; i < sortedByRemainder.length && remainder > 0; i += 1) {
      scaled[sortedByRemainder[i]] += 1;
      remainder -= 1;
    }

    setDistribution(scaled);
  };

  const handleDistributeEvenly = () => {
    const target = calc.validQuotedParticipants;
    if (target <= 0) {
      setDistribution({ TA: 0, TB: 0, TC: 0, TD: 0 });
      return;
    }
    const base = Math.floor(target / 4);
    const rem = target % 4;
    setDistribution({
      TA: base + (rem > 0 ? 1 : 0),
      TB: base + (rem > 1 ? 1 : 0),
      TC: base + (rem > 2 ? 1 : 0),
      TD: base,
    });
  };

  const handleClearDistribution = () => {
    setDistribution({ TA: 0, TB: 0, TC: 0, TD: 0 });
  };

  const handlePrint = () => {
    window.print();
  };

  const handleLogout = async () => {
    const token = authToken;
    setAuthToken(null);
    if (token) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
      } catch {
        // Token already cleared from client memory
      }
    }
  };

  if (!authToken) {
    return <AccessGate onAuthenticated={setAuthToken} />;
  }

  const programDisplayTitle =
    params.programName.trim() || 'Programa de Formación Empresarial';

  return (
    <div id="top" className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onResetAll={handleResetAll}
        onPrint={handlePrint}
        onLogout={handleLogout}
      />

      <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Page Heading */}
        <div className="mb-6 sm:mb-7">
          <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-[#0F172A] [text-wrap:balance]">
            Cotizador y Simulador de Tarifas
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-500">
            <span className="font-medium text-slate-700">
              {programDisplayTitle}
            </span>
            <span aria-hidden="true">·</span>
            <span>{params.modality}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {calc.hasValidHours ? `${calc.validHours} horas` : 'Horas por definir'}
            </span>
            <span aria-hidden="true">·</span>
            <span>Pesos colombianos (COP)</span>
          </div>
        </div>

        {/* Main 2-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Parameters */}
          <div className="lg:col-span-5">
            <ParametersPanel
              params={params}
              subsidies={subsidies}
              onChangeParams={handleChangeParams}
              onChangeSubsidy={handleChangeSubsidy}
              onResetSubsidies={handleResetSubsidies}
              onResetAll={handleResetAll}
            />
          </div>

          {/* Right Column: Live Results & Actions */}
          <div className="lg:col-span-7 space-y-6">
            {/* Top Summary Metrics Strip */}
            <SummaryMetrics
              calc={calc}
              mixed={mixed}
              modality={params.modality}
              activeTab={activeTab}
            />

            {/* Main Results Surface with Segmented Tab Control */}
            <section
              aria-label="Resultados de tarifas y simulación"
              className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden print-clean-card"
            >
              {/* Card Header with Segmented Tabs */}
              <div className="px-5 py-4 sm:px-6 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-base font-bold text-[#0F172A]">
                    {activeTab === 'comparativa'
                      ? 'Tabla Comparativa de Tarifas'
                      : 'Simulador de Grupo Mixto'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    {activeTab === 'comparativa'
                      ? `Proyección por categoría para ${calc.validQuotedParticipants} participantes`
                      : 'Distribución heterogénea o multiempresarial por categoría'}
                  </p>
                </div>

                {/* Interactive Segmented Control */}
                <div
                  role="tablist"
                  aria-label="Vista de simulación"
                  className="no-print inline-flex items-center p-1 bg-slate-100 rounded-lg self-start sm:self-auto shrink-0"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'comparativa'}
                    onClick={() => setActiveTab('comparativa')}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeTab === 'comparativa'
                        ? 'bg-white text-[#0F172A] shadow-xs'
                        : 'text-slate-600 hover:text-[#0F172A]'
                    }`}
                  >
                    Tarifas TA–TD
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'mixto'}
                    onClick={() => setActiveTab('mixto')}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeTab === 'mixto'
                        ? 'bg-white text-[#0F172A] shadow-xs'
                        : 'text-slate-600 hover:text-[#0F172A]'
                    }`}
                  >
                    Simulador Mixto
                  </button>
                </div>
              </div>

              {/* Active Tab Panel */}
              {activeTab === 'comparativa' ? (
                <TariffComparisonTable calc={calc} />
              ) : (
                <MixedSimulator
                  calc={calc}
                  mixed={mixed}
                  distribution={distribution}
                  onChangeDistribution={handleChangeDistribution}
                  onSyncToQuoted={handleSyncToQuoted}
                  onDistributeEvenly={handleDistributeEvenly}
                  onClearDistribution={handleClearDistribution}
                />
              )}
            </section>

            {/* Primary Commercial Action Bar */}
            <QuoteActionBar
              summaryText={summaryText}
              activeTab={activeTab}
              hasMixedAssigned={mixed.assignedTotal > 0}
            />
          </div>
        </div>
      </main>

      <footer className="no-print border-t border-[#E2E8F0] bg-white mt-auto">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <span>Cotizador y Simulador de Tarifas — Formación Empresarial</span>
            <span className="md:hidden" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={handleLogout}
              className="md:hidden font-medium text-slate-600 hover:text-[#D90452] transition-colors cursor-pointer"
            >
              Bloquear acceso
            </button>
          </div>
          <span>
            Tarifa TD redondeada hacia arriba al múltiplo de $ 100 COP ·
            Categorías TA, TB y TC al múltiplo de $ 100 más cercano
          </span>
        </div>
      </footer>
    </div>
  );
}
