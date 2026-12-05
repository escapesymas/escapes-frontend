import Link from 'next/link';
import { formatEuro } from '../lib/pricing';
import { KLARNA_INFO_URL, KLARNA_LEGAL, KLARNA_NOTA, plazos3 } from '../lib/klarna';

/**
 * Mensaje del pago a 3 plazos con Klarna.
 *
 * Tres variantes: «compacta» para las tarjetas de producto, «resumen» para el
 * carrito y el checkout, y «detalle» para la ficha y la página de información
 * (donde cabe el texto legal que prescribe Klarna para España).
 *
 * No lleva eventos de analítica a propósito: el componente se usa también desde
 * páginas de servidor y así se puede reutilizar sin duplicar código.
 */

interface KlarnaPlazosProps {
  /** Importe del pedido o del producto, en euros. */
  amount: number;
  variant?: 'compacta' | 'resumen' | 'detalle';
  /** El importe es el mínimo de un producto con variantes de precio. */
  desde?: boolean;
  className?: string;
}

export default function KlarnaPlazos({ amount, variant = 'compacta', desde = false, className = '' }: KlarnaPlazosProps) {
  const plazos = plazos3(amount);
  if (!plazos) return null;

  const [primero, , tercero] = plazos;

  if (variant === 'detalle') {
    return (
      <div className={`bg-accent/10 border border-accent/30 rounded p-3 ${className}`}>
        <p className="text-xs font-mono font-bold uppercase tracking-wide text-foreground">
          Paga en 3 plazos sin intereses con Klarna
        </p>
        <ul className="mt-2 grid grid-cols-3 gap-2 text-center">
          {[
            { label: '1.er plazo', when: 'Al confirmar el pedido', importe: primero },
            { label: '2.º plazo', when: '30 días después', importe: primero },
            { label: '3.er plazo', when: '60 días después', importe: tercero },
          ].map((p) => (
            <li key={p.label} className="bg-card border border-card-border rounded px-2 py-2">
              <p className="text-[9px] font-mono font-bold uppercase text-text-muted">{p.label}</p>
              <p className="text-sm font-mono font-bold text-foreground leading-tight mt-0.5">{formatEuro(p.importe)}</p>
              <p className="text-[9px] font-mono text-text-muted leading-tight mt-0.5">{p.when}</p>
            </li>
          ))}
        </ul>
        <p className="text-[10px] font-mono text-text-muted mt-2">
          TAE 0 % · Sin intereses ni comisiones
        </p>
        <p className="text-[10px] text-text-muted leading-relaxed mt-2">
          {KLARNA_LEGAL} {KLARNA_NOTA}
        </p>
        <p className="text-[10px] text-text-muted leading-relaxed mt-1">
          El importe de cada plazo se calcula sobre el precio del producto; al pagar se suman el envío y los descuentos y
          Klarna reparte el total del pedido.
        </p>
        <Link
          href={KLARNA_INFO_URL}
          className="inline-block mt-2 text-[10px] font-mono font-bold uppercase text-accent-text hover:underline"
        >
          Cómo funciona →
        </Link>
      </div>
    );
  }

  if (variant === 'resumen') {
    return (
      <div className={className}>
        <p className="text-[11px] font-mono text-text-muted leading-snug">
          o 3 plazos de <span className="font-bold text-foreground">{formatEuro(primero)}</span> sin intereses con Klarna ·{' '}
          <span className="font-bold text-foreground">TAE 0 %</span>
        </p>
        <Link
          href={KLARNA_INFO_URL}
          className="inline-block mt-0.5 text-[10px] font-mono font-bold uppercase text-accent-text hover:underline"
        >
          Cómo funciona →
        </Link>
      </div>
    );
  }

  return (
    <p className={`block text-[9px] font-mono text-text-muted leading-tight ${className}`}>
      {desde ? '3 plazos desde ' : '3 plazos de '}
      <span className="text-foreground font-bold">{formatEuro(primero)}</span> sin intereses ·{' '}
      <span className="text-foreground font-bold">TAE 0 %</span>
    </p>
  );
}
