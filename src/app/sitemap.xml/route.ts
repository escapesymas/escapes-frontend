import { SITE_URL, PRODUCTS_PER_SITEMAP, productCounts, xmlResponse } from '../../lib/sitemap';

export const revalidate = 3600;

/**
 * Índice: páginas y categorías + directorio de motos + fabricantes + escapes (prioridad) + una parte por cada
 * 5.000 productos con stock. Los agotados no se piden a Google (siguen existiendo en la web).
 */
export async function GET() {
  const { escapes, resto } = await productCounts();
  const parts = Math.ceil(resto / PRODUCTS_PER_SITEMAP);
  const today = new Date().toISOString().slice(0, 10);
  // Versión portuguesa (/pt): no se generan sitemaps de producto vacíos.
  const pt = await productCounts('pt');
  const ptParts = Math.ceil(pt.resto / PRODUCTS_PER_SITEMAP);
  // Las páginas fijas, motos y marcas portuguesas siempre; los productos solo si hay traducidos.
  const ptUrls = ['pt-pages', 'pt-motos', 'pt-marcas', ...(pt.escapes > 0 ? ['pt-escapes'] : []), ...Array.from({ length: pt.resto > 0 ? ptParts : 0 }, (_, i) => `pt-${i}`)];
  const urls = ['pages', 'motos', 'marcas', ...(escapes > 0 ? ['escapes'] : []), ...Array.from({ length: parts }, (_, i) => String(i)), ...ptUrls]
    .map((p) => `  <sitemap><loc>${SITE_URL}/sitemaps/${p}.xml</loc><lastmod>${today}</lastmod></sitemap>`);
  return xmlResponse(`<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</sitemapindex>`);
}
