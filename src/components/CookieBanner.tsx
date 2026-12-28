'use client';

import { useEffect, useState } from 'react';
import Link from '../lib/i18n/Link';
import { ChevronDown, ChevronUp, Shield } from 'lucide-react';
import { useT } from '../lib/i18n';

const STORAGE_KEY = 'cookie_consent';
type ConsentAction = 'accept_all' | 'reject_all' | 'custom';
type ConsentValue = 'accepted' | 'rejected' | string;

interface ConsentState {
  action: ConsentAction;
  preferences: Record<string, ConsentValue>;
  ts: string;
}

const CATEGORIES = [
  { id: 'necessary', label: 'Necesarias', desc: 'Carrito, sesión y seguridad. Siempre activas.', locked: true },
  { id: 'analytics', label: 'Analítica', desc: 'Mejoramos el sitio midiendo cómo se usa (páginas, tiempo y carrito) y avisamos a nuestro equipo de la actividad, sin identificarte.', locked: false },
  { id: 'marketing', label: 'Marketing', desc: 'Medir visitas y compras que llegan desde TikTok (píxel de TikTok).', locked: false },
];

export default function CookieBanner() {
  const t = useT();
  const [visible, setVisible] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [prefs, setPrefs] = useState<Record<string, ConsentValue>>({
    necessary: 'accepted',
    analytics: 'rejected',
    marketing: 'rejected',
  });

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) {
        setVisible(true);
      } else {
        const parsed = JSON.parse(stored);
        if (parsed?.preferences) setPrefs(parsed.preferences);
        else if (parsed && typeof parsed === 'object') {
          // Formato antiguo: { necessary: true, analytics: false, marketing: false }
          setPrefs({
            necessary: 'accepted',
            analytics: parsed.analytics === true ? 'accepted' : 'rejected',
            marketing: parsed.marketing === true ? 'accepted' : 'rejected',
          });
        }
      }
    } catch {
      setVisible(true);
    }
    // Botón «Gestionar cookies» del pie de página.
    const open = () => { setVisible(true); setExpanded(true); };
    window.addEventListener('open_cookie_settings', open);
    return () => window.removeEventListener('open_cookie_settings', open);
  }, []);

  const save = (action: ConsentAction, preferences = prefs) => {
    try {
      const state: ConsentState = { action, preferences, ts: new Date().toISOString() };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      try {
        const evt = new CustomEvent('cookie_consent_update', { detail: state });
        window.dispatchEvent(evt);
      } catch {}
    } catch {}
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label={t('Aviso de cookies')}
      className="fixed bottom-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-sm border-t border-card-border shadow-2xl p-3 md:p-5 widget-up"
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
    >
      <div className="max-w-[1400px] mx-auto flex flex-col gap-3">
        <div className="flex items-start gap-3">
          <Shield className="w-5 h-5 text-accent shrink-0 mt-0.5 hidden md:block" aria-hidden="true" />
          <div className="flex-1 text-xs font-sans text-foreground/85 leading-relaxed">
            <p className="font-bold text-foreground mb-1 text-sm">{t('Tu privacidad importa')}</p>
            <p>
              {t('Usamos cookies para que el sitio funcione y, si lo autorizas, para entender cómo lo usas y mejorar la experiencia. Lee nuestra')}{' '}
              <Link href="/politica-cookies" className="text-accent hover:underline font-bold">
                {t('política de cookies')}
              </Link>.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setExpanded(v => !v)}
            className="shrink-0 p-1.5 text-text-muted hover:text-foreground rounded-full hover:bg-icon-box transition-colors"
            aria-expanded={expanded}
            aria-label={expanded ? t('Ocultar opciones') : t('Configurar cookies')}
          >
            {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>
        </div>

        {expanded && (
          <div className="bg-card border border-card-border rounded p-3 space-y-2 animate-fade-in">
            {CATEGORIES.map(cat => (
              <label
                key={cat.id}
                className={`flex items-start gap-3 p-2 rounded ${cat.locked ? 'opacity-60' : 'cursor-pointer hover:bg-icon-box transition-colors'}`}
              >
                <input
                  type="checkbox"
                  checked={prefs[cat.id] === 'accepted'}
                  disabled={cat.locked}
                  onChange={(e) =>
                    setPrefs(p => ({ ...p, [cat.id]: e.target.checked ? 'accepted' : 'rejected' }))
                  }
                  className="mt-1 w-4 h-4 accent-accent"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-mono font-bold text-foreground">{t(cat.label)}{cat.locked ? ' · ' + t('siempre activas') : ''}</div>
                  <div className="text-[11px] text-text-muted leading-snug">{t(cat.desc)}</div>
                </div>
              </label>
            ))}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2">
          <button
            type="button"
            onClick={() => {
              const onlyNecessary = { necessary: 'accepted', analytics: 'rejected', marketing: 'rejected' };
              setPrefs(onlyNecessary);
              save('reject_all', onlyNecessary);
            }}
            className="flex-1 px-3 py-2 text-xs font-mono uppercase font-bold rounded border border-card-border text-foreground hover:bg-icon-box transition-colors min-h-[40px]"
          >
            {t('Solo necesarias')}
          </button>
          <button
            type="button"
            onClick={() => {
              const allAccepted = Object.fromEntries(
                Object.keys(prefs).map(k => [k, 'accepted' as ConsentValue])
              );
              allAccepted.necessary = 'accepted';
              save('accept_all', allAccepted);
            }}
            className="flex-1 px-3 py-2 text-xs font-mono uppercase font-bold rounded bg-accent text-slate-950 hover:opacity-90 transition-opacity min-h-[40px]"
          >
            {t('Aceptar todas')}
          </button>
          {expanded && (
            <button
              type="button"
              onClick={() => save('custom')}
              className="flex-1 px-3 py-2 text-xs font-mono uppercase font-bold rounded border border-accent text-accent hover:bg-accent/10 transition-colors min-h-[40px]"
            >
              {t('Guardar selección')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}