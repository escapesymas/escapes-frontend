// Datos de la ficha de producto compartidos por la versión española (/producto) y la portuguesa (/pt/producto).
import type { RelatedLink } from '../../../components/product/RelatedProductLinks';

export const API_BASE = process.env.API_URL || 'https://api.escapesymas.com';
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://escapesymas.com';

/** Traducción portuguesa de un producto (solo lo ya traducido; null si no hay nada). */
export interface TraduccionProducto {
  name: string | null;
  description: string | null;
}

/** Next entrega el segmento sin decodificar (AND-ALMG%20608Y): sin esto el SKU con espacio o «+» se codifica dos veces y la ficha da 404. */
export function decodeSlug(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

/** null = no se pudo consultar (se intenta en el cliente); { missing } = no existe (404). */
export async function fetchProductBySlug(slug: string) {
  try {
    const res = await fetch(`${API_BASE}/api/catalog/product-by-slug/${encodeURIComponent(slug)}`, {
      next: { revalidate: 60 },
    });
    if (res.ok) {
      const data = await res.json();
      // Ficha duplicada archivada o slug descriptivo (/producto/SKU-texto): el backend indica la canónica.
      if (data && data.redirectTo) return { redirectTo: String(data.redirectTo) };
      // URL antigua de WooCommerce (/producto/mivv-...): redirigir a la página de la moto o de escapes.
      if (data && data.redirectToPath) return { redirectToPath: String(data.redirectToPath) };
      if (data && data.id) return data;
    }

    // Fallback: consultar por SKU directamente si la búsqueda por slug falla
    const resSkus = await fetch(`${API_BASE}/api/catalog/products-by-skus?skus=${encodeURIComponent(slug)}`, {
      next: { revalidate: 60 },
    });
    if (resSkus.ok) {
      const items = await resSkus.json();
      if (Array.isArray(items) && items.length > 0) return items[0];
      if (res.status === 404) return { missing: true };
    }
    return null;
  } catch {
    return null;
  }
}

/** Traducción en caché del backend (`solo=cache`: no traduce en la petición). null si no hay nombre ni descripción. */
export async function fetchTraduccionProducto(sku: string): Promise<TraduccionProducto | null> {
  try {
    const res = await fetch(`${API_BASE}/api/i18n/producto/${encodeURIComponent(sku)}?solo=cache`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as TraduccionProducto;
    if (!data || (!data.name && !data.description)) return null;
    return { name: data.name ?? null, description: data.description ?? null };
  } catch {
    return null;
  }
}

export function cleanProductTitle(name: string): string {
  const trimmed = String(name || '').trim();
  if (!trimmed) return '';
  if (trimmed !== trimmed.toUpperCase()) return trimmed;
  const acronyms = new Set([
    'IXIL', 'KTM', 'BMW', 'ABS', 'ITV', 'LED', 'CNC', 'EAN', 'DB-KILLER',
    'NGK', 'AFAM', 'R&G', 'SHAD', 'ARAI', 'HMF', 'BMC', 'MRA', 'YSS', 'PBR', 'UFO',
    'RST', 'RFX', 'SKF', 'NTN', 'RK', 'ITP', 'IRC', 'KMC', 'JMP', 'JBM', 'MFW',
    'NOCO', 'ODI', 'EPI', 'AXP', 'ART', 'RAM', 'STM', 'TNK', 'HPX', 'TEXA', 'SIEM',
    'ZECA', 'KOSO', 'SENA', 'BELL', 'BETA', 'SCAR', '2T', '4T', 'CC', 'GT', 'RR',
    'SX', 'EXC', 'CBR', 'YZF', 'GSX', 'MT', 'Z', 'CB', 'ADV', 'GS', 'TMAX',
    'XMAX', 'PCX', 'SH', 'FORZA', 'X-CAPE', 'TRK',
  ]);
  return trimmed
    .toLowerCase()
    .split(/\s+/)
    .map((word) => {
      const upper = word.toUpperCase();
      if (acronyms.has(upper)) return upper;
      if (/^\d+[a-z]?$/i.test(word)) return upper;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

/** Enlaces a otras fichas (siguientes de su categoría y de su marca) para el HTML del servidor. Si falla, la ficha sale sin ellos. */
export async function fetchRelatedLinks(sku: string): Promise<RelatedLink[]> {
  try {
    const res = await fetch(`${API_BASE}/api/catalog/related-links/${encodeURIComponent(sku)}`, { next: { revalidate: 3600 } });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}
