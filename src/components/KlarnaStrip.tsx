'use client';

import Link from '../lib/i18n/Link';
import { ChevronRight } from 'lucide-react';
import { trackEvent } from '../lib/umami';
import { KLARNA_BARRA, KLARNA_BARRA_MOVIL, KLARNA_INFO_URL, KLARNA_TAE_BARRA } from '../lib/klarna';
import KlarnaLogo from './KlarnaLogo';
import { useT } from '../lib/i18n';

/**
 * Barra superior con el pago a 3 plazos sin intereses de Klarna.
 *
 * Va dentro de la cabecera (que es «sticky»), así que se ve en todas las
 * páginas y al bajar. Se pinta en el servidor: no se cierra y no guarda nada
 * en el navegador, para que la página no dé ningún salto al cargar.
 */
export default function KlarnaStrip() {
  const t = useT();
  return (
    <div
      className="border-b border-accent-hover/50 relative z-50"
      style={{ background: 'var(--klarna-barra-fondo)', color: 'var(--klarna-barra-texto)' }}
    >
      <div className="container mx-auto max-w-6xl px-3 sm:px-4 py-1 flex items-center justify-center gap-1.5 sm:gap-2">
        <p className="min-w-0 truncate text-[12px] font-mono font-bold uppercase tracking-wide">
          <span className="hidden sm:inline text-[12px]">{t(KLARNA_BARRA)}</span>
          <span className="sm:hidden text-[12px]">{t(KLARNA_BARRA_MOVIL)}</span>{' '}
          <KlarnaLogo alto={14} chapa={false} className="align-[-2px] mx-0.5" />{' '}
          <span className="text-[9px] font-normal">{t(KLARNA_TAE_BARRA)}</span>
        </p>
        <Link
          href={KLARNA_INFO_URL}
          onClick={() => trackEvent('klarna_info_click', { placement: 'barra' })}
          className="shrink-0 inline-flex items-center gap-0.5 text-[10px] sm:text-[11px] font-mono font-bold uppercase underline underline-offset-2 hover:no-underline"
        >
          <span className="hidden sm:inline">{t('Cómo funciona')}</span>
          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="sr-only">{t('Cómo funciona el pago a plazos')}</span>
        </Link>
      </div>
    </div>
  );
}
