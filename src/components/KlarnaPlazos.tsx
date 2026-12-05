import Link from 'next/link';
import { formatEuro } from '../lib/pricing';
import { KLARNA_INFO_URL, KLARNA_LEGAL, KLARNA_NOTA, KLARNA_MIN_PEDIDO, datosPlazos, plazos3 } from '../lib/klarna';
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
  className?: string;
}

export default function KlarnaPlazos({ amount, pedido = false, variant = 'compacta', desde = false, className = '' }: KlarnaPlazosProps) {
  const plazos = plazos3(amount);
  if (!plazos) return null;

  const [primero, , tercero] = plazos;
  const { falta } = datosPlazos(amount, pedido);

  if (variant === 'detalle') {
    return (
      <div className={`bg-accent/10 border border-accent/30 rounded p-3 ${className}`}>
        <p className="text-xs font-mono font-bold uppercase tracking-wide text-foreground">
          Paga en 3 plazos sin intereses con <KlarnaLogo alto={13} className="ml-1 bg-white rounded px-1 py-px" />{' '}
          <span className="text-[9px] font-normal text-text-muted">TAE 0 %</span>
        </p>
        {falta > 0 ? (
          <p className="text-[11px] font-mono text-foreground mt-1.5">
            Añade {formatEuro(falta)} y paga en 3 plazos sin intereses.
          </p>
        ) : (
          <ul className="mt-2 grid grid-cols-3 gap-2 text-center">
            {[
              { label: '1.er plazo', when: 'Al confirmar el pedido', importe: primero },
              { label: '2.º plazo', when: '30 días después', importe: primero },
              { label: '3.er plazo', when: '60 días después', importe: tercero },
            ].map((p) => (
              <li key={p.label} className="bg-card border border-card-border rounded px-2 py-1.5">
                <p className="text-[9px] font-mono font-bold uppercase text-text-muted">{p.label}</p>
                <p className="text-sm font-mono font-bold text-foreground leading-tight mt-0.5">{formatEuro(p.importe)}</p>
                <p className="text-[9px] font-mono text-text-muted leading-tight mt-0.5">{p.when}</p>
              </li>
            ))}
          </ul>
        )}
        <p className="text-[10px] font-mono text-text-muted mt-2">
          Sin intereses ni comisiones ·{' '}
          <Link href={KLARNA_INFO_URL} className="font-bold uppercase text-accent-text hover:underline">
            Cómo funciona →
          </Link>
        </p>
        {/* Texto legal de Klarna: va en letra pequeña, al pie del bloque, para que no estorbe. */}
        <p className="text-[9px] leading-relaxed text-text-muted/80 mt-1.5">
          {KLARNA_LEGAL} {KLARNA_NOTA} El importe de cada plazo se calcula sobre el precio del producto; al pagar se suman
          el envío y los descuentos y Klarna reparte el total del pedido. El pago a plazos se anuncia a partir de{' '}
          {KLARNA_MIN_PEDIDO} € de pedido.
        </p>
      </div>
    );
  }

  if (variant === 'resumen') {
    return (
      <div className={className}>
        {falta > 0 ? (
          <p className="text-[11px] font-mono text-text-muted leading-snug">
            Añade <span className="font-bold text-foreground">{formatEuro(falta)}</span> y paga en 3 plazos sin intereses con{' '}
            <KlarnaLogo alto={11} className="mx-0.5 bg-white rounded px-1 py-px" /> <span className="text-[9px]">TAE 0 %</span>
          </p>
        ) : (
          <p className="text-[11px] font-mono text-text-muted leading-snug">
            o 3 plazos de <span className="font-bold text-foreground">{formatEuro(primero)}</span> sin intereses con{' '}
            <KlarnaLogo alto={11} className="mx-0.5 bg-white rounded px-1 py-px" /> <span className="text-[9px]">TAE 0 %</span>
          </p>
        )}
        <Link
          href={KLARNA_INFO_URL}
          className="inline-block mt-0.5 text-[10px] font-mono font-bold uppercase text-accent-text hover:underline"
        >
          Cómo funciona →
        </Link>
      </div>
    );
  }

  if (falta > 0) {
    return (
      <p className={`text-[10px] font-mono text-text-muted leading-tight ${className}`}>
        <span className="block">
          <span className="text-foreground font-bold">Añade {formatEuro(falta)}</span>{' '}
          <span className="text-[9px]">y paga a plazos</span>
        </span>
        <span className="block whitespace-nowrap mt-0.5 text-[8px]">
          TAE 0 %{' '}
          <KlarnaLogo alto={11} className="align-[-1px] ml-0.5 bg-white rounded px-1 py-px" />
        </span>
      </p>
    );
  }

  return (
    <p className={`text-[10px] font-mono text-text-muted leading-tight ${className}`}>
      <span className="block">
        <span className="text-foreground font-bold">{desde ? '3 × desde ' : '3 × '}{formatEuro(primero)}</span>{' '}
        <span className="text-[9px]">sin intereses</span>
      </span>
      <span className="block whitespace-nowrap mt-0.5 text-[8px]">
        TAE 0 %{' '}
        <KlarnaLogo alto={11} className="align-[-1px] ml-0.5 bg-white rounded px-1 py-px" />
      </span>
    </p>
  );
}
