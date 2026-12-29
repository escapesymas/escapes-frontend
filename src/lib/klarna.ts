/**
 * Pago a 3 plazos sin intereses con Klarna.
 *
 * Klarna es un producto de crédito de Klarna Bank AB. En España, la normativa
 * de consumo obliga a que toda mención a «sin intereses» vaya acompañada de la
 * TAE y, cuando hay sitio, del ejemplo de pago: son los textos que prescribe
 * Klarna para los comercios que cobran a través de Stripe (docs de Klarna,
 * «BNPL promotion rules 101», mercado español).
 *
 * Portugal tiene sus propias condiciones (solo residentes en Portugal y tope de
 * 2100 €): el texto legal en portugués está en `lib/i18n/pt/cuenta.ts`.
 */

import { FREE_SHIPPING_MIN, SHIPPING_COST } from './constants';
import type { PaisEnvio } from './envio';

/** Importe mínimo y máximo que admite el «paga en 3» de Klarna en España. */
export const KLARNA_MIN = 1;
export const KLARNA_MAX = 4500;
/**
 * En Portugal el máximo es menor. Comprobado el 29/12/2026 con nuestra cuenta de
 * Stripe (a 2050 € ofrece los 3 plazos y a 2500 € no) y en la documentación de
 * Stripe («Klarna payments», país PT).
 */
export const KLARNA_MAX_PT = 2100;

/**
 * Importe del pedido a partir del cual se anuncia el pago a plazos.
 *
 * Klarna admite desde 1 €, pero por debajo de 60 € las cuotas son tan
 * pequeñas que no incentivan nada (y el envío, que son 19,99 €, ya se lleva
 * media factura). A partir de aquí, el mensaje anuncia el pago a plazos; por
 * debajo, se invita a añadir importe para llegar a él.
 */
export const KLARNA_MIN_PEDIDO = 60;

/** Texto de la barra superior (el logotipo va aparte). Es de temporada: se retira cuando pase la campaña. */
export const KLARNA_BARRA = 'Esta Navidad, paga en 3 plazos sin intereses';
/** Versión corta para móvil, donde no cabe la de arriba. */
export const KLARNA_BARRA_MOVIL = '3 plazos sin intereses';

/** Textos del mensaje por sitio (los ajusta el editor local de herramientas/editor-klarna). */
export const KLARNA_TAE_BARRA = 'TAE 0 %';
export const KLARNA_TAE_TARJETA = 'TAE 0 %';
export const KLARNA_TAE_FICHA = 'TAE 0 %';
export const KLARNA_TAE_CARRITO = 'TAE 0 %';
export const KLARNA_SIN_INTERESES = 'sin intereses';
export const KLARNA_EMPUJE = 'y paga a plazos';
export const KLARNA_CARRITO = 'o 3 plazos de {importe} sin intereses con';
export const KLARNA_CARRITO_EMPUJE = 'Añade {importe} y paga en 3 plazos sin intereses con';
export const KLARNA_FICHA_COMISIONES = 'Sin intereses ni comisiones si pagas a tiempo';
export const KLARNA_PIE = '3 plazos sin intereses';

/** Sustituye {importe} por la cifra en euros. */
export function conImporte(texto: string, importe: string): string {
  return texto.replaceAll('{importe}', importe);
}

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
 * Devuelve null si el importe está fuera del rango que admite Klarna en ese país.
 */
export function plazos3(importe: number, pais: PaisEnvio = 'ES'): [number, number, number] | null {
  const maximo = pais === 'PT' ? KLARNA_MAX_PT : KLARNA_MAX;
  if (!Number.isFinite(importe) || importe < KLARNA_MIN || importe > maximo) return null;
  const centimos = Math.round(importe * 100);
  const base = Math.floor(centimos / 3);
  const resto = centimos - base * 3;
  return [base / 100, base / 100, (base + resto) / 100];
}

/**
 * Lo que hay que sumar al producto para que el pedido llegue al importe a
 * partir del cual se anuncia el pago a plazos. El envío estándar va dentro:
 * un producto de 42 € con sus 19,99 € de envío ya llega a 60 €.
 * @param precio Precio del producto.
 * @param pedido true si el importe que se pasa ya es el total del pedido.
 */
export function datosPlazos(precio: number, pedido = false): { base: number; falta: number } {
  const base = pedido ? precio : precio + (precio >= FREE_SHIPPING_MIN ? 0 : SHIPPING_COST);
  return { base, falta: Math.max(0, Math.round((KLARNA_MIN_PEDIDO - base) * 100) / 100) };
}
