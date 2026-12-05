/**
 * Pago a 3 plazos sin intereses con Klarna.
 *
 * Klarna es un producto de crédito de Klarna Bank AB. En España, la normativa
 * de consumo obliga a que toda mención a «sin intereses» vaya acompañada de la
 * TAE y, cuando hay sitio, del ejemplo de pago: son los textos que prescribe
 * Klarna para los comercios que cobran a través de Stripe (docs de Klarna,
 * «BNPL promotion rules 101», mercado español).
 */

/** Importe mínimo y máximo que admite el «paga en 3» de Klarna en España. */
export const KLARNA_MIN = 1;
export const KLARNA_MAX = 4500;

/** En las tarjetas de producto la cuota solo se enseña a partir de este importe. */
export const KLARNA_MIN_TARJETA = 60;

/** Texto de la barra superior. Es de temporada: se retira cuando pase la campaña. */
export const KLARNA_BARRA = 'Esta Navidad, paga en 3 plazos sin intereses con Klarna · TAE 0 %';
/** Versión corta para móvil, donde no cabe la de arriba. */
export const KLARNA_BARRA_MOVIL = '3 plazos sin intereses con Klarna · TAE 0 %';

/** Texto largo para la ficha, el carrito, el checkout y la página de información. */
export const KLARNA_LEGAL =
  'Paga en 3 plazos sin intereses con Klarna. Ejemplo de pago para una compra de 120 €: 3 pagos de 40 €, TIN 0 % TAE 0 %. ' +
  'Plazo: 2 meses. Importe total adeudado 120 €. Solo es válido para residentes en España y mayores de 18 años. ' +
  'Sujeto a la aprobación de Klarna. Importe mínimo y máximo varía por tienda. ' +
  'Consulta los términos y resto de condiciones en https://www.klarna.com/es/legal/';

/** Klarna avisa de que en algunos casos el primer pago puede ser mayor. */
export const KLARNA_NOTA =
  'Para algunas compras Klarna puede pedir un pago inicial más alto. El importe de cada plazo se confirma al pagar.';

/** Página con la explicación completa. */
export const KLARNA_INFO_URL = '/pago-a-plazos';

/**
 * Reparto del importe en 3 plazos: los dos primeros iguales y el tercero recoge
 * el céntimo sobrante, para que la suma cuadre siempre con el total.
 * Devuelve null si el importe está fuera del rango que admite Klarna.
 */
export function plazos3(importe: number): [number, number, number] | null {
  if (!Number.isFinite(importe) || importe < KLARNA_MIN || importe > KLARNA_MAX) return null;
  const centimos = Math.round(importe * 100);
  const base = Math.floor(centimos / 3);
  const resto = centimos - base * 3;
  return [base / 100, base / 100, (base + resto) / 100];
}

/** ¿Tiene sentido enseñar la cuota con este importe? */
export function muestraPlazos(importe: number, minimo = KLARNA_MIN): boolean {
  return importe >= minimo && importe <= KLARNA_MAX;
}
