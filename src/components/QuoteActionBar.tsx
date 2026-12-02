import { useState } from 'react';
import { Check, Copy, Eye, EyeOff } from 'lucide-react';
import { ResultsTab } from '../types/pricing';

interface QuoteActionBarProps {
  summaryText: string;
  activeTab: ResultsTab;
  hasMixedAssigned: boolean;
}

export function QuoteActionBar({
  summaryText,
  activeTab,
  hasMixedAssigned,
}: QuoteActionBarProps) {
  const [copied, setCopied] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(summaryText);
      } else {
        throw new Error('Clipboard API unavailable');
      }
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = summaryText;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }

    setCopied(true);
    window.setTimeout(() => {
      setCopied(false);
    }, 2200);
  };

  const contextLabel =
    activeTab === 'mixto' && hasMixedAssigned
      ? 'Incluye desglose del grupo mixto y tarifas de referencia'
      : 'Incluye cuadro comparativo TA, TB, TC y TD';

  return (
    <section
      aria-label="Acciones de cotización"
      className="no-print bg-white border border-[#E2E8F0] rounded-xl overflow-hidden"
    >
      <div className="px-5 py-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#0F172A]">
            Resumen listo para propuesta o correo
          </p>
          <p className="text-xs text-slate-500 mt-0.5">{contextLabel}</p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setShowPreview((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-[#E2E8F0] rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D90452]"
          >
            {showPreview ? (
              <EyeOff className="w-4 h-4 text-slate-500" aria-hidden="true" />
            ) : (
              <Eye className="w-4 h-4 text-slate-500" aria-hidden="true" />
            )}
            <span>{showPreview ? 'Ocultar texto' : 'Vista previa'}</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D90452] ${
              copied
                ? 'bg-[#16A34A] hover:bg-[#15803D]'
                : 'bg-[#D90452] hover:bg-[#BE0347]'
            }`}
          >
            {copied ? (
              <>
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Copiado</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" aria-hidden="true" />
                <span>Copiar Resumen para Cotización</span>
              </>
            )}
          </button>
        </div>
      </div>

      {showPreview && (
        <div className="border-t border-[#E2E8F0] px-5 py-4 sm:px-6 bg-slate-50/70">
          <pre className="text-xs font-mono text-slate-700 whitespace-pre-wrap leading-relaxed overflow-x-auto">
            {summaryText}
          </pre>
        </div>
      )}
    </section>
  );
}
