/**
 * Logotipo de Klarna (wordmark negro, SVG oficial de Klarna AB).
 *
 * Klarna no permite modificar su logotipo (ni los colores, ni estirarlo, ni
 * añadirle efectos), así que aquí se usa el asset oficial tal cual. Como es
 * negro, sobre fondo oscuro va sobre una chapa blanca (salvo en la barra
 * superior, que es amarilla).
 */

interface KlarnaLogoProps {
  /** Alto del logotipo en píxeles. El wordmark es 452,9 x 101,1 (ratio 4,48). */
  alto?: number;
  /** Chapa blanca detrás (para que se vea sobre fondo oscuro). */
  chapa?: boolean;
  className?: string;
}

export default function KlarnaLogo({ alto = 16, chapa = true, className = '' }: KlarnaLogoProps) {
  return (
    <img
      src="/klarna-logo.svg"
      alt="Klarna"
      width={Math.round(alto * 4.48)}
      height={alto}
      loading="lazy"
      decoding="async"
      className={`inline-block align-middle ${chapa ? 'rounded px-1 py-px' : ''} ${className}`}
      style={chapa ? { background: 'var(--klarna-logo-fondo)' } : undefined}
    />
  );
}
