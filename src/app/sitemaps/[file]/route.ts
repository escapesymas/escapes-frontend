import { SITE_URL, API_BASE, PRODUCTS_PER_SITEMAP, ESCAPES_SITEMAP_LIMIT, xmlEscape, xmlResponse, prefijoIdioma } from '../../../lib/sitemap';
import type { Category3 } from '../../../types';
import { isExcludedSupplierBrand } from '../../../lib/brandSeo';

export const revalidate = 3600;

const STATIC_PAGES = ['', '/universales', '/escapes', '/marcas', '/aviso-legal', '/politica-privacidad', '/politica-cookies', '/terminos', '/devoluciones', '/contacto', '/pago-a-plazos'];
/** Páginas fijas de la versión portuguesa (las demás van con el prefijo /pt en el mismo listado). */
const STATIC_PAGES_PT = ['/pt', '/pt/escapes', '/pt/marcas', '/pt/universales'];

type Entry = { loc: string; lastmod?: string; priority: number };

function urlset(entries: Entry[]): Response {
  const body = entries.map((e) =>
    `  <url><loc>${xmlEscape(e.loc)}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ''}<priority>${e.priority.toFixed(1)}</priority></url>`);
  return xmlResponse(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body.join('\n')}\n</urlset>`);
}

// Sin <lastmod> en páginas, motos y marcas: no hay fecha real de cambio y poner «hoy» en todas hace que Google
// deje de fiarse del campo. Los productos sí llevan la fecha de su última actualización.
async function pages(lang: 'es' | 'pt' = 'es'): Promise<Response> {
  const pre = prefijoIdioma(lang);
  const entries: Entry[] = (lang === 'pt' ? STATIC_PAGES_PT : STATIC_PAGES).map((p) => ({
    loc: `${SITE_URL}${p}`,
    priority: p === '' || p === '/pt' ? 1 : (p === '/universales' || p === '/escapes' || p === '/marcas' || p === '/pt/universales' || p === '/pt/escapes' || p === '/pt/marcas') ? 0.9 : 0.3,
  }));
  try {
    const res = await fetch(`${API_BASE}/api/catalog/categories`, { next: { revalidate: 3600 } });
    const cats = (res.ok ? await res.json() : []) as Category3[];
    const live = cats.filter((c) => !c.slug.startsWith('old-') && !/promocional/i.test(c.slug));
    const byId = new Map(live.map((c) => [c.id, c]));
    for (const c of live) {
      if (!c.parentId) entries.push({ loc: `${SITE_URL}${pre}/universales/${c.slug}`, priority: 0.8 });
      else if (byId.get(c.parentId) && !byId.get(c.parentId)!.parentId) {
        entries.push({ loc: `${SITE_URL}${pre}/universales/${byId.get(c.parentId)!.slug}/${c.slug}`, priority: 0.7 });
      }
    }
  } catch { /* solo estáticas */ }
  return urlset(entries);
}

/** Productos con stock y foto propia. segment «escapes» = todos los escapes (un solo sitemap); «resto» = el resto, por partes. */
async function products(part: number, segment: 'escapes' | 'resto', lang: 'es' | 'pt' = 'es'): Promise<Response> {
  const limit = segment === 'escapes' ? ESCAPES_SITEMAP_LIMIT : PRODUCTS_PER_SITEMAP;
  // Con lang=pt el backend solo devuelve productos con traducción en caché.
  const langQ = lang === 'pt' ? '&lang=pt' : '';
  const res = await fetch(`${API_BASE}/api/catalog/sitemap-skus?segment=${segment}&page=${part + 1}&limit=${limit}${langQ}`, { next: { revalidate: 3600 } });
  if (!res.ok) return new Response('Sitemap no disponible', { status: 503 });
  const rows = (await res.json()) as { sku?: string; updated_at?: string }[];
  if (!rows.length) return new Response('No encontrado', { status: 404 });
  return urlset(rows.filter((r) => r.sku).map((r) => {
    const d = r.updated_at ? new Date(r.updated_at.replace(' ', 'T')) : null;
    return {
      loc: `${SITE_URL}${prefijoIdioma(lang)}/producto/${encodeURIComponent(r.sku!)}`,
      lastmod: d && !Number.isNaN(d.getTime()) ? d.toISOString().slice(0, 10) : undefined,
      priority: segment === 'escapes' ? 0.8 : 0.6,
    };
  }));
}

async function motos(lang: 'es' | 'pt' = 'es'): Promise<Response> {
  const pre = prefijoIdioma(lang);
  const res = await fetch(`${API_BASE}/api/catalog/sitemap-motos`, { next: { revalidate: 3600 } });
  if (!res.ok) return new Response('Sitemap no disponible', { status: 503 });
  const data = (await res.json()) as {
    brands?: { slug: string; escapeModelCount: number }[];
    models?: { brandSlug: string; modelSlug: string; escapeCount: number }[];
  };
  const entries: Entry[] = [{ loc: `${SITE_URL}${pre}/escapes`, priority: 0.9 }];
  for (const b of data.brands || []) {
    if (!b.slug) continue;
    entries.push({
      loc: `${SITE_URL}${pre}/escapes/${encodeURIComponent(b.slug)}`,
      priority: b.escapeModelCount > 0 ? 0.8 : 0.7,
    });
  }
  for (const m of data.models || []) {
    if (!m.brandSlug || !m.modelSlug) continue;
    entries.push({
      loc: `${SITE_URL}${pre}/escapes/${encodeURIComponent(m.brandSlug)}/${encodeURIComponent(m.modelSlug)}`,
      priority: m.escapeCount > 0 ? 0.8 : 0.7,
    });
  }
  return urlset(entries);
}

async function marcas(lang: 'es' | 'pt' = 'es'): Promise<Response> {
  const pre = prefijoIdioma(lang);
  const res = await fetch(`${API_BASE}/api/catalog/sitemap-marcas`, { next: { revalidate: 3600 } });
  if (!res.ok) return new Response('Sitemap no disponible', { status: 503 });
  const data = (await res.json()) as {
    brands?: { slug: string; productCount: number; inStockCount: number; isEscapeSpecialist?: boolean }[];
  };
  const entries: Entry[] = [{ loc: `${SITE_URL}${pre}/marcas`, priority: 0.9 }];
  for (const b of data.brands || []) {
    if (!b.slug || isExcludedSupplierBrand(b.slug)) continue;
    entries.push({
      loc: `${SITE_URL}${pre}/marcas/${encodeURIComponent(b.slug)}`,
      priority: b.isEscapeSpecialist || b.inStockCount >= 50 ? 0.8 : 0.7,
    });
  }
  return urlset(entries);
}

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (file === 'pages.xml') return pages();
  if (file === 'motos.xml') return motos();
  if (file === 'marcas.xml') return marcas();
  if (file === 'escapes.xml') return products(0, 'escapes');
  // Versión portuguesa: solo productos traducidos (el índice no la incluye si no hay ninguno).
  if (file === 'pt-pages.xml') return pages('pt');
  if (file === 'pt-motos.xml') return motos('pt');
  if (file === 'pt-marcas.xml') return marcas('pt');
  if (file === 'pt-escapes.xml') return products(0, 'escapes', 'pt');
  const ptm = file.match(/^pt-(\d{1,3})\.xml$/);
  if (ptm) return products(Number(ptm[1]), 'resto', 'pt');
  const m = file.match(/^(\d{1,3})\.xml$/);
  if (!m) return new Response('No encontrado', { status: 404 });
  return products(Number(m[1]), 'resto');
}
