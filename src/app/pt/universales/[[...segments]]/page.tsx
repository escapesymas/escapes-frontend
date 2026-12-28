import type { Metadata } from 'next';
import { Category3 } from '../../../../types';
import { BASE_URL, idiomasAlternos } from '../../../../lib/i18n/hreflang';

// Misma configuración que la versión española (universales/[[...segments]]/page.tsx): sin caché.
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export { default } from '../../../universales/[[...segments]]/page';

const API_BASE = process.env.API_URL || 'https://api.escapesymas.com';

/** Categorías vigentes (sin el árbol antiguo old-*). Caché 10 min, como en la versión española. */
async function fetchCategories(): Promise<Category3[]> {
  try {
    const res = await fetch(`${API_BASE}/api/catalog/categories`, { next: { revalidate: 600 } });
    const all = res.ok ? ((await res.json()) as Category3[]) : [];
    return all.filter((c) => !c.slug.startsWith('old-'));
  } catch {
    return [];
  }
}

function parsePositivePage(raw: string | string[] | undefined): number {
  const val = Array.isArray(raw) ? raw[0] : raw;
  const n = parseInt(String(val || '1'), 10);
  return Number.isFinite(n) && n > 1 ? n : 1;
}

/** Textos propios de las dos categorías con copy (los mismos que en la versión española). */
const COPY_PT: Record<string, { title: string; description: string }> = {
  'equipamiento-piloto/guantes': {
    title: 'Luvas de mota: RST, Troy Lee Designs e Fly Racing',
    description:
      'Luvas de mota de estrada (sport, urbano, touring, adventure, vintage) e de motocross e enduro: RST, Troy Lee Designs e Fly Racing, também de mulher e infantis. Portes grátis a partir de 200 €.',
  },
  cascos: {
    title: 'Capacetes de mota: Arai, Bell, Troy Lee Designs e Fly Racing',
    description:
      'Capacetes de mota Arai, Bell, Troy Lee Designs e Fly Racing para estrada, motocross e enduro, com peças sobresselentes, viseiras Pinlock e intercomunicadores Sena. Portes grátis a partir de 200 €.',
  },
};

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ segments?: string[] }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}): Promise<Metadata> {
  const [{ segments = [] }, sp] = await Promise.all([params, searchParams]);
  if (segments[0] === 'buscar') {
    const q = decodeURIComponent(segments[1] || '');
    return { title: `${q ? `“${q}” · ` : ''}Pesquisar — Escapes e Mais`, robots: { index: false, follow: true } };
  }
  const cats = await fetchCategories();
  const parent = segments[0] ? cats.find((c) => c.slug === segments[0]) : undefined;
  const sub = parent && segments[1] ? cats.find((c) => c.slug === segments[1] && c.parentId === parent.id) : undefined;
  const rutaEs = `/universales${segments.length ? `/${segments.join('/')}` : ''}`;
  const rutaPt = `/pt${rutaEs}`;

  const page = parsePositivePage(sp.page);
  const filtered = Object.keys(sp).some((k) => k !== 'page');
  const canonical = !filtered && page > 1 ? `${rutaPt}?page=${page}` : rutaPt;
  const pageSuffix = !filtered && page > 1 ? ` · Página ${page}` : '';

  const copy = COPY_PT[segments.length ? segments.join('/') : ''];
  let title: string;
  let description: string;
  if (copy) {
    title = `${copy.title}${pageSuffix} | Escapes e Mais`;
    description = copy.description;
  } else if (sub && parent) {
    title = `${sub.name} · ${parent.name} para Mota${pageSuffix} — Escapes e Mais`;
    description = `${sub.name} (${parent.name}) para a sua mota: primeiras marcas, preços com IVA, stock em tempo real e portes grátis a partir de 200 € na Escapes e Mais.`;
  } else if (parent) {
    title = `${parent.name} para Mota${pageSuffix} — Catálogo e Promoções | Escapes e Mais`;
    description = `Compre ${parent.name.toLowerCase()} para mota na Escapes e Mais: preços com IVA incluído, stock em tempo real, garantia de 3 anos e portes grátis a partir de 200 €.`;
  } else {
    title = `Catálogo de Peças, Escapes, Capacetes e Acessórios de Mota${pageSuffix} — Escapes e Mais`;
    description = 'Explore o nosso catálogo completo de peças, escapes, capacetes, travões, pneus e equipamento para mota com portes grátis a partir de 200 €.';
  }

  return {
    title,
    description,
    alternates: { canonical: `${BASE_URL}${canonical}`, languages: idiomasAlternos(rutaEs, rutaPt) },
    openGraph: {
      type: 'website',
      title,
      description,
      url: `${BASE_URL}${canonical}`,
      siteName: 'Escapes e Mais',
      locale: 'pt_PT',
    },
    // Las combinaciones de filtros no se indexan (igual que en la versión española).
    ...(filtered ? { robots: { index: false, follow: true } } : {}),
  };
}
