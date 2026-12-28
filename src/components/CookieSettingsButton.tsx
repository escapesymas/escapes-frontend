'use client';

import { useT } from '../lib/i18n';

/** Vuelve a abrir el aviso de cookies para cambiar o retirar el permiso. */
export default function CookieSettingsButton({ className }: { className?: string }) {
  const t = useT();
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event('open_cookie_settings'))}
      className={className}
    >
      {t('Gestionar cookies')}
    </button>
  );
}
