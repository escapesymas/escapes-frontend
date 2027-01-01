import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import ProductDetailClient from './ProductDetailClient';
import { DELIVERY_ES, FREE_SHIPPING_MIN } from '../../../lib/constants';
import { isExcludedSupplierBrand, slugifyManufacturerBrand } from '../../../lib/brandSeo';
import { getProductSchema, getBreadcrumbSchema, jsonLd } from '../../../components/SchemaMarkup';
import { effectivePrice } from '../../../lib/pricing';
import { roadHomologation } from '../../../lib/homologation';
import RelatedProductLinks from '../../../components/product/RelatedProductLinks';
import { motoPaginasDe } from '../../../lib/motoPaginas';
import { SITE_URL, decodeSlug, fetchProductBySlug, fetchRelatedLinks, fetchTraduccionProducto, cleanProductTitle } from './datos';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const slug = decodeSlug((await params).slug);
  const product = await fetchProductBySlug(slug);
  if (!product || product.redirectTo || product.redirectToPath || product.missing) {
    return {
      title: 'Producto no encontrado · Escapes y Más',
      robots: { index: false, follow: true },
      description: 'Busca recambios y escapes para tu moto en Escapes y Más.',
    };
  }

  const publicBrand = product.brand && !isExcludedSupplierBrand(product.brand) ? product.brand : '';
  const price = (product.salePrice ?? product.price).toFixed(2);
  const compat = Array.isArray(product.compatibility) ? product.compatibility.length : 0;
  const cleanedName = cleanProductTitle(product.name);
  const isEscape = /\b(escape|silencioso|silenciador|colector|tubo|linea)\b/i.test(product.name);
  // Solo si la ficha dice que está homologado: antes todos los escapes salían «Homologado ITV», también los de circuito.
  const titleBadge = isEscape && roadHomologation(product.attributes) === 'yes' ? ' · Homologado CE' : '';
  // La marca va delante solo si el nombre no la lleva ya («AFAM Kit de cadena AFAM…»).
  const brandPrefix = publicBrand && !cleanedName.toLowerCase().includes(publicBrand.toLowerCase()) ? `${publicBrand} ` : '';
  const title = `${brandPrefix}${cleanedName}${titleBadge} | Escapes y Más`;

  const isFreeShip = Number(price) >= FREE_SHIPPING_MIN;
  const shipBadge = isFreeShip ? 'Envío gratis.' : `Envío estándar en ${DELIVERY_ES}.`;
  const refText = product.sku && !product.name.toUpperCase().includes(String(product.sku).toUpperCase()) ? ` Ref. ${product.sku}.` : '';
  const description = `${brandPrefix}${cleanedName} a ${price}€.${refText} ${product.inStock ? `En stock. ${shipBadge}` : 'Sin stock ahora mismo.'}${compat ? ` Compatible con ${compat} ${compat === 1 ? 'modelo' : 'modelos'} de moto.` : ''} Garantía de 3 años.`;
  const imageUrl = product.image || `${SITE_URL}/og-image.png`;
  const canonicalSku = product.sku || slug;
  const pageUrl = `${SITE_URL}/producto/${encodeURIComponent(canonicalSku)}`;
  // Versión portuguesa: solo se anuncia (hreflang) cuando la ficha ya está traducida.
  const traduccion = await fetchTraduccionProducto(canonicalSku);
  const alternates = traduccion
    ? {
        canonical: pageUrl,
        languages: {
          'es-ES': pageUrl,
          'pt-PT': `${SITE_URL}/pt/producto/${encodeURIComponent(canonicalSku)}`,
          'x-default': pageUrl,
        },
      }
    : { canonical: pageUrl };

  return {
    title,
    description,
    keywords: [publicBrand, product.sku, product.category, product.category2, product.category3, 'moto', 'recambio'].filter(Boolean).join(', '),
    openGraph: {
      type: 'website',
      title,
      description,
      url: pageUrl,
      siteName: 'Escapes y Más',
      images: [{ url: imageUrl, alt: product.name, width: 800, height: 800 }],
      locale: 'es_ES',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [imageUrl],
    },
    alternates,
  };
}

export default async function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = decodeSlug((await params).slug);
  const product = await fetchProductBySlug(slug);
  if (product?.redirectTo) permanentRedirect(`/producto/${encodeURIComponent(product.redirectTo)}`);
  if (product?.redirectToPath) permanentRedirect(product.redirectToPath);
  // Producto inexistente: 404 de verdad (antes respondía 200 con "no encontrado").
  if (product?.missing) notFound();

  if (!product || !product.id) {
    return <ProductDetailClient slug={slug} initialProduct={null} />;
  }

  const inStock = Boolean(product.inStock && (product.stock === undefined || product.stock > 0));
  const price = effectivePrice(product);
  const publicBrand = product.brand && !isExcludedSupplierBrand(product.brand) ? product.brand : '';
  const brandSlug = publicBrand ? slugifyManufacturerBrand(publicBrand) : '';
  const canonicalSku = encodeURIComponent(product.sku || slug);

  // Catálogo › Raíz › Subcategoría
  const path = (product.categoryPath || []).filter(
    (c: { name: string; slug: string }, i: number, arr: { name: string; slug: string }[]) =>
      i === 0 || c.name.toLowerCase() !== arr[i - 1].name.toLowerCase()
  );
  const crumbs = [
    { name: 'Catálogo', href: '/universales' },
    ...path.map((c: { name: string; slug: string }, i: number) => ({
      name: c.name,
      href: i === 0 ? `/universales/${c.slug}` : `/universales/${path[0].slug}/${path[Math.min(i, 1)].slug}`,
    })),
  ];

  const related = await fetchRelatedLinks(product.sku || slug);
  // Lista de modelos con página propia (una petición cacheada): para enlazar la compatibilidad.
  const motoPages = await motoPaginasDe(product.compatibility);

  const productSchema = getProductSchema({
    name: product.name,
    description: product.description,
    image: product.image,
    images: product.images,
    sku: product.sku,
    mpn: product.mpn || product.supplierCode || product.supplier_code,
    barcode: product.barcode,
    brand: publicBrand,
    price,
    url: `${SITE_URL}/producto/${canonicalSku}`,
    inStock,
    averageRating: product.averageRating,
    ratingCount: product.ratingCount,
  });

  const breadcrumbSchema = getBreadcrumbSchema([
    { name: 'Inicio', url: '/' },
    ...crumbs.map((c: { name: string; href: string }) => ({ name: c.name, url: c.href })),
    ...(publicBrand && brandSlug ? [{ name: publicBrand, url: `/marcas/${brandSlug}` }] : []),
    { name: product.name, url: `/producto/${canonicalSku}` },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(productSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema) }}
      />
      <ProductDetailClient slug={slug} initialProduct={product} motoPages={motoPages} />
      <RelatedProductLinks items={related} />
    </>
  );
}
