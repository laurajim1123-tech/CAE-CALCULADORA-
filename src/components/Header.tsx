import { Printer } from 'lucide-react';
import { ResultsTab } from '../types/pricing';

interface HeaderProps {
  activeTab: ResultsTab;
  onSelectTab: (tab: ResultsTab) => void;
  onResetAll: () => void;
  onPrint: () => void;
  onLogout: () => void;
}

export function Header({
  activeTab,
  onSelectTab,
  onResetAll,
  onPrint,
  onLogout,
}: HeaderProps) {
  return (
    <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#E2E8F0]">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="font-display text-base sm:text-lg font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0"
        >
          Formación Empresarial
        </a>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <button
            type="button"
            onClick={() => onSelectTab('comparativa')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
              activeTab === 'comparativa'
                ? 'text-[#0F172A] border-[#D90452]'
                : 'border-transparent hover:text-[#0F172A]'
            }`}
          >
            Tabla Comparativa
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('mixto')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
              activeTab === 'mixto'
                ? 'text-[#0F172A] border-[#D90452]'
                : 'border-transparent hover:text-[#0F172A]'
            }`}
          >
            Simulador Mixto
          </button>
          <button
            type="button"
            onClick={onResetAll}
            className="py-1 border-b-2 border-transparent hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Restablecer
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="py-1 border-b-2 border-transparent hover:text-[#D90452] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Bloquear
          </button>
        </nav>

        {/* Zone 3: Single secondary-weight header utility action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onPrint}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg hover:bg-slate-50 hover:border-slate-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D90452]"
          >
            <Printer className="w-4 h-4 text-slate-600" aria-hidden="true" />
            <span>Imprimir PDF</span>
          </button>
        </div>
      </div>
    </header>
  );
}
