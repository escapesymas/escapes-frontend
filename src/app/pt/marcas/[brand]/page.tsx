import type { Metadata } from 'next';
import { fetchBrandLanding } from '../../../../lib/brandSeo';
import { FREE_SHIPPING_MIN } from '../../../../lib/constants';
import { BASE_URL, idiomasAlternos } from '../../../../lib/i18n/hreflang';

// Misma configuración que la versión española (marcas/[brand]/page.tsx): sin caché.
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export { default } from '../../../marcas/[brand]/page';

function parsePage(raw: string | string[] | undefined): number {
  const v = Array.isArray(raw) ? raw[0] : raw;
  const n = parseInt(String(v || '1'), 10);
  return Number.isFinite(n) && n > 1 ? n : 1;
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ brand: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}): Promise<Metadata> {
  const [{ brand: brandSlug }, sp] = await Promise.all([params, searchParams]);
  const page = parsePage(sp.page);
  const data = await fetchBrandLanding(brandSlug, { page, perPage: 24 });

  if ('missing' in data || 'redirectTo' in data) {
    return {
      title: 'Marca não encontrada · Escapes e Mais',
      robots: { index: false, follow: true },
    };
  }

  const { brand, totalPages } = data;
  const filtered = Object.keys(sp).some((k) => k !== 'page');
  const outOfRange = page > 1 && page > Math.max(1, totalPages);
  const rutaEs = `/marcas/${brand.slug}`;
  const rutaPt = `/pt${rutaEs}`;
  const canonical = !filtered && !outOfRange && page > 1 ? `${rutaPt}?page=${page}` : rutaPt;
  const pageSuffix = !filtered && page > 1 ? ` · Página ${page}` : '';

  const topCatsText = brand.topCategories
    .slice(0, 3)
    .map((c) => c.name)
    .join(', ');

  const title = brand.isEscapeSpecialist
    ? `Escapes ${brand.name} para Mota${pageSuffix} — Silenciosos e Coletores | Escapes e Mais`
    : `${brand.name} Mota${pageSuffix} — Catálogo${topCatsText ? ` (${topCatsText})` : ''} | Escapes e Mais`;

  const modelos = brand.modelCount.toLocaleString('pt-PT');
  const description = brand.isEscapeSpecialist
    ? `Compre escapes completos, silenciosos e coletores ${brand.name} para mota (${modelos} modelos disponíveis). Preços com IVA, stock real e portes grátis a partir de ${FREE_SHIPPING_MIN} €.`
    : `Catálogo ${brand.name} para mota na Escapes e Mais: ${modelos} modelos${topCatsText ? ` em ${topCatsText.toLowerCase()}` : ''} com preços com IVA, garantia de 3 anos e portes grátis a partir de ${FREE_SHIPPING_MIN} €.`;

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
    ...(filtered || outOfRange ? { robots: { index: false, follow: true } } : {}),
  };
}
