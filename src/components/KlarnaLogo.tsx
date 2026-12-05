/**
 * Logotipo de Klarna (wordmark negro, SVG oficial de Klarna AB).
 *
 * Klarna no permite modificar su logotipo (ni los colores, ni estirarlo, ni
 * añadirle efectos), así que aquí se usa el asset oficial tal cual. En fondo
 * oscuro se pone sobre una chapa blanca, como los iconos de pago.
 */

interface KlarnaLogoProps {
  /** Alto del logotipo en píxeles. El wordmark es 452,9 x 101,1 (ratio 4,48). */
  alto?: number;
  className?: string;
}

export default function KlarnaLogo({ alto = 16, className = '' }: KlarnaLogoProps) {
  return (
    <img
      src="/klarna-logo.svg"
      alt="Klarna"
      width={Math.round(alto * 4.48)}
      height={alto}
      loading="lazy"
      decoding="async"
      className={`inline-block align-middle ${className}`}
    />
  );
}
