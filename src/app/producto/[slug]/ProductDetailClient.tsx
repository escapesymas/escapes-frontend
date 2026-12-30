'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from '../../../lib/i18n/Link';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { ShoppingCart, Bell, AlertCircle, Check, AlertTriangle, ChevronDown, Truck, RotateCcw, ShieldCheck } from 'lucide-react';
import { trackEvent } from '../../../lib/analytics';
import { trackEvent as trackUmami } from '../../../lib/umami';
import { Product, ProductImage as ProductImageType, ProductVariant } from '../../../types';
import { fetchProductBySlug, refreshProductStock } from '../../../lib/api';
import { useCart } from '../../../context/CartContext';
import { sanitizeHTML, DELIVERY_ES, DELIVERY_EU, SHIPPING_COST, FREE_SHIPPING_MIN } from '../../../lib/constants';
import { getProductSchema, getBreadcrumbSchema, jsonLd } from '../../../components/SchemaMarkup';
import Header from '../../../components/Header';
import ProductDetailSkeleton from '../../../components/ProductDetailSkeleton';
import NotifyMeModal from '../../../components/NotifyMeModal';
import VariantSelector from '../../../components/VariantSelector';
import ProductGallery from '../../../components/product/ProductGallery';
import CompatibilityList from '../../../components/product/CompatibilityList';
import { normalizeCompat, fitsBike, bikeLabel } from '../../../components/product/compat';
import { effectivePrice, formatEuro } from '../../../lib/pricing';
import { slugifyManufacturerBrand, isExcludedSupplierBrand } from '../../../lib/brandSeo';
import { flyToCart } from '../../../lib/flyToCart';
import KlarnaPlazos from '../../../components/KlarnaPlazos';
import { useIdioma, type Valores } from '../../../lib/i18n';
import { useProductoTraducido, useCategoria, type ProductoTraducido } from '../../../lib/i18n/catalogo';

const FrequentlyBoughtTogether = dynamic(
  () => import('../../../components/FrequentlyBoughtTogether'),
  { ssr: false, loading: () => <div className="h-24 my-6 bg-card/20 animate-pulse rounded border border-card-border" /> }
);

const ProductReviews = dynamic(
  () => import('../../../components/ProductReviews'),
  { ssr: false, loading: () => <div className="h-32 my-6 bg-card/20 animate-pulse rounded border border-card-border" /> }
);

/** Sección plegable (abierta por defecto en escritorio y en la primera). */
function Section({ title, children, defaultOpen = false, id }: { title: React.ReactNode; children: React.ReactNode; defaultOpen?: boolean; id?: string }) {
  return (
    <details id={id} open={defaultOpen} className="group border-b border-card-border">
      <summary className="flex items-center justify-between py-4 cursor-pointer list-none select-none">
        <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-foreground">{title}</h2>
        <ChevronDown className="w-4 h-4 text-text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="pb-5">{children}</div>
    </details>
  );
}

/** «previsto el 21 de diciembre (en 5 semanas)»: la fecha que da Bihr, sin prometer más de lo que sabemos. */
function restockLabel(iso: string, t: (texto: string, valores?: Valores) => string, locale: string): string {
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return t('sin fecha confirmada');
  const days = Math.round((d.getTime() - Date.now()) / 86_400_000);
  const when = d.toLocaleDateString(locale, { day: 'numeric', month: 'long' });
  if (days <= 0) return t('previsto para {fecha}', { fecha: when });
  const weeks = Math.max(1, Math.round(days / 7));
  return weeks === 1
    ? t('previsto el {fecha} (en {semanas} semana)', { fecha: when, semanas: weeks })
    : t('previsto el {fecha} (en {semanas} semanas)', { fecha: when, semanas: weeks });
}

export default function ProductDetailClient({ slug, initialProduct, traduccionInicial, motoPages }: {
  slug: string;
  initialProduct?: Product | null;
  /** Páginas de modelo existentes («marca/modelo») calculadas en el servidor para enlazar la compatibilidad. */
  motoPages?: string[];
  /** Traducción portuguesa ya resuelta en el servidor (/pt/producto): se usa en el primer pintado sin pedirla de nuevo. */
  traduccionInicial?: ProductoTraducido | null;
}) {
  const router = useRouter();
  const { addToCart } = useCart();
  // Idioma de la tienda: los textos visibles pasan por t(); el de la BD y la analítica no.
  const { idioma, t } = useIdioma();
  const locale = idioma === 'pt' ? 'pt-PT' : 'es-ES';
  const [product, setProduct] = useState<Product | null>(initialProduct ?? null);
  const [isLoading, setIsLoading] = useState(!initialProduct);
  const [error, setError] = useState('');
  const [selectedBike, setSelectedBike] = useState<string>('');
  const [showNotifyModal, setShowNotifyModal] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);

  useEffect(() => {
    const active = localStorage.getItem('tg_selected_bike');
    if (active) setSelectedBike(active);
  }, []);

  useEffect(() => {
    if (!product) return;
    trackEvent.viewItem(product);
    trackUmami('view_product_detail', { product_id: product.id, product_brand: product.brand, product_price: product.price });
  }, [product]);

  useEffect(() => {
    if (!slug || initialProduct) return;
    let cancelled = false;
    fetchProductBySlug(slug)
      .then((data) => {
        if (cancelled) return;
        if (!data || !data.id) setError('Producto no encontrado');
        else setProduct(data);
      })
      .catch(() => { if (!cancelled) setError('Error al cargar el producto'); })
      .finally(() => { if (!cancelled) setIsLoading(false); });
    return () => { cancelled = true; };
  }, [slug, initialProduct]);

  // Stock en tiempo real del proveedor (Bihr o Andreani): lo que guarda la BD puede ir por detrás.
  useEffect(() => {
    if (!product) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const data = await refreshProductStock(product.id);
        if (active && data && typeof data.stock === 'number') {
          setProduct((prev) => (prev && (prev.stock !== data.stock || prev.inStock !== data.inStock || prev.restockDate !== data.restockDate)
            ? { ...prev, stock: data.stock, inStock: data.inStock, restockDate: data.restockDate ?? null, restocking: !!data.restocking } : prev));
        }
      } catch { /* el stock mostrado sigue siendo el de la BD */ }
    }, 1000);
    return () => { active = false; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id]);

  // Traducción al portugués (solo para pintar; la ficha, el JSON-LD y las URLs siguen con los datos originales).
  // Si el servidor ya trajo la traducción no se vuelve a pedir (el hook recibe null y no hace petición).
  // Solo vale para la ficha con la que se pintó: al cambiar de variante (otro SKU) se vuelve a pedir en el cliente.
  const usarInicial = Boolean(traduccionInicial) && product?.sku === initialProduct?.sku;
  const tradCliente = useProductoTraducido(usarInicial ? null : product?.sku);
  const trad = usarInicial ? traduccionInicial : tradCliente;
  const traducirCategoria = useCategoria();

  const compatRows = useMemo(() => (product?.compatibility || []).map(normalizeCompat), [product?.compatibility]);
  const fits = useMemo(() => (selectedBike ? fitsBike(compatRows, selectedBike) : null), [compatRows, selectedBike]);

  // Cambiar de variante (talla/color) sin recargar: misma ficha, otro SKU.
  const selectVariant = async (variant: ProductVariant) => {
    try {
      const next = await fetchProductBySlug(variant.slug);
      if (next && next.id) {
        setProduct(next);
        window.history.replaceState(null, '', `/producto/${variant.slug}`);
      }
    } catch {
      router.push(`/producto/${variant.slug}`);
    }
  };

  if (isLoading) return <ProductDetailSkeleton />;

  if (error || !product) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center gap-4">
        <AlertCircle className="w-10 h-10 text-text-muted" />
        <p className="text-sm font-mono text-text-muted">{t(error || 'Producto no encontrado')}</p>
        <Link href="/universales" className="text-xs font-mono font-bold text-accent-text hover:underline">
          {t('Ver el catálogo')}
        </Link>
      </div>
    );
  }

  const inStock = product.inStock && product.stock > 0;
  const price = effectivePrice(product);
  const onSale = price < product.price;
  // product.price es el PVP de Bihr; price, lo que paga el cliente (DTO1 o promoción).
  const savingPct = onSale ? Math.round((1 - price / product.price) * 100) : 0;
  const images: ProductImageType[] = product.images?.length ? product.images : [{ src: product.image, alt: product.name } as ProductImageType];
  const description = product.description?.trim() || '';
  const descripcionMostrada = trad?.description?.trim() || description;
  const nombreMostrado = trad?.name || product.name;
  const publicBrand = product.brand && !isExcludedSupplierBrand(product.brand) ? product.brand : '';
  const brandSlug = publicBrand ? slugifyManufacturerBrand(publicBrand) : '';
  const canonicalSku = encodeURIComponent(product.sku || slug);
  const specs: [string, string][] = [
    ...(publicBrand ? [[t('Marca'), publicBrand] as [string, string]] : []),
    ...Object.entries(product.attributes || {}),
    ...(product.weight_g ? [[t('Peso'), product.weight_g >= 1000 ? `${(product.weight_g / 1000).toFixed(2)} kg` : `${product.weight_g} g`] as [string, string]] : []),
    [t('Referencia'), product.sku],
    ...(product.barcode ? [['EAN', product.barcode] as [string, string]] : []),
  ].filter(([, v]) => v) as [string, string][];

  // Sin stock pero con fecha prevista de Bihr: «en reaprovisionamiento».
  const restocking = !inStock && !!product.restocking && !!product.restockDate;
  const restockText = restocking ? restockLabel(product.restockDate as string, t, locale) : '';
  const availability = inStock
    ? { dot: 'bg-emerald-500', text: t('{estado} · entrega en {plazo}', { estado: t(product.dropshipping ? 'Disponible' : 'En stock'), plazo: t(DELIVERY_ES) }) }
    : restocking
      ? { dot: 'bg-amber-500', text: t('En reaprovisionamiento · {detalle}', { detalle: restockText }) }
      : { dot: 'bg-red-500', text: t('Agotado') };

  // Catálogo › Raíz › Subcategoría › (tercer nivel, sin página propia: se
  // enlaza a su subcategoría).
  // Sin niveles consecutivos con el mismo nombre ("Guantes › Guantes").
  const path = (product.categoryPath || []).filter((c, i, arr) => i === 0 || c.name.toLowerCase() !== arr[i - 1].name.toLowerCase());
  const crumbs = [
    { name: t('Catálogo'), href: '/universales' },
    ...path.map((c, i) => ({
      name: traducirCategoria(c.name),
      href: i === 0 ? `/universales/${c.slug}` : `/universales/${path[0].slug}/${path[Math.min(i, 1)].slug}`,
    })),
  ];

  const handleBuy = (source?: Element | null) => {
    if (inStock) {
      flyToCart(source);
      addToCart(product);
      trackEvent.addToCart(product, 1);
    } else {
      setShowNotifyModal(true);
    }
  };

  const buyLabel = inStock
    ? <><ShoppingCart className="w-4 h-4" /> {t('Añadir al carrito')}</>
    : <><Bell className="w-4 h-4" /> {t('Avísame cuando vuelva')}</>;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {!initialProduct && (
        <>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: jsonLd(getProductSchema({
                name: product.name,
                description: product.description,
                image: product.image,
                images: product.images,
                sku: product.sku,
                mpn: product.mpn || product.supplierCode || product.supplier_code,
                barcode: product.barcode,
                brand: publicBrand,
                price,
                url: `https://escapesymas.com/producto/${canonicalSku}`,
                inStock,
                averageRating: product.averageRating,
                ratingCount: product.ratingCount,
              })),
            }}
          />
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: jsonLd(getBreadcrumbSchema([
                { name: 'Inicio', url: '/' }, // JSON-LD: se queda en español (así lo ve Google igual que antes)
                ...crumbs.map((c) => ({ name: c.name, url: c.href })),
                ...(publicBrand && brandSlug ? [{ name: publicBrand, url: `/marcas/${brandSlug}` }] : []),
                { name: product.name, url: `/producto/${canonicalSku}` },
              ])),
            }}
          />
        </>
      )}
      <Header
        selectedBike={selectedBike}
        onOpenBikeSelector={() => router.push('/?openSelector=true')}
        onCartClick={() => router.push('/?tab=cart')}
        onTabChange={(tab) => router.push(`/?tab=${tab}`)}
      />

      <nav aria-label={t('Ruta')} className="border-b border-card-border/60 bg-card">
        <ol className="max-w-6xl mx-auto px-4 py-2 flex items-center gap-1.5 text-[11px] text-text-muted overflow-x-auto no-scrollbar whitespace-nowrap">
          {crumbs.map((c, i) => (
            <li key={`${c.href}-${i}`} className="flex items-center gap-1.5">
              {i > 0 && <span aria-hidden="true">›</span>}
              <Link href={c.href} className="hover:text-foreground">{c.name}</Link>
            </li>
          ))}
        </ol>
      </nav>

      <main className="flex-grow w-full max-w-6xl mx-auto pb-12 md:px-4 md:pt-6">
        <div className="md:grid md:grid-cols-2 md:gap-10">
          <ProductGallery
            images={images}
            alt={nombreMostrado}
            badge={!inStock ? (
              restocking
                ? <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-amber-500 text-slate-950">{t('Reaprovisionando')}</span>
                : <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-red-600 text-white">{t('Agotado')}</span>
            ) : onSale && product.onPromotion ? (
              <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-accent text-slate-950">{t('Oferta')}</span>
            ) : undefined}
          />

          <div className="px-4 md:px-0 pt-4 md:pt-0 flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              {publicBrand && brandSlug && (
                <Link
                  href={`/marcas/${brandSlug}`}
                  className="text-[11px] font-mono font-bold uppercase tracking-wider text-accent-text hover:underline self-start"
                >
                  {publicBrand}
                </Link>
              )}
              <h1 className="text-xl md:text-2xl font-semibold leading-snug text-foreground">{nombreMostrado}</h1>
              <p className="text-[11px] text-text-muted">Ref. {product.sku}</p>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-2xl md:text-3xl font-bold font-mono text-foreground">{formatEuro(price)}</span>
              {onSale && (
                <span className="text-sm text-text-muted font-mono whitespace-nowrap">
                  PVP <span className="line-through">{formatEuro(product.price)}</span>
                  {savingPct >= 1 && (
                    <span className="ml-1.5 px-1.5 py-0.5 rounded bg-accent text-slate-950 text-xs font-bold">−{savingPct} %</span>
                  )}
                </span>
              )}
              <span className="text-[11px] text-text-muted">{t('IVA incl.')}</span>
            </div>
            {product.onPromotion && product.usualPrice != null && product.usualPrice > price && (
              <p className="-mt-2 text-xs text-accent-text font-semibold">
                {t('Precio de promoción · habitual {precio}', { precio: formatEuro(product.usualPrice) })}
              </p>
            )}

            {/* Pago a 3 plazos con Klarna (5/12/2026): reparto de los plazos y texto legal. */}
            <KlarnaPlazos amount={price} variant="detalle" />

            <p className="flex items-center gap-2 text-sm text-foreground">
              <span className={`w-2 h-2 rounded-full ${availability.dot}`} aria-hidden="true" />
              {availability.text}
              {inStock && product.stock <= 3 && <span className="text-xs font-semibold text-red-600">· {t('últimas {n} uds.', { n: product.stock })}</span>}
            </p>

            {compatRows.length > 0 && (
              fits === true ? (
                <p className="flex items-center gap-2 text-sm rounded-md px-3 py-2 bg-emerald-50 text-emerald-900 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-200 dark:border-emerald-800">
                  <Check className="w-4 h-4 shrink-0" /> {t('Compatible con tu {moto}', { moto: bikeLabel(selectedBike) })}
                </p>
              ) : fits === false ? (
                <p className="flex items-center gap-2 text-sm rounded-md px-3 py-2 bg-amber-50 text-amber-900 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-800">
                  <AlertTriangle className="w-4 h-4 shrink-0" /> {t('No figura como compatible con tu {moto}', { moto: bikeLabel(selectedBike) })}
                </p>
              ) : (
                <a href="#compatibilidad" className="text-sm text-accent-text underline underline-offset-2 self-start">
                  {t('Compatible con {n} versiones de moto · comprueba la tuya', { n: compatRows.length })}
                </a>
              )
            )}

            {product.family && (
              <VariantSelector family={product.family} current={product.variantOptions || {}} onSelect={selectVariant} />
            )}

            <button
              type="button"
              onClick={(e) => handleBuy(e.currentTarget)}
              className="hidden md:flex w-full py-3 bg-accent text-slate-950 rounded font-mono text-xs font-bold uppercase tracking-wider hover:bg-accent-hover transition-all items-center justify-center gap-2 cursor-pointer"
            >
              {buyLabel}
            </button>

            <ul className="grid grid-cols-3 gap-2 text-[10px] text-text-muted text-center">
              <li className="flex flex-col items-center gap-1"><Truck className="w-4 h-4" aria-hidden="true" />{t('Envío gratis desde {importe} €', { importe: FREE_SHIPPING_MIN })}</li>
              <li className="flex flex-col items-center gap-1"><RotateCcw className="w-4 h-4" aria-hidden="true" />{t('Devolución 14 días')}</li>
              <li className="flex flex-col items-center gap-1"><ShieldCheck className="w-4 h-4" aria-hidden="true" />{t('Pago seguro')}</li>
            </ul>

            <div className="border-t border-card-border mt-2">
              {descripcionMostrada && (
                <Section title={t('Descripción')} defaultOpen>
                  <div className={`relative ${descExpanded ? '' : 'max-h-56 overflow-hidden'}`}>
                    <div
                      className="text-sm leading-relaxed text-foreground prose prose-sm max-w-none [&_ul]:list-disc [&_ul]:pl-5 [&_p]:mb-2"
                      dangerouslySetInnerHTML={{ __html: sanitizeHTML(descripcionMostrada) }}
                    />
                    {!descExpanded && descripcionMostrada.length > 600 && (
                      <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-background to-transparent" />
                    )}
                  </div>
                  {descripcionMostrada.length > 600 && (
                    <button
                      type="button"
                      onClick={() => setDescExpanded((v) => !v)}
                      className="mt-2 text-xs font-mono font-bold uppercase text-accent-text cursor-pointer"
                    >
                      {descExpanded ? t('Leer menos') : t('Leer más')}
                    </button>
                  )}
                </Section>
              )}

              <Section title={t('Características')} defaultOpen={!descripcionMostrada}>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                  {specs.map(([k, v]) => (
                    <React.Fragment key={k}>
                      <dt className="text-text-muted">{t(k)}</dt>
                      <dd className="text-foreground break-words">{v}</dd>
                    </React.Fragment>
                  ))}
                </dl>
              </Section>

              {compatRows.length > 0 && (
                <Section id="compatibilidad" title={t('Compatibilidad ({n})', { n: compatRows.length })}>
                  <p className="text-xs text-text-muted mb-3 leading-relaxed">
                    {t('Comprueba aquí los modelos verificados en los que monta este producto. Puedes pulsar en cualquier marca o modelo para ver el catálogo completo de escapes y recambios específicos.')}
                  </p>
                  <CompatibilityList rows={compatRows} motoPages={motoPages} />
                </Section>
              )}

              <Section title={t('Envío y devoluciones')}>
                <ul className="text-sm text-foreground space-y-1.5 list-disc pl-5">
                  <li>{t('Entrega en {plazoEs} en España peninsular y Baleares y {plazoUe} a Portugal continental. Envío {envio} €, gratis desde {minimo} €.', { plazoEs: t(DELIVERY_ES), plazoUe: t(DELIVERY_EU), envio: SHIPPING_COST.toFixed(2).replace('.', ','), minimo: FREE_SHIPPING_MIN })}</li>
                  <li>{t('14 días naturales para devolverlo, sin usar ni montar. Los gastos de la devolución corren por tu cuenta salvo producto defectuoso o error nuestro.')}</li>
                  <li>{t('Pago seguro con tarjeta, Bizum o Klarna (3 plazos sin intereses).')}</li>
                </ul>
                <Link href="/devoluciones" className="inline-block mt-2 text-xs text-accent-text underline">{t('Política de devoluciones')}</Link>
              </Section>
            </div>
          </div>
        </div>

        <div className="px-4 md:px-0">
          {product.id && <FrequentlyBoughtTogether productId={product.id} />}
          <section id="opiniones" className="mt-8 scroll-mt-[var(--header-h)]">
            <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-foreground mb-4">{t('Opiniones de clientes')}</h2>
            <ProductReviews productId={product.id} />
          </section>
        </div>
      </main>

      <div className="pb-20 md:pb-0" />

      {/* Barra de compra fija en móvil: precio siempre visible + botón */}
      <div
        className="fixed bottom-0 inset-x-0 md:hidden bg-card border-t border-card-border px-4 pt-3 z-40 shadow-[0_-4px_12px_rgba(0,0,0,0.08)] flex items-center gap-3 widget-up"
        style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}
      >
        <div className="flex flex-col leading-tight">
          <span className="text-base font-bold font-mono text-foreground">{formatEuro(price)}</span>
          {product.variantOptions && Object.keys(product.variantOptions).length > 0 && (
            <span className="text-[10px] text-text-muted truncate max-w-[9rem]">{Object.values(product.variantOptions).join(' · ')}</span>
          )}
        </div>
        <button
          type="button"
          onClick={(e) => handleBuy(e.currentTarget)}
          className="flex-1 py-3 bg-accent text-slate-950 rounded font-mono text-xs font-bold uppercase tracking-wider active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          {buyLabel}
        </button>
      </div>

      <NotifyMeModal
        isOpen={showNotifyModal}
        onClose={() => setShowNotifyModal(false)}
        productName={product.name}
        productId={product.id}
      />
    </div>
  );
}
