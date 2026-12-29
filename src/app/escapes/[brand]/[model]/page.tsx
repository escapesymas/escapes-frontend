import { idiomasAlternos } from '../../../../lib/i18n/hreflang';
import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import MotoModelClient from './MotoModelClient';
import { fetchMotoModel, MotoModelData } from '../../../../lib/motoSeo';
import { componerDescripcion, resumenModelo } from '../../../../lib/motoPaginas';
import {
  getBreadcrumbSchema,
  getFaqSchema,
  getItemListSchema,
  jsonLd,
} from '../../../../components/SchemaMarkup';
import {
  DELIVERY_ES,
  FREE_SHIPPING_MIN,
  getImageUrl,
  SHIPPING_COST,
} from '../../../../lib/constants';
import { effectivePrice } from '../../../../lib/pricing';

export const revalidate = 600;

function formatYearSpan(yearFrom: number | null, yearTo: number | null): string {
  if (!yearFrom) return '';
  if (!yearTo || yearFrom === yearTo) return String(yearFrom);
  return `${yearFrom}-${yearTo}`;
}

// Las preguntas se pintan traducidas (`pregunta` y `plantilla` con huecos); el JSON-LD sigue en español.
export interface FaqModelo {
  question: string;
  answer: string;
  pregunta: string;
  plantilla: string;
  valores: Record<string, string | number>;
}

const rellenarEs = (texto: string, valores: Record<string, string | number>) =>
  texto.replace(/\{(\w+)\}/g, (h, k) => (k in valores ? String(valores[k]) : h));

function buildModelFaqs(data: MotoModelData): FaqModelo[] {
  const { bike, totalProducts, totalPrimaryEscapes, totalEscapes, categories } = data;
  const fullName = `${bike.brandName} ${bike.model}`;
  const yearsText = formatYearSpan(bike.yearFrom, bike.yearTo);
  const topCatNames = categories
    .slice(0, 5)
    .map((c) => c.name.toLowerCase())
    .join(', ');
  const valores: Record<string, string | number> = {
    moto: fullName,
    anosPar: yearsText ? ` (${yearsText})` : '',
    anosTexto: yearsText ? ` (años ${yearsText})` : '',
    piezas: totalProducts,
    total: totalPrimaryEscapes,
    accesorios: totalEscapes,
    cats: topCatNames,
    envio: SHIPPING_COST.toFixed(2).replace('.', ','),
    gratis: FREE_SHIPPING_MIN,
    plazo: DELIVERY_ES,
  };
  const conCats = !!topCatNames;
  let plantilla1: string;
  if (totalPrimaryEscapes > 0) {
    const singular = totalPrimaryEscapes === 1;
    plantilla1 = singular
      ? conCats
        ? 'Actualmente contamos con {total} escape o silencioso compatible y un total de {piezas} piezas verificadas para {moto}{anosTexto}, incluyendo {cats}. Puedes filtrar en esta misma página por el año exacto de matriculación.'
        : 'Actualmente contamos con {total} escape o silencioso compatible y un total de {piezas} piezas verificadas para {moto}{anosTexto}. Puedes filtrar en esta misma página por el año exacto de matriculación.'
      : conCats
        ? 'Actualmente contamos con {total} escapes completos, silenciosos y colectores compatibles y un total de {piezas} piezas verificadas para {moto}{anosTexto}, incluyendo {cats}. Puedes filtrar en esta misma página por el año exacto de matriculación.'
        : 'Actualmente contamos con {total} escapes completos, silenciosos y colectores compatibles y un total de {piezas} piezas verificadas para {moto}{anosTexto}. Puedes filtrar en esta misma página por el año exacto de matriculación.';
  } else if (totalEscapes > 0) {
    plantilla1 = conCats
      ? 'Disponemos de {piezas} recambios específicos y {accesorios} accesorios de montaje de escape verificados para {moto}{anosTexto}, abarcando {cats}.'
      : 'Disponemos de {piezas} recambios específicos y {accesorios} accesorios de montaje de escape verificados para {moto}{anosTexto}.';
  } else {
    plantilla1 = conCats
      ? 'Disponemos de {piezas} recambios específicos con compatibilidad verificada para {moto}{anosTexto}, en categorías como {cats}.'
      : 'Disponemos de {piezas} recambios específicos con compatibilidad verificada para {moto}{anosTexto}.';
  }

  const itv = 'Para circular por vía pública y superar la ITV en España con tu {moto}, el silencioso o línea completa debe contar con homologación europea (Euro 3, Euro 4 o Euro 5 / Euro 5+ según el año de tu moto), mantener el dB-killer instalado y conservar el catalizador homologado cuando el escape sustituya al colector original. Si la ficha de un producto no indica su homologación, consúltanos antes de comprar.';
  const envio = 'El envío estándar en España peninsular tiene un coste de {envio} € y es gratis en todos los pedidos a partir de {gratis} €. El plazo de entrega habitual es de {plazo}.';
  const centralita = 'Depende de la moto y del escape. En motos con inyección, muchos silenciosos slip-on homologados funcionan sin cambiar el mapa, pero con una línea completa o un escape de competición conviene ajustar la inyección. En motos de carburador y en las de dos tiempos hay que revisar el reglaje (calibrados y mezcla) tras cambiar el escape. Escríbenos con tu modelo y año y te orientamos antes de comprar.';
  const garantia = 'Todos los escapes y recambios comprados en Escapes y Más cuentan con 3 años de garantía legal para particulares (1 año para empresas) frente a cualquier defecto de fabricación o ajuste, con soporte técnico directo en España.';

  const faq = (question: string, pregunta: string, plantilla: string): FaqModelo => ({
    question,
    answer: rellenarEs(plantilla, valores),
    pregunta,
    plantilla,
    valores,
  });

  return [
    faq(
      `¿Qué escapes y recambios son compatibles con la ${fullName}${yearsText ? ` (${yearsText})` : ''}?`,
      '¿Qué escapes y recambios son compatibles con la {moto}{anosPar}?',
      plantilla1,
    ),
    faq(`¿Cómo comprobar si un escape para ${fullName} pasa la ITV?`, '¿Cómo comprobar si un escape para {moto} pasa la ITV?', itv),
    faq(`¿Cuánto cuesta y cuánto tarda el envío de piezas para ${fullName}?`, '¿Cuánto cuesta y cuánto tarda el envío de piezas para {moto}?', envio),
    faq(`¿Es necesario reprogramar la centralita al instalar un escape en ${fullName}?`, '¿Es necesario reprogramar la centralita al instalar un escape en {moto}?', centralita),
    faq(`¿Qué garantía tienen los escapes y recambios para ${fullName}?`, '¿Qué garantía tienen los escapes y recambios para {moto}?', garantia),
  ];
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
      title: 'Modelo de moto no encontrado — Escapes y Más',
      robots: { index: false, follow: false },
    };
  }
  if ('redirectTo' in res) {
    return {
      alternates: { canonical: res.redirectTo.split('?')[0] },
    };
  }

  const { bike, totalProducts, totalPrimaryEscapes, totalEscapes } = res;
  const canonical = `/escapes/${bike.brandSlug}/${bike.modelSlug}`;
  const yearSpan = formatYearSpan(bike.yearFrom, bike.yearTo);
  const fullName = `${bike.brandName} ${bike.model}`;
  const hasQueryParams = Object.keys(sp).length > 0;
  const shouldNoIndex = hasQueryParams || totalProducts === 0;

  let title: string;
  let description: string;

  // «desde X €» (escapes, o recambios si no hay escapes con precio) y hasta 3 categorías en la description.
  const { desde, cats } = resumenModelo(res);
  const desdeTxt = desde != null ? ` desde ${desde.toFixed(2).replace('.', ',')} €` : '';
  const cola = `Envío gratis desde ${FREE_SHIPPING_MIN} €.`;

  if (totalPrimaryEscapes > 0) {
    title = `Escapes ${fullName}${yearSpan ? ` (${yearSpan})` : ''} — Silenciosos y Recambios | Escapes y Más`;
    description = componerDescripcion(`Escapes y recambios ${fullName}${yearSpan ? ` (${yearSpan})` : ''}${desdeTxt}`, cats, cola);
  } else if (totalEscapes > 0) {
    title = `Recambios y Accesorios de Escape ${fullName}${yearSpan ? ` (${yearSpan})` : ''} | Escapes y Más`;
    description = componerDescripcion(`Recambios y accesorios de escape ${fullName}${yearSpan ? ` (${yearSpan})` : ''}${desdeTxt}`, cats, cola);
  } else {
    title = `Recambios y Accesorios para ${fullName}${yearSpan ? ` (${yearSpan})` : ''} | Escapes y Más`;
    description = componerDescripcion(`Recambios para ${fullName}${yearSpan ? ` (${yearSpan})` : ''}${desdeTxt}`, cats, cola);
  }

  return {
    title,
    description,
    alternates: { canonical, languages: idiomasAlternos(canonical, `/pt${canonical}`) },
    ...(shouldNoIndex ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title,
      description,
      url: `https://escapesymas.com${canonical}`,
      type: 'website',
    },
  };
}

export default async function MotoModelPage({
  params,
  searchParams,
}: {
  params: Promise<{ brand: string; model: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const [{ brand: rawBrand, model: rawModel }, sp] = await Promise.all([params, searchParams]);
  const yearParam = typeof sp.year === 'string' && /^\d{4}$/.test(sp.year.trim()) ? sp.year.trim() : undefined;
  const data = await fetchMotoModel(rawBrand, rawModel, yearParam);

  if ('missing' in data) notFound();
  if ('redirectTo' in data) permanentRedirect(data.redirectTo);

  const { bike } = data;
  const canonical = `/escapes/${bike.brandSlug}/${bike.modelSlug}`;
  const fullName = `${bike.brandName} ${bike.model}`;

  const breadcrumbSchema = getBreadcrumbSchema([
    { name: 'Inicio', url: '/' },
    { name: 'Escapes por Moto', url: '/escapes' },
    { name: bike.brandName, url: `/escapes/${bike.brandSlug}` },
    { name: fullName, url: canonical },
  ]);

  const topItems = data.products.slice(0, 12).map((p) => {
    const slug = p.slug || p.sku || String(p.id);
    const hasVariants = !!p.family && (p.family.variantCount || 0) > 1;
    const price =
      hasVariants && p.family?.priceMin != null
        ? p.family.priceMin
        : effectivePrice(p);
    const inStock = hasVariants
      ? p.family?.inStock !== false
      : p.inStock !== false && (p.stock ?? 0) > 0;
    const rated = p as typeof p & { averageRating?: number | string; avg_rating?: number | string; ratingCount?: number | string; review_count?: number | string };
    const avgRat = rated.averageRating || rated.avg_rating ? Number(rated.averageRating || rated.avg_rating) : undefined;
    const ratCnt = rated.ratingCount || rated.review_count ? Number(rated.ratingCount || rated.review_count) : undefined;
    return {
      name: p.name,
      description: p.description || p.shortDescription || `${p.name} compatible con ${fullName}`,
      brand: p.brand || undefined,
      sku: p.sku || undefined,
      barcode: p.barcode || undefined,
      url: `/producto/${encodeURIComponent(slug)}`,
      image: getImageUrl(p.image) || undefined,
      price,
      inStock,
      averageRating: avgRat,
      ratingCount: ratCnt,
    };
  });

  const itemListSchema = getItemListSchema({
    name: `Escapes y recambios compatibles con ${fullName}`,
    url: canonical,
    items: topItems,
  });

  const faqs = buildModelFaqs(data);
  const faqSchema = getFaqSchema(faqs);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema) }}
      />
      {topItems.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd(itemListSchema) }}
        />
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(faqSchema) }}
      />
      <MotoModelClient data={data} faqs={faqs} />
    </>
  );
}
