// Destinos de envío de la tienda: España peninsular, Baleares y Portugal continental.
// El backend (`/cart/quote` y `/orders/create`) es el que manda; esto sirve para avisar antes de tramitar.

export type PaisEnvio = 'ES' | 'PT';

export const MENSAJE_DESTINO = 'De momento solo enviamos a España peninsular, Baleares y Portugal continental.';

// Quita los espacios que el cliente pueda dejar alrededor o dentro del código postal.
const sinEspacios = (cp?: string) => (cp || '').replace(/\s/g, '');

// Las direcciones guardadas no llevan país: se deduce del código postal.
export function paisDeCp(cp?: string): PaisEnvio {
  return /^\d{4}-?\d{3}$/.test(sinEspacios(cp)) ? 'PT' : 'ES';
}

// ¿El código postal está completo para su país? (ES 5 cifras, PT 1000-001)
export function cpCompleto(pais: PaisEnvio, cp?: string): boolean {
  const limpio = sinEspacios(cp);
  return pais === 'PT' ? /^\d{4}-?\d{3}$/.test(limpio) : /^\d{5}$/.test(limpio);
}

// Mensaje de error del destino, o null si se admite o si el código postal aún está a medio escribir.
export function errorDestino(pais: PaisEnvio, cp?: string): string | null {
  if (!cpCompleto(pais, cp)) return null;
  const limpio = sinEspacios(cp);
  if (pais === 'PT') {
    // Los CP que empiezan por 9 son Madeira y Azores.
    if (limpio.startsWith('9')) return `${MENSAJE_DESTINO} No podemos enviar a Madeira ni a las Azores.`;
    return null;
  }
  const provincia = Number(limpio.slice(0, 2));
  if (provincia < 1 || provincia > 52) return 'Ese código postal no existe en España.';
  if (provincia === 35 || provincia === 38) return `${MENSAJE_DESTINO} No podemos enviar a Canarias.`;
  if (provincia === 51 || provincia === 52) return `${MENSAJE_DESTINO} No podemos enviar a Ceuta ni Melilla.`;
  return null;
}
