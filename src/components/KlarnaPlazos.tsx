'use client';

import { formatEuro } from '../lib/pricing';
import { useIdioma } from '../lib/i18n';
import KlarnaInfoLink from './KlarnaInfoLink';
import {
  KLARNA_CARRITO,
  KLARNA_CARRITO_EMPUJE,
  KLARNA_EMPUJE,
  KLARNA_FICHA_COMISIONES,
  KLARNA_LEGAL,
  KLARNA_MIN_PEDIDO,
  KLARNA_NOTA,
  KLARNA_SIN_INTERESES,
  KLARNA_TAE_CARRITO,
  KLARNA_TAE_FICHA,
  KLARNA_TAE_TARJETA,
  conImporte,
  datosPlazos,
  plazos3,
} from '../lib/klarna';
import type { PaisEnvio } from '../lib/envio';
import KlarnaLogo from './KlarnaLogo';

/**
 * Mensaje del pago a 3 plazos con Klarna.
 *
 * Tres variantes: «compacta» para las tarjetas de producto, «resumen» para el
 * carrito y el checkout, y «detalle» para la ficha y la página de información
 * (donde cabe el texto legal que prescribe Klarna para España).
 *
 * Si el pedido no llega al importe a partir del cual se anuncia el pago a
 * plazos, en vez de la cuota se dice cuánto falta por añadir.
 *
 * Si el importe pasa del máximo de Klarna en el país, no se pinta nada. El país
 * es el de envío cuando se conoce (carrito) y, si no, el del idioma.
 *
 * Los textos vienen de `lib/klarna.ts` y los colores de variables CSS
 * (`--klarna-*`), que es lo que ajusta el editor local.
 *
 * No lleva eventos de analítica a propósito: el componente se usa también desde
 * páginas de servidor y así se puede reutilizar sin duplicar código.
 */

interface KlarnaPlazosProps {
  /** Importe del producto o del pedido, en euros. */
  amount: number;
  /** El importe que se pasa ya es el total del pedido (con envío y descuentos). */
  pedido?: boolean;
  variant?: 'compacta' | 'resumen' | 'detalle';
  /** El importe es el mínimo de un producto con variantes de precio. */
  desde?: boolean;
  /** País de envío, si ya se sabe. */
  pais?: PaisEnvio;
  className?: string;
}

export default function KlarnaPlazos({ amount, pedido = false, variant = 'compacta', desde = false, pais, className = '' }: KlarnaPlazosProps) {
  // Idioma de la tienda: los textos de klarna.ts pasan por t(); en portugués el legal es el de Portugal.
  const { t, idioma } = useIdioma();
  const plazos = plazos3(amount, pais ?? (idioma === 'pt' ? 'PT' : 'ES'));
  if (!plazos) return null;

  const [primero, , tercero] = plazos;
  const { falta } = datosPlazos(amount, pedido);

  if (variant === 'detalle') {
    return (
      <div className={`bg-accent/10 border border-accent/30 rounded p-3 ${className}`}>
        <p
          className="text-xs font-mono font-bold uppercase tracking-wide"
          style={{ color: 'var(--klarna-ficha-titulo)' }}
        >
          {t('Paga en 3 plazos sin intereses con')} <KlarnaLogo alto={14} className="ml-1" />{' '}
          <span className="text-[7px] font-normal" style={{ color: 'var(--klarna-ficha-texto)' }}>
            {t(KLARNA_TAE_FICHA)}
          </span>
        </p>
        {falta > 0 ? (
          <p className="text-[11px] font-mono mt-1.5" style={{ color: 'var(--klarna-ficha-texto)' }}>
            {t('Añade {importe} y paga en 3 plazos sin intereses.', { importe: formatEuro(falta) })}
          </p>
        ) : (
          <ul className="mt-2 grid grid-cols-3 gap-2 text-center">
            {[
              { label: t('1.er plazo'), when: t('Al confirmar el pedido'), importe: primero },
              { label: t('2.º plazo'), when: t('30 días después'), importe: primero },
              { label: t('3.er plazo'), when: t('60 días después'), importe: tercero },
            ].map((p) => (
              <li key={p.label} className="bg-card border border-card-border rounded px-2 py-1.5">
                <p className="text-[9px] font-mono font-bold uppercase text-text-muted">{p.label}</p>
                <p className="text-sm font-mono font-bold text-foreground leading-tight mt-0.5">{formatEuro(p.importe)}</p>
                <p className="text-[9px] font-mono text-text-muted leading-tight mt-0.5">{p.when}</p>
              </li>
            ))}
          </ul>
        )}
        <p className="text-[11px] font-mono mt-2" style={{ color: 'var(--klarna-ficha-texto)' }}>
          {t(KLARNA_FICHA_COMISIONES)} ·{' '}
          <KlarnaInfoLink placement="ficha" className="font-bold uppercase text-accent-text hover:underline">
            {t('Cómo funciona →')}
          </KlarnaInfoLink>
        </p>
        {/* Texto legal de Klarna: va en letra pequeña, al pie del bloque, para que no estorbe. */}
        <p className="text-[10px] leading-relaxed text-text-muted/80 mt-1.5">
          {t(KLARNA_LEGAL)} {t(KLARNA_NOTA)} {t('El importe de cada plazo se calcula sobre el precio del producto; al pagar se suman el envío y los descuentos y Klarna reparte el total del pedido. El pago a plazos se anuncia a partir de {minimo} € de pedido.', { minimo: KLARNA_MIN_PEDIDO })}
        </p>
      </div>
    );
  }

  if (variant === 'resumen') {
    return (
      <div className={className}>
        {falta > 0 ? (
          <p className="text-[11px] font-mono leading-snug" style={{ color: 'var(--klarna-carrito-texto)' }}>
            {conImporte(t(KLARNA_CARRITO_EMPUJE), formatEuro(falta))}{' '}
            <KlarnaLogo alto={13} className="mx-0.5" /> <span className="text-[7px]">{t(KLARNA_TAE_CARRITO)}</span>
          </p>
        ) : (
          <p className="text-[11px] font-mono leading-snug" style={{ color: 'var(--klarna-carrito-texto)' }}>
            {conImporte(t(KLARNA_CARRITO), formatEuro(primero))} <KlarnaLogo alto={13} className="mx-0.5" />{' '}
            <span className="text-[7px]">{t(KLARNA_TAE_CARRITO)}</span>
          </p>
        )}
        <KlarnaInfoLink
          placement="carrito"
          className="inline-block mt-0.5 text-[10px] font-mono font-bold uppercase text-accent-text hover:underline"
        >
          {t('Cómo funciona →')}
        </KlarnaInfoLink>
      </div>
    );
  }

  if (falta > 0) {
    return (
      <p className={`text-[11px] font-mono leading-tight ${className}`} style={{ color: 'var(--klarna-tarjeta-mensaje)' }}>
        <span className="block">
          <span style={{ color: 'var(--klarna-tarjeta-importe)' }}>{t('Añade {importe}', { importe: formatEuro(falta) })}</span>{' '}
          <span className="text-[10px]">{t(KLARNA_EMPUJE)}</span>
        </span>
        <span className="block whitespace-nowrap mt-0.5 text-[7px]">
          {t(KLARNA_TAE_TARJETA)} <KlarnaLogo alto={13} className="align-[-1px] ml-0.5" />
        </span>
      </p>
    );
  }

  return (
    <p className={`text-[11px] font-mono leading-tight ${className}`} style={{ color: 'var(--klarna-tarjeta-mensaje)' }}>
      <span className="block">
        <span style={{ color: 'var(--klarna-tarjeta-importe)' }}>
          {desde ? `${t('3 × desde')} ` : '3 × '}
          {formatEuro(primero)}
        </span>{' '}
        <span className="text-[10px]">{t(KLARNA_SIN_INTERESES)}</span>
      </span>
      <span className="block whitespace-nowrap mt-0.5 text-[7px]">
        {t(KLARNA_TAE_TARJETA)} <KlarnaLogo alto={13} className="align-[-1px] ml-0.5" />
      </span>
    </p>
  );
}
