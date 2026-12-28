'use client';

import Link from '../lib/i18n/Link';
import { trackEvent } from '../lib/umami';
import { KLARNA_INFO_URL } from '../lib/klarna';

interface KlarnaInfoLinkProps {
  /** Dónde se ha pulsado: barra, ficha, carrito, pie… */
  placement: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * Enlace a la página que explica el pago a plazos.
 *
 * Cada clic se mide en el panel de Estadísticas web con el evento
 * «klarna_info_click» y el sitio desde el que se pulsó, para saber qué
 * mensaje está trayendo visitas.
 */
export default function KlarnaInfoLink({ placement, className, children }: KlarnaInfoLinkProps) {
  return (
    <Link
      href={KLARNA_INFO_URL}
      onClick={() => trackEvent('klarna_info_click', { placement })}
      className={className}
    >
      {children}
    </Link>
  );
}
