'use client';

/**
 * Crear una contraseña nueva desde el enlace del correo (26/12/2026).
 *
 * El enlace llega como /restablecer-contrasena#<token>: el token va en el
 * fragmento, así que el navegador no se lo manda al servidor y no queda en el
 * registro de accesos. Aquí se lee del fragmento y se envía en el cuerpo.
 */
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { useT } from '../../lib/i18n';
import Header from '../../components/Header';
import BottomNav from '../../components/BottomNav';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react';

const PASSWORD_MIN = 8;

export default function RestablecerContrasenaPage() {
  const router = useRouter();
  const { resetPassword } = useAuth();
  const t = useT();

  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    const tok = (window.location.hash || '').replace(/^#/, '').trim();
    setToken(tok);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setError(t('Este enlace no es válido. Pide uno nuevo desde «¿Olvidaste tu contraseña?».'));
      return;
    }
    if (password.length < PASSWORD_MIN) {
      setError(t('La contraseña debe tener al menos {minimo} caracteres.', { minimo: PASSWORD_MIN }));
      return;
    }
    if (password !== confirm) {
      setError(t('Las contraseñas no coinciden.'));
      return;
    }
    setIsSubmitting(true);
    setError('');
    try {
      // El servidor cambia la contraseña y deja la sesión iniciada.
      await resetPassword(token, password);
      setDone(true);
      setTimeout(() => router.replace('/perfil'), 1500);
    } catch (err) {
      setError(err instanceof Error ? t(err.message) : t('Error de conexión. Inténtalo de nuevo.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-background text-foreground flex flex-col font-sans min-h-screen">
      <Header
        selectedBike=""
        onOpenBikeSelector={() => router.push('/?openSelector=true')}
        onCartClick={() => router.push('/?tab=cart')}
      />

      <main className="flex-1 flex flex-col items-center py-8 pb-28 md:pb-8">
        <div className="w-full max-w-sm px-4 my-auto">
          <div className="bg-card border border-card-border rounded-md p-6 shadow-sm">
            <h1 className="font-mono font-bold text-sm uppercase tracking-wider text-foreground mb-1">
              {t('Crear una contraseña nueva')}
            </h1>

            {done ? (
              <div className="space-y-3 mt-4">
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded text-xs text-emerald-600 dark:text-emerald-400 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{t('Contraseña cambiada. Ya has entrado en tu cuenta.')}</span>
                </div>
                <button
                  type="button"
                  onClick={() => router.replace('/perfil')}
                  className="w-full py-2.5 bg-accent text-slate-950 font-mono font-bold text-xs uppercase tracking-wider rounded hover:bg-accent-hover transition-all cursor-pointer"
                >
                  {t('Ir a mi cuenta')}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3 mt-4">
                {!token && (
                  <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded text-xs text-amber-600 dark:text-amber-400">
                    {t('Abre el enlace desde el correo que te hemos enviado. Si el enlace está incompleto, pide uno nuevo desde «¿Olvidaste tu contraseña?».')}
                  </div>
                )}

                {error && (
                  <div className="p-3 bg-red-500/10 border border-red-500/20 rounded text-red-500 text-xs font-mono flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{t(error)}</span>
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="new-password" className="text-[10px] font-mono font-bold uppercase tracking-wider text-text-muted">
                    {t('Contraseña nueva')}
                  </label>
                  <div className="relative">
                    <input
                      id="new-password"
                      type={show ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={t('Mínimo 8 caracteres')}
                      className="w-full bg-background border border-card-border rounded px-3 py-2.5 text-sm font-mono text-foreground placeholder:text-text-muted/50 focus:outline-none focus:border-accent transition-colors pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShow((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-foreground transition-colors cursor-pointer"
                      aria-label={show ? t('Ocultar contraseña') : t('Mostrar contraseña')}
                    >
                      {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="confirm-password" className="text-[10px] font-mono font-bold uppercase tracking-wider text-text-muted">
                    {t('Repite la contraseña')}
                  </label>
                  <input
                    id="confirm-password"
                    type={show ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    placeholder={t('Repite la contraseña')}
                    className="w-full bg-background border border-card-border rounded px-3 py-2.5 text-sm font-mono text-foreground placeholder:text-text-muted/50 focus:outline-none focus:border-accent transition-colors"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || !token}
                  className="w-full py-2.5 bg-accent text-slate-950 font-mono font-bold text-xs uppercase tracking-wider rounded hover:bg-accent-hover transition-all disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  {isSubmitting ? t('Guardando...') : t('Guardar contraseña')}
                </button>

                <button
                  type="button"
                  onClick={() => router.push('/login')}
                  className="w-full py-2 text-[10px] font-mono text-text-muted hover:text-foreground cursor-pointer"
                >
                  {t('Volver a acceder')}
                </button>
              </form>
            )}
          </div>
        </div>
      </main>

      <BottomNav activeTab="login" onTabChange={(tabId) => router.push(`/?tab=${tabId}`)} />
    </div>
  );
}
