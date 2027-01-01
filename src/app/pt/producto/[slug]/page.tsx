import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import ProductDetailClient from '../../../producto/[slug]/ProductDetailClient';
import {
  SITE_URL, decodeSlug, fetchProductBySlug, fetchRelatedLinks, fetchTraduccionProducto, cleanProductTitle,
} from '../../../producto/[slug]/datos';
import { DELIVERY_ES, FREE_SHIPPING_MIN } from '../../../../lib/constants';
import { isExcludedSupplierBrand, slugifyManufacturerBrand } from '../../../../lib/brandSeo';
import { getProductSchema, getBreadcrumbSchema, jsonLd } from '../../../../components/SchemaMarkup';
import { effectivePrice } from '../../../../lib/pricing';
import { roadHomologation } from '../../../../lib/homologation';
import RelatedProductLinks from '../../../../components/product/RelatedProductLinks';
import { motoPaginasDe } from '../../../../lib/motoPaginas';

// Ficha portuguesa: reutiliza la española (datos, componente y JSON-LD) y solo cambia el texto visible,
// la metadata y las URLs con prefijo /pt. Sin traducción en caché no se indexa (noindex, sin hreflang).

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const slug = decodeSlug((await params).slug);
  const product = await fetchProductBySlug(slug);
  const sku = product?.sku || slug;
  const traduccion = product && product.id ? await fetchTraduccionProducto(sku) : null;
  if (!product || product.redirectTo || product.redirectToPath || product.missing) {
    return {
      title: 'Produto não encontrado · Escapes y Más',
      robots: { index: false, follow: true },
      description: 'Procure escapes e peças para a sua mota na Escapes y Más.',
    };
  }
  // Existe pero aún sin traducir: se titula con su nombre y no se indexa.
  if (!traduccion?.name) {
    return {
      title: `${cleanProductTitle(product.name)} | Escapes y Más`,
      robots: { index: false, follow: true },
    };
  }

  const nombre = traduccion.name;
  const publicBrand = product.brand && !isExcludedSupplierBrand(product.brand) ? product.brand : '';
  const price = (product.salePrice ?? product.price).toFixed(2);
  const compat = Array.isArray(product.compatibility) ? product.compatibility.length : 0;
  const cleanedName = cleanProductTitle(nombre);
  const isEscape = /\b(escape|silencioso|silenciador|colector|tubo|linea)\b/i.test(nombre);
  const titleBadge = isEscape && roadHomologation(product.attributes) === 'yes' ? ' · Homologado CE' : '';
  const brandPrefix = publicBrand && !cleanedName.toLowerCase().includes(publicBrand.toLowerCase()) ? `${publicBrand} ` : '';
  const title = `${brandPrefix}${cleanedName}${titleBadge} | Escapes y Más`;

  const isFreeShip = Number(price) >= FREE_SHIPPING_MIN;
  const shipBadge = isFreeShip ? 'Envio grátis.' : `Envio standard em ${DELIVERY_ES.replace('días laborables', 'dias úteis')}.`;
  const refText = product.sku && !nombre.toUpperCase().includes(String(product.sku).toUpperCase()) ? ` Ref. ${product.sku}.` : '';
  const description = `${brandPrefix}${cleanedName} por ${price}€.${refText} ${product.inStock ? `Em stock. ${shipBadge}` : 'Sem stock de momento.'}${compat ? ` Compatível com ${compat} ${compat === 1 ? 'modelo' : 'modelos'} de mota.` : ''} Garantia de 3 anos.`;
  const imageUrl = product.image || `${SITE_URL}/og-image.png`;
  const pageUrl = `${SITE_URL}/pt/producto/${encodeURIComponent(sku)}`;
  const esUrl = `${SITE_URL}/producto/${encodeURIComponent(sku)}`;

  return {
    title,
    description,
    keywords: [publicBrand, product.sku, product.category, 'mota', 'peça'].filter(Boolean).join(', '),
    openGraph: {
      type: 'website',
      title,
      description,
      url: pageUrl,
      siteName: 'Escapes y Más',
      images: [{ url: imageUrl, alt: nombre, width: 800, height: 800 }],
      locale: 'pt_PT',
    },
    twitter: { card: 'summary_large_image', title, description, images: [imageUrl] },
    alternates: {
      canonical: pageUrl,
      languages: { 'es-ES': esUrl, 'pt-PT': pageUrl, 'x-default': esUrl },
    },
  };
}

export default async function ProductoPtPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = decodeSlug((await params).slug);
  const product = await fetchProductBySlug(slug);
  if (product?.redirectTo) permanentRedirect(`/pt/producto/${encodeURIComponent(product.redirectTo)}`);
  if (product?.redirectToPath) permanentRedirect(product.redirectToPath);
  if (product?.missing) notFound();

  if (!product || !product.id) {
    return <ProductDetailClient slug={slug} initialProduct={null} />;
  }

  const sku = product.sku || slug;
  const traduccion = await fetchTraduccionProducto(sku);
  const inStock = Boolean(product.inStock && (product.stock === undefined || product.stock > 0));
  const price = effectivePrice(product);
  const publicBrand = product.brand && !isExcludedSupplierBrand(product.brand) ? product.brand : '';
  const brandSlug = publicBrand ? slugifyManufacturerBrand(publicBrand) : '';
  const canonicalSku = encodeURIComponent(sku);

  const path = (product.categoryPath || []).filter(
    (c: { name: string; slug: string }, i: number, arr: { name: string; slug: string }[]) =>
      i === 0 || c.name.toLowerCase() !== arr[i - 1].name.toLowerCase()
  );
  const crumbs = [
    { name: 'Catálogo', href: '/pt/universales' },
    ...path.map((c: { name: string; slug: string }, i: number) => ({
      name: c.name,
      href: i === 0 ? `/pt/universales/${c.slug}` : `/pt/universales/${path[0].slug}/${path[Math.min(i, 1)].slug}`,
    })),
  ];

  const related = await fetchRelatedLinks(sku);
  // Lista de modelos con página propia (una petición cacheada): para enlazar la compatibilidad.
  const motoPages = await motoPaginasDe(product.compatibility);
  const nombre = traduccion?.name || product.name;

  const productSchema = getProductSchema({
    name: nombre,
    description: traduccion?.description || product.description,
    image: product.image,
    images: product.images,
    sku: product.sku,
    mpn: product.mpn || product.supplierCode || product.supplier_code,
    barcode: product.barcode,
    brand: publicBrand,
    price,
    url: `${SITE_URL}/pt/producto/${canonicalSku}`,
    inStock,
    averageRating: product.averageRating,
    ratingCount: product.ratingCount,
  });

  const breadcrumbSchema = getBreadcrumbSchema([
    { name: 'Início', url: '/pt' },
    ...crumbs.map((c: { name: string; href: string }) => ({ name: c.name, url: c.href })),
    ...(publicBrand && brandSlug ? [{ name: publicBrand, url: `/pt/marcas/${brandSlug}` }] : []),
    { name: nombre, url: `/pt/producto/${canonicalSku}` },
  ]);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(productSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema) }} />
      <ProductDetailClient slug={slug} initialProduct={product} traduccionInicial={traduccion} motoPages={motoPages} />
      <RelatedProductLinks items={related} />
    </>
  );
}
