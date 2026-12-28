'use client';

import { useState } from 'react';
import { ShoppingCart, Check, Bell } from 'lucide-react';
import { Product, ProductImage as ProductImageType } from '../types';
import ProductImage from './ProductImage';
import RatingStars from './RatingStars';
import { useHoverPrefetch } from '../lib/useHoverPrefetch';
import { trackEvent as trackUmami, short } from '../lib/umami';
import { tiktokAddToCart } from '../lib/analytics';
import { effectivePrice, formatEuro, optionsSummary } from '../lib/pricing';
import { DELIVERY_ES } from '../lib/constants';
import { useLiveStock } from '../lib/liveStock';
import { flyToCart } from '../lib/flyToCart';
import KlarnaPlazos from './KlarnaPlazos';
import { KLARNA_MIN } from '../lib/klarna';
import { useT } from '../lib/i18n';
import { useNombreTraducido } from '../lib/i18n/catalogo';

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product) => void;
  onNotifyMe: (product: Product) => void;
  priority?: boolean;
}

function pickImage(img: ProductImageType) {
  const src = img.srcCardDesktop || img.srcMobile || img.src || '';
  const mobileSrc = img.srcCardMobile || img.srcMobile || '';
  return { src, mobileSrc };
}

export default function ProductCard({ product: listed, onAddToCart, onNotifyMe, priority = false }: ProductCardProps) {
  const t = useT();
  // La lista trae el stock de la última copia; al verse la tarjeta se contrasta con el del proveedor (lib/liveStock.ts).
  const { product, ref: cardRef } = useLiveStock(listed);
  // Nombre en portugués si hace falta (solo pinta; las URLs y analítica siguen con el original).
  const nombre = useNombreTraducido(product.id, product.name);
  const family = product.family;
  const hasVariants = !!family && (family.variantCount || 0) > 1;
  // Un modelo con variantes está agotado solo si lo están todas.
  const isOutOfStock = hasVariants ? family!.inStock === false : (product.inStock === false || product.stock === 0);
  const price = effectivePrice(product);
  const onSale = price < product.price;
  // product.price es el PVP; el ahorro se muestra frente a él.
  const savingPct = onSale ? Math.round((1 - price / product.price) * 100) : 0;
  const fromPrice = hasVariants && family!.priceMin != null && family!.priceMax != null && family!.priceMin < family!.priceMax;
  // Importe que se enseña: con variantes, el más bajo del modelo.
  const importeMostrado = fromPrice ? family!.priceMin! : price;
  const summary = hasVariants ? optionsSummary(family!.options) : '';
  const productSlug = product.slug || product.sku || String(product.id);
  // Hover-triggered prefetch so clicking a card feels instant without
  // burning prefetches on every card the user scrolls past.
  const hoverPrefetchProps = useHoverPrefetch(`/producto/${productSlug}`, 80);
  const images = product.images?.length ? product.images : [{ src: product.image, alt: product.name } as ProductImageType];
  const [imgIdx, setImgIdx] = useState(0);
  const current = pickImage(images[imgIdx]);


  const handleDotClick = (e: React.MouseEvent, idx: number) => {
    e.preventDefault();
    e.stopPropagation();
    setImgIdx(idx);
  };

  return (
    <a
      key={product.id}
      ref={cardRef}
      href={`/producto/${productSlug}`}
      className="bg-card border rounded-md overflow-hidden flex flex-col justify-between shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 group cursor-pointer snap-start shrink-0 w-full mx-auto reveal"
      style={{ borderColor: product.isCompatible ? 'var(--badge-border)' : 'var(--card-border)' }}
      {...hoverPrefetchProps}
    >
      <div className="aspect-square p-2 sm:p-4 bg-image-wrapper flex items-center justify-center relative overflow-hidden">
        <div className="absolute top-2 left-2 z-10 flex flex-col gap-1 items-start">
          <span className="max-w-[6.5rem] truncate text-[9px] font-mono font-bold uppercase px-1.5 sm:px-2 py-0.5 rounded bg-card border border-card-border text-foreground shadow-sm">
            {product.brand}
          </span>
          {product.isCompatible && (
            <span className="text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-badge text-badge-text border border-badge-border flex items-center gap-0.5 shadow-sm">
              <Check className="w-3 h-3 stroke-[3]" /> {t('Compatible')}
            </span>
          )}
        </div>

        {product.ratingCount > 0 && (
          <div className="absolute bottom-2 left-2 z-10 bg-card/90 backdrop-blur-sm border border-card-border rounded px-1.5 py-0.5 shadow-sm">
            <RatingStars rating={product.averageRating || 0} count={product.ratingCount} size="xs" showCount={true} />
          </div>
        )}

        {isOutOfStock && (
          <div className="absolute top-2 right-2 z-10">
            {!hasVariants && product.restocking ? (
              <span className="text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-amber-500 text-slate-950 border border-amber-300 shadow-sm">
                {t('Reaprovisionando')}
              </span>
            ) : (
              <span className="text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-red-600/90 text-white border border-red-400/50 shadow-sm">
                {t('Agotado')}
              </span>
            )}
          </div>
        )}

        {!isOutOfStock && product.stock > 0 && product.stock <= 5 && (
          <div className="absolute top-2 right-2 z-10">
            <span className="text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-red-500 text-white border border-red-300 shadow-sm animate-pulse">
              {product.stock <= 2 ? t('¡Último!') : t('¡Quedan {n}!', { n: product.stock })}
            </span>
          </div>
        )}

        {!isOutOfStock && product.stock > 5 && product.stock <= 20 && (
          <div className="hidden sm:block absolute top-2 right-2 z-10">
            <span className="text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-amber-500 text-white border border-amber-300 shadow-sm">
              {t('Pocas unidades')}
            </span>
          </div>
        )}

        {!isOutOfStock && (product.dropshipping || product.stock > 0) && (
          <div className="hidden sm:block absolute bottom-2 right-2 z-10">
            <span className="text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-emerald-100/90 text-emerald-900 border border-emerald-300/50 shadow-sm">
              {t('Envío {plazo}', { plazo: t(DELIVERY_ES.replace(' laborables', '')) })}
            </span>
          </div>
        )}

        <ProductImage
          src={current.src}
          srcMobile={current.mobileSrc || undefined}
          alt={nombre}
          className="w-full h-full object-contain p-2"
          wrapperClassName="w-full h-full absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-105"
          priority={priority}
        />

        {images.length > 1 && (
          <div className="absolute bottom-1 left-1/2 -translate-x-1/2 flex gap-1.5 z-20" role="tablist" aria-label={t('Selector de imagen')}>
            {images.map((_, i) => (
              <button
                key={i}
                onClick={(e) => handleDotClick(e, i)}
                className={`w-3 h-3 rounded-full transition-all cursor-pointer shadow-sm ${
                  i === imgIdx ? 'bg-accent scale-110 ring-1 ring-white' : 'bg-white/80 hover:bg-white/95'
                }`}
                role="tab"
                aria-label={t('Imagen {n} de {total}', { n: i + 1, total: images.length })}
                aria-selected={i === imgIdx}
                aria-current={i === imgIdx ? 'true' : 'false'}
              />
            ))}
          </div>
        )}
      </div>

      <div className="p-2.5 sm:p-4 flex flex-col justify-between flex-grow">
        <div className="mb-2 sm:mb-4">
          <h4 className="text-[13px] sm:text-sm font-medium leading-snug text-foreground line-clamp-2 mb-1 min-h-[2.5em]">
            {nombre}
          </h4>
          {summary ? (
            <p className="text-[10px] font-mono text-text-muted line-clamp-1">{summary}</p>
          ) : (
            <p className="hidden sm:block text-[10px] text-text-muted line-clamp-2 leading-relaxed">
              {product.shortDescription}
            </p>
          )}
          {product.supplier_code && (
            <p className="hidden sm:block text-[9px] font-mono text-text-muted mt-2">
              {t('Ref:')} <span className="text-foreground/80">{product.supplier_code}</span>
            </p>
          )}
        </div>

        <div className="pt-2 sm:pt-3 border-t border-card-border/60 flex items-center justify-between gap-1">
          <div>
            <span className="text-[8px] font-mono text-text-muted uppercase font-bold block">
              {fromPrice ? t('Desde') : t('Precio')}
            </span>
            <span className="text-sm font-mono font-bold text-foreground">
              {formatEuro(fromPrice ? family!.priceMin! : price)}
            </span>
            {onSale && !fromPrice && (
              <span className="ml-1.5 text-[10px] font-mono text-text-muted whitespace-nowrap">
                {t('PVP')} <span className="line-through">{formatEuro(product.price)}</span>
                {savingPct >= 1 && <span className="ml-1 px-1 rounded bg-accent/20 text-accent-text font-bold">−{savingPct} %</span>}
              </span>
            )}
            {/* Pago a plazos: si el pedido no llega a 60 €, dice cuánto falta por añadir (5/12/2026). */}
            {importeMostrado >= KLARNA_MIN && (
              <KlarnaPlazos amount={importeMostrado} desde={fromPrice} className="mt-1" />
            )}
          </div>

          {hasVariants && !isOutOfStock ? (
            // Con tallas/colores no se puede añadir sin elegir: la tarjeta lleva a la ficha.
            <span className="px-2.5 py-1.5 rounded bg-accent text-slate-950 text-[10px] font-mono font-bold uppercase shadow-sm">
              {t('Elegir')}
            </span>
          ) : isOutOfStock ? (
            <button
              onClick={(e) => {
                e.preventDefault();
                onNotifyMe(product);
              }}
              className="p-2 rounded bg-card border border-card-border text-foreground hover:bg-icon-box/40 active:scale-95 transition-all shadow-sm cursor-pointer"
              aria-label={t('Avísame cuando vuelva a estar disponible')}
            >
              <Bell className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={(e) => {
                e.preventDefault();
                trackUmami('add_to_cart', {
                  product_id: product.id,
                  product: short(product.name),
                  brand: short(product.brand),
                  value: product.salePrice || product.price,
                  quantity: 1,
                  source: 'listado',
                });
                tiktokAddToCart(product, 1);
                flyToCart(e.currentTarget);
                onAddToCart(product);
              }}
              className="p-2 rounded bg-accent text-slate-950 hover:bg-accent-hover active:scale-95 transition-all shadow-sm cursor-pointer"
              aria-label={t('Añadir al carrito')}
            >
              <ShoppingCart className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </a>
  );
}
