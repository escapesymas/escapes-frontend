import type { Metadata } from 'next';
import { fetchMotoBrand } from '../../../../lib/motoSeo';
import { BASE_URL, idiomasAlternos } from '../../../../lib/i18n/hreflang';

// Misma configuración de caché que la versión española (escapes/[brand]/page.tsx).
export const revalidate = 1800;


export async function generateMetadata({
  params,
}: {
  params: Promise<{ brand: string }>;
}): Promise<Metadata> {
  const { brand: rawBrand } = await params;
  const res = await fetchMotoBrand(rawBrand);

  if ('missing' in res) {
    return {
      title: 'Marca não encontrada — Escapes e Mais',
      robots: { index: false, follow: false },
    };
  }
  if ('redirectTo' in res) {
    return {
      alternates: { canonical: `${BASE_URL}/pt${res.redirectTo}` },
    };
  }

  const { brand } = res;
  const rutaEs = `/escapes/${brand.slug}`;
  const rutaPt = `/pt${rutaEs}`;
  const hasActiveModels = brand.activeModelCount > 0;
  const escapeMention =
    brand.escapeProductCount > 0
      ? `${brand.escapeProductCount} escapes homologados e racing e `
      : '';

  return {
    title: `Escapes para ${brand.name} — Silenciosos Homologados e Peças por Modelo | Escapes e Mais`,
    description: `Catálogo de ${escapeMention}peças compatíveis para ${brand.activeModelCount} modelos de ${brand.name}. Escolha o seu modelo e ano com portes grátis a partir de 200 €.`,
    alternates: { canonical: `${BASE_URL}${rutaPt}`, languages: idiomasAlternos(rutaEs, rutaPt) },
    ...(!hasActiveModels ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title: `Escapes e Peças para ${brand.name} | Escapes e Mais`,
      description: `Procure o seu modelo de ${brand.name}: escapes completos, silenciosos (homologados e de competição) e peças específicas com stock real.`,
      url: `${BASE_URL}${rutaPt}`,
      type: 'website',
      locale: 'pt_PT',
    },
  };
}

export { default } from '../../../escapes/[brand]/page';
