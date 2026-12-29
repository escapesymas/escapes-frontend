import type { Product } from '../types';
import { effectivePrice } from './pricing';
import { fetchSitemapMotos, resolveKnownBrandSlug, slugifyMoto } from './motoSeo';
import { normalizeCompat } from '../components/product/compat';

/**
 * Páginas de modelo que existen de verdad (`/escapes/<marca>/<modelo>`).
 * Sale de la misma fuente que el sitemap de motos (una sola petición, cacheada 1 h),
 * así la ficha solo enlaza modelos que dan 200. Devuelve claves «marca/modelo».
 */
export async function fetchMotoPageKeys(): Promise<string[]> {
  const data = await fetchSitemapMotos();
  if (!data?.models) return [];
  return data.models
    .filter((m) => m.brandSlug && m.modelSlug)
    .map((m) => `${m.brandSlug}/${m.modelSlug}`);
}

/**
 * Precio mínimo fiable de una lista de productos (con variantes, el «desde» de la familia).
 * Devuelve null si no hay ninguno con precio positivo.
 */
export function precioDesde(productos: Product[]): number | null {
  let minimo: number | null = null;
  for (const p of productos) {
    const hasVariants = !!p.family && (p.family.variantCount || 0) > 1;
    const precio = hasVariants && p.family?.priceMin != null ? p.family.priceMin : effectivePrice(p);
    if (!Number.isFinite(precio) || precio <= 0) continue;
    if (minimo === null || precio < minimo) minimo = precio;
  }
  return minimo;
}

/**
 * Datos para la `description` de una página de modelo: precio «desde» (escapes si los hay, si no
 * recambios; null si no hay precio fiable) y hasta 3 categorías de piezas en minúsculas.
 */
export function resumenModelo(data: {
  primaryEscapes: Product[];
  products: Product[];
  categories: { name: string }[];
}): { desde: number | null; cats: string[] } {
  const desde = precioDesde(data.primaryEscapes) ?? precioDesde(data.products);
  const cats = data.categories
    .map((c) => c.name.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 3);
  return { desde, cats };
}

/** Compone una description de hasta `max` letras: quita primero la cola y luego las categorías si no caben. */
export function componerDescripcion(inicio: string, cats: string[], cola: string, max = 155): string {
  const conCats = cats.length ? `: ${cats.join(', ')}` : '';
  const completa = `${inicio}${conCats}. ${cola}`;
  if (completa.length <= max) return completa;
  const sinCola = `${inicio}${conCats}.`;
  if (sinCola.length <= max) return sinCola;
  return `${inicio}.`;
}

/**
 * Solo las claves «marca/modelo» que aparecen en la compatibilidad de ESTE producto: la lista completa
 * (miles de motos) engordaba cada ficha en más de 100 KB.
 */
export async function motoPaginasDe(compatibilidad: unknown): Promise<string[]> {
  if (!Array.isArray(compatibilidad) || !compatibilidad.length) return [];
  const existentes = new Set(await fetchMotoPageKeys());
  const propias = new Set<string>();
  for (const c of compatibilidad) {
    const fila = normalizeCompat(c);
    const marca = resolveKnownBrandSlug(fila.brand);
    const clave = marca && fila.model ? `${marca}/${slugifyMoto(fila.model)}` : '';
    if (clave && existentes.has(clave)) propias.add(clave);
  }
  return [...propias];
}
