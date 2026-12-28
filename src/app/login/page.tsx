'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { isValidRedirect } from '../../lib/constants';
import { AuthError, apiResendVerification, apiForgotPassword } from '../../lib/api';
import { Bike, Eye, EyeOff, Loader2, AlertCircle, CheckCircle2, MailCheck, Gift, Sparkles } from 'lucide-react';
import Header from '../../components/Header';
import BottomNav from '../../components/BottomNav';
import { useT } from '../../lib/i18n';

type Tab = 'login' | 'register' | 'forgot';

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, register, isAuthenticated, isLoading: authLoading } = useAuth();
  const t = useT();

  const [tab, setTab] = useState<Tab>('login');

  // Login fields
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);

  // Register fields
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regFirstName, setRegFirstName] = useState('');
  const [regLastName, setRegLastName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPass, setShowRegPass] = useState(false);
  const [showRegConfirmPass, setShowRegConfirmPass] = useState(false);

  // Recuperar contraseña
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState('');

  // UI state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  // Email pendiente de confirmar (tras registrarse o al intentar entrar sin confirmar)
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [resendState, setResendState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [resendMsg, setResendMsg] = useState('');

  const handleResend = async () => {
    if (!pendingEmail) return;
    setResendState('sending');
    try {
      setResendMsg(await apiResendVerification(pendingEmail));
      setResendState('sent');
    } catch (err) {
      setResendMsg(err instanceof Error ? t(err.message) : t('No se pudo reenviar el correo.'));
      setResendState('idle');
    }
  };
  const [success, setSuccess] = useState('');

  // Si ya está autenticado, redirigir
  const fromParam = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('from') : null;
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      router.replace(isValidRedirect(fromParam));
    }
  }, [isAuthenticated, authLoading, router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginUsername.trim() || !loginPassword.trim()) {
      setError(t('Completa todos los campos.'));
      return;
    }
    setIsSubmitting(true);
    setError('');
    try {
      await login(loginUsername.trim(), loginPassword);
      setSuccess(t('¡Sesión iniciada!'));
      setTimeout(() => router.replace(isValidRedirect(searchParams.get('from'))), 600);
    } catch (err) {
      if (err instanceof AuthError && err.code === 'email_not_verified') {
        setPendingEmail(err.email || loginUsername.trim());
        setResendState('idle');
        setResendMsg('');
      }
      setError(err instanceof Error ? t(err.message) : t('Error al iniciar sesión.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !regUsername.trim() ||
      !regEmail.trim() ||
      !regFirstName.trim() ||
      !regLastName.trim() ||
      !regPhone.trim() ||
      !regPassword.trim() ||
      !regConfirmPassword.trim()
    ) {
      setError(t('Por favor, completa todos los campos.'));
      return;
    }
    if (regPassword.length < 8) {
      setError(t('La contraseña debe tener al menos 8 caracteres.'));
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setError(t('Las contraseñas no coinciden.'));
      return;
    }
    setIsSubmitting(true);
    setError('');
    try {
      const r = await register(
        regUsername.trim(),
        regEmail.trim(),
        regPassword,
        regFirstName.trim(),
        regLastName.trim(),
        regPhone.trim()
      );
      // La cuenta se activa al pulsar el enlace del correo (/verificar-email).
      setTab('login');
      setLoginUsername(r.email);
      setLoginPassword('');
      setPendingEmail(r.email);
      setResendState('idle');
      setResendMsg(r.emailSent ? '' : t('No hemos podido enviar el correo ahora mismo: pulsa «Reenviar correo» en unos minutos.'));
      setSuccess('');
    } catch (err) {
      setError(err instanceof Error ? t(err.message) : t('Error al crear la cuenta.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  /** Pide un enlace para crear una contraseña nueva. La respuesta es siempre la misma. */
  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim()) {
      setError(t('Escribe el correo de tu cuenta.'));
      return;
    }
    setIsSubmitting(true);
    setError('');
    try {
      setForgotSent(await apiForgotPassword(forgotEmail.trim()));
    } catch {
      setError(t('Error de conexión. Inténtalo de nuevo.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const switchTab = (tb: Tab) => {
    setForgotSent('');
    setTab(tb);
    setError('');
    setSuccess('');
    setPendingEmail(null);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-6 h-6 text-accent animate-spin" />
      </div>
    );
  }

  return (
    <div className="bg-background text-foreground flex flex-col font-sans min-h-screen">
      <Header
        selectedBike=""
        onOpenBikeSelector={() => router.push('/?openSelector=true')}
        onCartClick={() => router.push('/?tab=cart')}
      />

      <div className="bg-accent/10 border-b border-accent/30 px-4 py-2.5 flex items-center justify-center gap-2 text-xs text-center">
        <span className="font-mono uppercase tracking-wider text-accent font-bold">🤖</span>
        <span className="text-foreground/80">
          {t('Con tu cuenta accedes al')} <strong>{t('asistente IA 24/7')}</strong> {t('para preguntas sobre catálogo, pedidos y soporte.')}
        </span>
      </div>

      <main className="flex-1 flex flex-col items-center py-8 pb-28 md:pb-8">

        <div className="w-full max-w-sm px-4 my-auto">
          {/* Tabs */}
          <div className="flex border border-card-border rounded-md overflow-hidden mb-6">
            <button
              id="tab-login"
              onClick={() => switchTab('login')}
              className={`flex-1 py-2.5 text-xs font-mono font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                tab === 'login'
                  ? 'bg-accent text-slate-950'
                  : 'bg-card text-text-muted hover:text-foreground'
              }`}
            >
              {t('Acceder')}
            </button>
            <button
              id="tab-register"
              onClick={() => switchTab('register')}
              className={`flex-1 py-2.5 text-xs font-mono font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                tab === 'register'
                  ? 'bg-accent text-slate-950'
                  : 'bg-card text-text-muted hover:text-foreground'
              }`}
            >
              {t('Crear cuenta')}
            </button>
          </div>

          {/* Card */}
          <div className="bg-card border border-card-border rounded-md p-6 shadow-sm">
            {/* Feedback global */}
            {error && (
              <div className="mb-4 flex items-start gap-2 text-red-400 bg-red-950/30 border border-red-800/40 rounded px-3 py-2">
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <p className="text-xs font-mono">{t(error)}</p>
              </div>
            )}
            {pendingEmail && (
              <div className="mb-4 flex flex-col gap-2 text-foreground bg-accent/10 border border-accent/40 rounded px-3 py-3" role="status">
                <div className="flex items-start gap-2">
                  <MailCheck className="w-4 h-4 mt-0.5 flex-shrink-0 text-accent-text" />
                  <p className="text-xs">
                    {t('Te hemos enviado un correo a')} <strong>{pendingEmail}</strong>. {t('Pulsa el enlace para confirmar tu email y activar la cuenta (caduca en 24 h). Mira también en la carpeta de spam.')}
                  </p>
                </div>
                <div className="flex items-center gap-3 pl-6">
                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={resendState !== 'idle'}
                    className="text-xs font-semibold underline disabled:no-underline disabled:opacity-60 cursor-pointer"
                  >
                    {resendState === 'sending' ? t('Enviando…') : resendState === 'sent' ? t('Correo reenviado') : t('Reenviar correo')}
                  </button>
                  {resendMsg && <span className="text-[11px] text-text-muted">{t(resendMsg)}</span>}
                </div>
              </div>
            )}
            {success && (
              <div className="mb-4 flex items-start gap-2 text-emerald-400 bg-emerald-950/30 border border-emerald-800/40 rounded px-3 py-2">
                <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <p className="text-xs font-mono">{t(success)}</p>
              </div>
            )}

            {/* ── LOGIN ── */}
            {tab === 'login' && (
              <form onSubmit={handleLogin} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="login-username" className="text-[10px] font-mono font-bold uppercase tracking-wider text-text-muted">
                    {t('Email o usuario')}
                  </label>
                  <input
                    id="login-username"
                    type="text"
                    autoComplete="username"
                    value={loginUsername}
                    onChange={e => setLoginUsername(e.target.value)}
                    placeholder="piloto@ejemplo.com"
                    className="w-full bg-background border border-card-border rounded px-3 py-2.5 text-sm font-mono text-foreground placeholder:text-text-muted/50 focus:outline-none focus:border-accent transition-colors"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="login-password" className="text-[10px] font-mono font-bold uppercase tracking-wider text-text-muted">
                    {t('Contraseña')}
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showLoginPass ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={loginPassword}
                      onChange={e => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-background border border-card-border rounded px-3 py-2.5 text-sm font-mono text-foreground placeholder:text-text-muted/50 focus:outline-none focus:border-accent transition-colors pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPass(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-foreground transition-colors cursor-pointer"
                      aria-label={showLoginPass ? t('Ocultar contraseña') : t('Mostrar contraseña')}
                    >
                      {showLoginPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => { setForgotEmail(loginUsername.includes('@') ? loginUsername : ''); switchTab('forgot'); }}
                    className="text-[10px] font-mono text-text-muted hover:text-accent underline cursor-pointer"
                  >
                    {t('¿Olvidaste tu contraseña?')}
                  </button>
                </div>

                <button
                  id="btn-login-submit"
                  type="submit"
                  disabled={isSubmitting}
                  className="mt-2 w-full py-2.5 bg-accent text-slate-950 font-mono font-bold text-xs uppercase tracking-wider rounded hover:bg-accent-hover active:scale-[0.98] transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  {isSubmitting ? t('Entrando...') : t('Iniciar sesión')}
                </button>
              </form>
            )}

            {/* ── REGISTER ── */}
            {tab === 'register' && (
              <>
                <div className="mb-4 bg-gradient-to-br from-accent/15 via-accent/5 to-card border border-accent/40 rounded-lg p-3.5 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="p-1 rounded bg-accent text-slate-950">
                      <Gift className="w-3.5 h-3.5 stroke-[2.5]" />
                    </span>
                    <span className="font-mono font-bold text-xs uppercase tracking-wider text-foreground">
                      {t('5% DTO en tu primera compra')}
                    </span>
                  </div>
                  <p className="text-[11px] text-text-muted leading-relaxed">
                    {t('Crea tu cuenta gratis hoy y activa el cupón')} <strong className="text-foreground font-mono bg-background px-1.5 py-0.5 rounded border border-card-border">BIENVENIDA5</strong> {t('en tu primer pedido.')}
                  </p>
                  <div className="pt-1.5 border-t border-accent/20 flex flex-col gap-1 text-[10px] font-mono text-text-muted">
                    <span className="flex items-center gap-1.5 text-foreground">
                      ✓ {t('Guarda tu moto en Mi Garaje y filtra compatibilidad automática.')}
                    </span>
                    <span className="flex items-center gap-1.5 text-foreground">
                      ✓ {t('Historial de pedidos y seguimiento de envíos en tiempo real.')}
                    </span>
                  </div>
                </div>

                <form onSubmit={handleRegister} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="reg-username" className="text-[10px] font-mono font-bold uppercase tracking-wider text-text-muted">
                    {t('Nombre de usuario *')}
                  </label>
                  <input
                    id="reg-username"
                    type="text"
                    autoComplete="username"
                    required
                    value={regUsername}
                    onChange={e => setRegUsername(e.target.value)}
                    placeholder="piloto_rapido"
                    className="w-full bg-background border border-card-border rounded px-3 py-2.5 text-sm font-mono text-foreground placeholder:text-text-muted/50 focus:outline-none focus:border-accent transition-colors"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="reg-email" className="text-[10px] font-mono font-bold uppercase tracking-wider text-text-muted">
                    {t('Email *')}
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={regEmail}
                    onChange={e => setRegEmail(e.target.value)}
                    placeholder="piloto@ejemplo.com"
                    className="w-full bg-background border border-card-border rounded px-3 py-2.5 text-sm font-mono text-foreground placeholder:text-text-muted/50 focus:outline-none focus:border-accent transition-colors"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="reg-firstname" className="text-[10px] font-mono font-bold uppercase tracking-wider text-text-muted">
                      {t('Nombre *')}
                    </label>
                    <input
                      id="reg-firstname"
                      type="text"
                      required
                      value={regFirstName}
                      onChange={e => setRegFirstName(e.target.value)}
                      placeholder="Marc"
                      className="w-full bg-background border border-card-border rounded px-3 py-2.5 text-sm font-mono text-foreground placeholder:text-text-muted/50 focus:outline-none focus:border-accent transition-colors"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="reg-lastname" className="text-[10px] font-mono font-bold uppercase tracking-wider text-text-muted">
                      {t('Apellidos *')}
                    </label>
                    <input
                      id="reg-lastname"
                      type="text"
                      required
                      value={regLastName}
                      onChange={e => setRegLastName(e.target.value)}
                      placeholder="Márquez"
                      className="w-full bg-background border border-card-border rounded px-3 py-2.5 text-sm font-mono text-foreground placeholder:text-text-muted/50 focus:outline-none focus:border-accent transition-colors"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="reg-phone" className="text-[10px] font-mono font-bold uppercase tracking-wider text-text-muted">
                    {t('Teléfono *')}
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    required
                    value={regPhone}
                    onChange={e => setRegPhone(e.target.value)}
                    placeholder="600 000 000"
                    className="w-full bg-background border border-card-border rounded px-3 py-2.5 text-sm font-mono text-foreground placeholder:text-text-muted/50 focus:outline-none focus:border-accent transition-colors"
                  />
                </div>

                 <div className="flex flex-col gap-1.5">
                  <label htmlFor="reg-password" className="text-[10px] font-mono font-bold uppercase tracking-wider text-text-muted">
                    {t('Contraseña *')}
                  </label>
                  <div className="relative">
                    <input
                      id="reg-password"
                      type={showRegPass ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      value={regPassword}
                      onChange={e => setRegPassword(e.target.value)}
                      placeholder={t('Mínimo 8 caracteres')}
                      className="w-full bg-background border border-card-border rounded px-3 py-2.5 text-sm font-mono text-foreground placeholder:text-text-muted/50 focus:outline-none focus:border-accent transition-colors pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPass(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-foreground transition-colors cursor-pointer"
                      aria-label={showRegPass ? t('Ocultar contraseña') : t('Mostrar contraseña')}
                    >
                      {showRegPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="reg-confirm-password" className="text-[10px] font-mono font-bold uppercase tracking-wider text-text-muted">
                    {t('Confirmar Contraseña *')}
                  </label>
                  <div className="relative">
                    <input
                      id="reg-confirm-password"
                      type={showRegConfirmPass ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      value={regConfirmPassword}
                      onChange={e => setRegConfirmPassword(e.target.value)}
                      placeholder={t('Repite tu contraseña')}
                      className="w-full bg-background border border-card-border rounded px-3 py-2.5 text-sm font-mono text-foreground placeholder:text-text-muted/50 focus:outline-none focus:border-accent transition-colors pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegConfirmPass(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-foreground transition-colors cursor-pointer"
                      aria-label={showRegConfirmPass ? t('Ocultar contraseña') : t('Mostrar contraseña')}
                    >
                      {showRegConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <p className="text-[10px] text-text-muted font-mono leading-relaxed">
                  {t('Al registrarte aceptas nuestros')}{' '}
                  <a href="/terminos" className="text-accent hover:underline">{t('términos de uso')}</a>{' '}
                  {t('y')}{' '}
                  <a href="/privacidad" className="text-accent hover:underline">{t('política de privacidad')}</a>.
                </p>

                <button
                  id="btn-register-submit"
                  type="submit"
                  disabled={isSubmitting}
                  className="mt-1 w-full py-2.5 bg-accent text-slate-950 font-mono font-bold text-xs uppercase tracking-wider rounded hover:bg-accent-hover active:scale-[0.98] transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  {isSubmitting ? t('Creando cuenta...') : t('Crear cuenta gratis')}
                </button>
              </form>
            </>
          )}

          {/* ── FORGOT ── */}
          {tab === 'forgot' && (
            <div className="space-y-4">
              <div>
                <h2 className="font-mono font-bold text-sm uppercase tracking-wider text-foreground">{t('Recuperar contraseña')}</h2>
                <p className="text-xs text-text-muted mt-1">
                  {t('Escribe el correo de tu cuenta y te enviaremos un enlace para crear una contraseña nueva.')}
                </p>
              </div>

              {forgotSent ? (
                <div className="space-y-3">
                  <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded text-xs text-emerald-600 dark:text-emerald-400 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{t(forgotSent)}</span>
                  </div>
                  <p className="text-[11px] text-text-muted">
                    {t('Revisa la bandeja de entrada y la de spam. El enlace caduca en 1 hora y solo se puede usar una vez.')}
                  </p>
                  <button
                    type="button"
                    onClick={() => switchTab('login')}
                    className="w-full py-2.5 bg-accent text-slate-950 font-mono font-bold text-xs uppercase tracking-wider rounded hover:bg-accent-hover transition-all cursor-pointer"
                  >
                    {t('Volver a acceder')}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleForgot} className="space-y-3">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="forgot-email" className="text-[10px] font-mono font-bold uppercase tracking-wider text-text-muted">
                      {t('Correo de tu cuenta')}
                    </label>
                    <input
                      id="forgot-email"
                      type="email"
                      autoComplete="email"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="piloto@ejemplo.com"
                      className="w-full bg-background border border-card-border rounded px-3 py-2.5 text-sm font-mono text-foreground placeholder:text-text-muted/50 focus:outline-none focus:border-accent transition-colors"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-2.5 bg-accent text-slate-950 font-mono font-bold text-xs uppercase tracking-wider rounded hover:bg-accent-hover transition-all disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                    {isSubmitting ? t('Enviando...') : t('Enviar enlace')}
                  </button>
                  <button
                    type="button"
                    onClick={() => switchTab('login')}
                    className="w-full py-2 text-[10px] font-mono text-text-muted hover:text-foreground cursor-pointer"
                  >
                    {t('Volver a acceder')}
                  </button>
                </form>
              )}
            </div>
          )}

        </div>

        {/* Footer */}
        <p className="text-center text-[10px] text-text-muted font-mono mt-4">
          {tab === 'login' ? (
            <>{t('¿Aún no tienes cuenta?')}{' '}
              <button onClick={() => switchTab('register')} className="text-accent hover:underline cursor-pointer font-bold">
                {t('Regístrate y llévate un 5% de descuento →')}
              </button>
            </>
          ) : (
            <>{t('¿Ya tienes cuenta?')}{' '}
              <button onClick={() => switchTab('login')} className="text-accent hover:underline cursor-pointer font-bold">{t('Inicia sesión')}</button>
            </>
          )}
        </p>
        </div>
      </main>

      <BottomNav
        activeTab="login"
        onTabChange={(tabId) => {
          router.push(`/?tab=${tabId}`);
        }}
      />
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-6 h-6 text-accent animate-spin" />
      </div>
    }>
      <LoginPageContent />
    </Suspense>
  );
}
