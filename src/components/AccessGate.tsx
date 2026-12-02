import { FormEvent, useEffect, useState } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';

interface AccessGateProps {
  onAuthenticated: (token: string) => void;
}

type AuthStatusResponse = {
  configured: boolean;
  source: 'env' | 'claimed' | 'none';
};

export function AccessGate({ onAuthenticated }: AccessGateProps) {
  const [statusLoading, setStatusLoading] = useState(true);
  const [authSource, setAuthSource] = useState<'env' | 'claimed' | 'none'>(
    'none'
  );
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadStatus() {
      try {
        const res = await fetch('/api/auth/status', {
          cache: 'no-store',
        });
        if (!res.ok) throw new Error('status_error');
        const data = (await res.json()) as AuthStatusResponse;
        if (active) {
          setAuthSource(data.source);
          setStatusLoading(false);
        }
      } catch {
        if (active) {
          setErrorMessage(
            'No se pudo verificar el estado de acceso. Recarga la página e intenta de nuevo.'
          );
          setStatusLoading(false);
        }
      }
    }

    loadStatus();
    return () => {
      active = false;
    };
  }, []);

  const isSetupMode = authSource === 'none';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmed = passcode.trim();
    if (!trimmed) {
      setErrorMessage('Ingresa una clave de acceso.');
      return;
    }

    if (isSetupMode) {
      if (trimmed.length < 6) {
        setErrorMessage('La clave debe tener al menos 6 caracteres.');
        return;
      }
      if (trimmed !== confirmPasscode.trim()) {
        setErrorMessage('Las claves ingresadas no coinciden.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const endpoint = isSetupMode ? '/api/auth/setup' : '/api/auth/login';
      const body = isSetupMode
        ? { passcode: trimmed, confirmPasscode: confirmPasscode.trim() }
        : { passcode: trimmed };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const payload = (await res.json()) as { token?: string; error?: string };

      if (!res.ok || !payload.token) {
        if (res.status === 409 && isSetupMode) {
          setAuthSource('claimed');
        }
        setErrorMessage(
          payload.error || 'No fue posible validar la clave de acceso.'
        );
        setSubmitting(false);
        return;
      }

      setPasscode('');
      setConfirmPasscode('');
      onAuthenticated(payload.token);
    } catch {
      setErrorMessage(
        'Error de conexión al validar el acceso. Intenta nuevamente.'
      );
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col justify-between px-4 py-10">
      <div className="w-full max-w-md mx-auto my-auto">
        {/* Brand Wordmark */}
        <div className="mb-6 text-center">
          <p className="font-display text-lg font-bold tracking-tight text-[#0F172A]">
            Formación Empresarial
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Cotizador y Simulador de Tarifas · Acceso privado para equipo
          </p>
        </div>

        {/* Single-Elevation Access Card */}
        <section
          aria-label={
            isSetupMode ? 'Configurar clave de acceso' : 'Ingreso con clave'
          }
          className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden"
        >
          <div className="px-6 py-5 border-b border-[#E2E8F0] flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#FFF1F5] text-[#D90452] flex items-center justify-center shrink-0 mt-0.5">
              {isSetupMode ? (
                <ShieldCheck className="w-4.5 h-4.5" aria-hidden="true" />
              ) : (
                <Lock className="w-4.5 h-4.5" aria-hidden="true" />
              )}
            </div>
            <div>
              <h1 className="font-display text-base font-bold text-[#0F172A]">
                {statusLoading
                  ? 'Verificando acceso...'
                  : isSetupMode
                    ? 'Configura la clave del equipo'
                    : 'Acceso restringido'}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                {statusLoading
                  ? 'Preparando el entorno seguro del cotizador.'
                  : isSetupMode
                    ? 'Define la clave compartida que usará tu equipo comercial para abrir este enlace sin necesidad de cuenta de Google.'
                    : 'Ingresa la clave compartida del equipo comercial para abrir el cotizador.'}
              </p>
            </div>
          </div>

          {statusLoading ? (
            <div className="p-6 space-y-4">
              <div className="h-11 bg-slate-100 rounded-lg animate-pulse" />
              <div className="h-11 bg-slate-100 rounded-lg animate-pulse" />
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label
                  htmlFor="access-passcode"
                  className="block text-sm font-medium text-[#0F172A] mb-1.5"
                >
                  {isSetupMode ? 'Nueva clave de acceso' : 'Clave de acceso'}
                </label>
                <div className="relative">
                  <input
                    id="access-passcode"
                    type={showPasscode ? 'text' : 'password'}
                    autoComplete={
                      isSetupMode ? 'new-password' : 'current-password'
                    }
                    value={passcode}
                    onChange={(e) => {
                      setPasscode(e.target.value);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    placeholder={
                      isSetupMode
                        ? 'Mínimo 6 caracteres'
                        : 'Ingresa la clave compartida'
                    }
                    className="w-full h-11 pl-3.5 pr-10 text-sm text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg placeholder:text-slate-400 focus:outline-none focus:border-[#D90452] focus:ring-2 focus:ring-[#D90452]/15 transition-colors"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasscode((prev) => !prev)}
                    aria-label={
                      showPasscode ? 'Ocultar clave' : 'Mostrar clave'
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-500 hover:text-[#0F172A] transition-colors cursor-pointer"
                  >
                    {showPasscode ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {isSetupMode && (
                <div>
                  <label
                    htmlFor="confirm-passcode"
                    className="block text-sm font-medium text-[#0F172A] mb-1.5"
                  >
                    Confirmar clave de acceso
                  </label>
                  <input
                    id="confirm-passcode"
                    type={showPasscode ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPasscode}
                    onChange={(e) => {
                      setConfirmPasscode(e.target.value);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    placeholder="Repite la clave"
                    className="w-full h-11 px-3.5 text-sm text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg placeholder:text-slate-400 focus:outline-none focus:border-[#D90452] focus:ring-2 focus:ring-[#D90452]/15 transition-colors"
                  />
                </div>
              )}

              {errorMessage && (
                <p
                  role="alert"
                  className="text-xs font-medium text-[#B45309] bg-[#FFFBEB] border border-amber-200 rounded-lg px-3.5 py-2.5"
                >
                  {errorMessage}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 px-4 text-sm font-semibold text-white bg-[#D90452] hover:bg-[#BE0347] disabled:opacity-60 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D90452]"
              >
                {submitting
                  ? 'Validando...'
                  : isSetupMode
                    ? 'Guardar clave e ingresar'
                    : 'Ingresar al cotizador'}
              </button>

              {isSetupMode && (
                <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
                  Para mantener la misma clave fija tras reiniciar o publicar,
                  configura el secreto{' '}
                  <span className="font-mono text-slate-700">
                    ACCESS_PASSCODE
                  </span>{' '}
                  en la sección Secrets antes de desplegar.
                </p>
              )}
            </form>
          )}
        </section>
      </div>

      <p className="text-center text-xs text-slate-400 mt-8">
        Página protegida contra indexación en buscadores (noindex)
      </p>
    </div>
  );
}
