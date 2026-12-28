// Qué direcciones tienen versión portuguesa (`/pt/...`). Las demás (pago, cuenta…) solo existen sin prefijo.
const CON_PT = ['/universales', '/escapes', '/marcas', '/producto', '/pago-a-plazos', '/contacto', '/terminos',
  '/politica-privacidad', '/politica-cookies', '/devoluciones', '/aviso-legal'];

export const esRutaPt = (ruta: string): boolean => ruta === '/pt' || ruta.startsWith('/pt/');

/** «/pt/escapes/yamaha» → «/escapes/yamaha». */
export const sinPt = (ruta: string): string => (esRutaPt(ruta) ? ruta.slice(3) || '/' : ruta);

/** La versión portuguesa de un enlace interno, si la tiene; si no, el enlace tal cual. */
export function rutaPt(href: string): string {
  if (!href.startsWith('/') || href.startsWith('//') || esRutaPt(href)) return href;
  const ruta = href.split(/[?#]/)[0];
  if (ruta === '/') return `/pt${href.slice(1)}`;
  return CON_PT.some((p) => ruta === p || ruta.startsWith(`${p}/`)) ? `/pt${href}` : href;
}
