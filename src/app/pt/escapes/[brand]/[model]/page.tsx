import type { Metadata } from 'next';
import { fetchMotoModel } from '../../../../../lib/motoSeo';
import { componerDescripcion, resumenModelo } from '../../../../../lib/motoPaginas';
import { FREE_SHIPPING_MIN } from '../../../../../lib/constants';
import { BASE_URL, idiomasAlternos } from '../../../../../lib/i18n/hreflang';

// Misma configuración de caché que la versión española (escapes/[brand]/[model]/page.tsx).
export const revalidate = 600;

export { default } from '../../../../escapes/[brand]/[model]/page';

function formatYearSpan(yearFrom: number | null, yearTo: number | null): string {
  if (!yearFrom) return '';
  if (!yearTo || yearFrom === yearTo) return String(yearFrom);
  return `${yearFrom}-${yearTo}`;
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ brand: string; model: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}): Promise<Metadata> {
  const [{ brand: rawBrand, model: rawModel }, sp] = await Promise.all([params, searchParams]);
  const yearParam = typeof sp.year === 'string' && /^\d{4}$/.test(sp.year.trim()) ? sp.year.trim() : undefined;
  const res = await fetchMotoModel(rawBrand, rawModel, yearParam);

  if ('missing' in res) {
    return {
      title: 'Modelo de mota não encontrado — Escapes y Más',
      robots: { index: false, follow: false },
    };
  }
  if ('redirectTo' in res) {
    return {
      alternates: { canonical: `${BASE_URL}/pt${res.redirectTo.split('?')[0]}` },
    };
  }

  const { bike, totalProducts, totalPrimaryEscapes, totalEscapes } = res;
  const rutaEs = `/escapes/${bike.brandSlug}/${bike.modelSlug}`;
  const rutaPt = `/pt${rutaEs}`;
  const yearSpan = formatYearSpan(bike.yearFrom, bike.yearTo);
  const fullName = `${bike.brandName} ${bike.model}`;
  const hasQueryParams = Object.keys(sp).length > 0;
  const shouldNoIndex = hasQueryParams || totalProducts === 0;
  const anos = yearSpan ? ` (${yearSpan})` : '';

  let title: string;
  let description: string;

  // «desde X €» (escapes, ou peças si no hay escapes con precio) y hasta 3 categorías en la description.
  const { desde, cats } = resumenModelo(res);
  const desdeTxt = desde != null ? ` desde ${desde.toFixed(2).replace('.', ',')} €` : '';
  const cola = `Portes grátis a partir de ${FREE_SHIPPING_MIN} €.`;

  if (totalPrimaryEscapes > 0) {
    title = `Escapes ${fullName}${anos} — Silenciosos e Peças | Escapes y Más`;
    description = componerDescripcion(`Escapes e peças ${fullName}${anos}${desdeTxt}`, cats, cola);
  } else if (totalEscapes > 0) {
    title = `Peças e Acessórios de Escape ${fullName}${anos} | Escapes y Más`;
    description = componerDescripcion(`Peças e acessórios de escape ${fullName}${anos}${desdeTxt}`, cats, cola);
  } else {
    title = `Peças e Acessórios para ${fullName}${anos} | Escapes y Más`;
    description = componerDescripcion(`Peças para ${fullName}${anos}${desdeTxt}`, cats, cola);
  }

  return {
    title,
    description,
    alternates: { canonical: `${BASE_URL}${rutaPt}`, languages: idiomasAlternos(rutaEs, rutaPt) },
    ...(shouldNoIndex ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title,
      description,
      url: `${BASE_URL}${rutaPt}`,
      type: 'website',
      locale: 'pt_PT',
    },
  };
}
