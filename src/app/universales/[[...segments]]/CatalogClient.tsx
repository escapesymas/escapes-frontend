'use client';

import React, { useState, useEffect, useMemo, useRef, Suspense } from 'react';
import Link from '../../../lib/i18n/Link';
import { Wrench, ChevronLeft, ChevronRight, SlidersHorizontal, X, Loader2 } from 'lucide-react';

import Header from '../../../components/Header';
import BottomNav from '../../../components/BottomNav';
import SearchBar from '../../../components/SearchBar';
import ProductCard from '../../../components/ProductCard';
import NotifyMeModal from '../../../components/NotifyMeModal';
import { CATEGORY_HD_ICONS, IconHerramientas } from '../../../components/CategoryCustomIcons';
import { useCart } from '../../../context/CartContext';
import { Category3, Product, FilterOptions } from '../../../types';
import CatalogFilters from '../../../components/catalog/CatalogFilters';
import TyreFinder, { TYRE_KEYS, tyreSizeComplete } from '../../../components/catalog/TyreFinder';
import {
  CatalogUrlState, SORT_OPTIONS, CatalogSort, parseCatalogUrl, toApiParams, attrsToParam, hasActiveFilters, sizedKindFor,
} from '../../../lib/catalogParams';
import { POPULAR_FOOTER_BRANDS } from '../../../lib/motoSeo';
import { useT } from '../../../lib/i18n';
import { useCategoria } from '../../../lib/i18n/catalogo';

type InitialProducts = { products: Product[]; total: number; totalPages: number } | null;

interface BrandLinkItem {
  name: string;
  href: string;
  count?: number;
}

interface Props {
  segments: string[];
  initialCategories: Category3[];
  initialMainCategories: { id: number; name: string; slug: string }[];
  initialProducts: InitialProducts;
  initialFilterOptions: FilterOptions | null;
  initialSearchTotal: number;
  initialSearchTotalPages: number;
  initialSearchParamsStr: string;
  initialSearchMeta?: { fuzzy: boolean; corrected: string | null; refs?: number; vehicle?: string | null; relaxed?: boolean; category?: string | null };
  featuredBrandLinks?: BrandLinkItem[];
  featuredTyreProducts?: Product[];
}

const isPromoCat = (c: { id: number; slug: string; name: string }) =>
  c.id === 1011 || c.id === 634 || c.slug.includes('promocional') || c.name.toLowerCase().includes('promocional');

const chip = 'shrink-0 px-3 py-1.5 rounded-full text-xs border transition-colors whitespace-nowrap';
const chipOn = 'bg-accent text-slate-950 border-accent font-semibold';
const chipOff = 'bg-card text-foreground border-card-border hover:border-accent';

/** Ventana compacta de páginas: siempre incluye la 1, la última y las vecinas de la actual. */
function getPaginationWindow(current: number, totalPages: number): (number | 'ellipsis-left' | 'ellipsis-right')[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const items: (number | 'ellipsis-left' | 'ellipsis-right')[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);

  if (start > 2) items.push('ellipsis-left');
  for (let p = start; p <= end; p++) items.push(p);
  if (end < totalPages - 1) items.push('ellipsis-right');
  items.push(totalPages);
  return items;
}

function CatalogContent({
  segments,
  initialCategories,
  initialMainCategories,
  initialProducts,
  initialFilterOptions,
  initialSearchTotal,
  initialSearchTotalPages,
  initialSearchParamsStr,
  initialSearchMeta,
  featuredBrandLinks = [],
  featuredTyreProducts = [],
}: Props) {
  const t = useT();
  // Nombres de categoría en portugués (solo pinta; los filtros y las URLs siguen con los nombres originales).
  const tc = useCategoria();
  const { addToCart } = useCart();
  const [selectedBike, setSelectedBike] = useState('');
  const [products, setProducts] = useState<Product[]>(initialProducts?.products || []);
  const [total, setTotal] = useState(initialSearchTotal);
  const [refs, setRefs] = useState(initialSearchMeta?.refs ?? initialSearchTotal);
  const [totalPages, setTotalPages] = useState(initialSearchTotalPages);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadedPage, setLoadedPage] = useState(() => parseCatalogUrl(initialSearchParamsStr).page);
  const [filterOptions, setFilterOptions] = useState<FilterOptions | null>(initialFilterOptions);
  const [isFuzzy, setIsFuzzy] = useState(initialSearchMeta?.fuzzy || false);
  const [correctedQuery, setCorrectedQuery] = useState<string | null>(initialSearchMeta?.corrected || null);
  // Lo que el buscador ha entendido cuando la búsqueda no daba nada: una moto («WOTTAN») y/o una categoría.
  const [understood, setUnderstood] = useState<{ vehicle: string | null; relaxed: boolean; category: string | null }>({
    vehicle: initialSearchMeta?.vehicle || null, relaxed: !!initialSearchMeta?.relaxed, category: initialSearchMeta?.category || null,
  });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [notifyProduct, setNotifyProduct] = useState<Product | null>(null);
  const [searchParamsStr, setSearchParamsStr] = useState(initialSearchParamsStr);

  const categories = initialCategories;
  const parentSlug = segments[0] || null;
  const subSlug = segments[1] || null;
  const isSearch = parentSlug === 'buscar';
  const searchQuery = isSearch ? decodeURIComponent(subSlug || '') : '';

  const parentCategory = useMemo(
    () => (isSearch || !parentSlug ? null : categories.find((c) => c.slug === parentSlug) || null),
    [parentSlug, categories, isSearch],
  );
  const subCategory = useMemo(
    () => (!subSlug || isSearch || !parentCategory ? null : categories.find((c) => c.slug === subSlug && c.parentId === parentCategory.id) || null),
    [subSlug, categories, isSearch, parentCategory],
  );
  const subcategories = parentCategory ? categories.filter((c) => c.parentId === parentCategory.id && !isPromoCat(c)) : [];
  const mainCategories = initialMainCategories.filter((c) => !isPromoCat(c));

  // Árbol completo L1 → L2 para enlazado interno rastreable bajo el pliegue.
  const categoryTree = useMemo(
    () =>
      mainCategories.map((root) => ({
        ...root,
        children: categories.filter((c) => c.parentId === root.id && !isPromoCat(c)),
      })),
    [mainCategories, categories],
  );

  const urlState = useMemo(() => parseCatalogUrl(searchParamsStr), [searchParamsStr]);
  // Neumáticos, cámaras y mousses se buscan por medida (TyreFinder).
  const sizedKind = parentCategory && !isSearch ? sizedKindFor(parentCategory.slug, subCategory?.slug || null) : null;
  const ctx = useMemo(() => ({
    categoryId: subCategory?.id || parentCategory?.id || null,
    categorySlug: !subCategory && !parentCategory && parentSlug && !isSearch ? parentSlug : null,
    search: searchQuery || undefined,
    sizedKind,
  }), [subCategory, parentCategory, parentSlug, isSearch, searchQuery, sizedKind]);

  // Buscador por medida: los productos filtrados aparecen al completarla (o al buscar texto).
  const isTyreMode = !!sizedKind;
  const showProducts = !isTyreMode || tyreSizeComplete(urlState.attrs) || !!urlState.q;
  // Enlaces a las otras secciones de Neumáticos que no son del tipo actual.
  const tyreExtras = isTyreMode
    ? subcategories.filter((c) => sizedKindFor('neumaticos', c.slug) !== 'tyre' && c.id !== subCategory?.id)
    : [];

  const activeFilterCount = urlState.brands.length
    + Object.entries(urlState.attrs).reduce((n, [k, v]) => n + (isTyreMode && (TYRE_KEYS as readonly string[]).includes(k) ? 0 : v.length), 0)
    + (urlState.inStock ? 1 : 0) + (urlState.minPrice != null || urlState.maxPrice != null ? 1 : 0);

  useEffect(() => {
    const bike = localStorage.getItem('tg_selected_bike');
    if (bike) setSelectedBike(bike);
    const onPop = () => setSearchParamsStr(window.location.search.replace(/^\?/, ''));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // El panel de filtros a pantalla completa bloquea el scroll de la página.
  useEffect(() => {
    document.body.style.overflow = filtersOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [filtersOpen]);

  // Productos y facetas con los mismos parámetros. La primera carga viene del servidor.
  const isFirstLoad = useRef(true);
  useEffect(() => {
    if (isFirstLoad.current) {
      isFirstLoad.current = false;
      if (initialProducts) return;
    }
    if (!showProducts) return;
    const ctrl = new AbortController();
    (async () => {
      setIsLoading(true);
      try {
        const [res, filtersRes] = await Promise.all([
          fetch(`/api/catalog/products?${toApiParams(urlState, ctx)}`, { signal: ctrl.signal }),
          fetch(`/api/catalog/filters?${toApiParams(urlState, ctx, true)}`, { signal: ctrl.signal }),
        ]);
        if (filtersRes.ok) setFilterOptions(await filtersRes.json());
        if (!res.ok) {
          setProducts([]); setTotal(0); setTotalPages(0);
          return;
        }
        const data = await res.json();
        setProducts(Array.isArray(data) ? data : []);
        setTotal(Number(res.headers.get('X-WP-Total') || 0));
        setRefs(Number(res.headers.get('X-Total-Refs') || res.headers.get('X-WP-Total') || 0));
        setTotalPages(Number(res.headers.get('X-WP-TotalPages') || 0));
        setLoadedPage(urlState.page);
        setIsFuzzy(res.headers.get('X-Search-Fuzzy') === '1');
        const corr = res.headers.get('X-Search-Corrected');
        setCorrectedQuery(corr ? decodeURIComponent(corr) : null);
        const veh = res.headers.get('X-Search-Vehicle');
        const cat = res.headers.get('X-Search-Category');
        setUnderstood({
          vehicle: veh ? decodeURIComponent(veh) : null,
          relaxed: res.headers.get('X-Search-Relaxed') === '1',
          category: cat ? decodeURIComponent(cat) : null,
        });
      } catch (e) {
        if ((e as Error)?.name !== 'AbortError') console.warn('[CATALOG] Error cargando productos:', (e as Error)?.message);
      } finally {
        setIsLoading(false);
      }
    })();
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [segments.join('/'), searchParamsStr]);

  const basePath = segments.length ? `/universales/${segments.join('/')}` : '/universales';

  const buildPageHref = (targetPage: number): string => {
    const p = new URLSearchParams(searchParamsStr);
    if (targetPage <= 1) p.delete('page');
    else p.set('page', String(targetPage));
    const qs = p.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  const pushUrl = (params: URLSearchParams, scroll = true) => {
    const qs = params.toString();
    setSearchParamsStr(qs);
    window.history.pushState({}, '', qs ? `${basePath}?${qs}` : basePath);
    if (scroll) window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const applyFilters = (updates: Partial<CatalogUrlState>) => {
    const next = { ...urlState, ...updates };
    const p = new URLSearchParams(searchParamsStr);
    const put = (k: string, v: string | null) => (v ? p.set(k, v) : p.delete(k));
    put('brands', next.brands.length ? next.brands.join(',') : null);
    put('minPrice', next.minPrice != null ? String(next.minPrice) : null);
    put('maxPrice', next.maxPrice != null ? String(next.maxPrice) : null);
    put('inStock', next.inStock ? '1' : null);
    put('attrs', attrsToParam(next.attrs));
    put('q', next.q || null);
    p.delete('page');
    pushUrl(p, !filtersOpen);
  };

  const setSort = (sort: CatalogSort) => {
    const p = new URLSearchParams(searchParamsStr);
    if (sort === 'relevance') p.delete('sort'); else p.set('sort', sort);
    p.delete('page');
    pushUrl(p);
  };

  const setPage = (page: number) => {
    const p = new URLSearchParams(searchParamsStr);
    if (page <= 1) p.delete('page'); else p.set('page', String(page));
    pushUrl(p);
  };

  const onPageLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, targetPage: number) => {
    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
      e.preventDefault();
      setPage(targetPage);
    }
  };

  const clearFilters = () => applyFilters({ brands: [], minPrice: null, maxPrice: null, inStock: false, attrs: {} });

  // Móvil: "Ver más" añade la página siguiente sin perder lo ya visto.
  const loadMore = async () => {
    if (isLoadingMore) return;
    setIsLoadingMore(true);
    try {
      const res = await fetch(`/api/catalog/products?${toApiParams({ ...urlState, page: loadedPage + 1 }, ctx)}`);
      if (res.ok) {
        const data: Product[] = await res.json();
        setProducts((prev) => [...prev, ...data.filter((p) => !prev.some((x) => x.id === p.id))]);
        setLoadedPage((n) => n + 1);
      }
    } finally {
      setIsLoadingMore(false);
    }
  };

  const handleSearch = (query: string) => {
    if (parentCategory && !isSearch) applyFilters({ q: query.trim() });
    else window.location.href = query ? `/universales/buscar/${encodeURIComponent(query)}` : '/universales';
  };

  const title = isSearch
    ? `“${searchQuery}”`
    : tc(subCategory?.name || parentCategory?.name || '') || t('Catálogo de recambios y accesorios');

  const removableChips: { key: string; label: string; remove: () => void }[] = [
    ...urlState.brands.map((b) => ({ key: `b:${b}`, label: b, remove: () => applyFilters({ brands: urlState.brands.filter((x) => x !== b) }) })),
    ...Object.entries(urlState.attrs).filter(([k]) => !(isTyreMode && (TYRE_KEYS as readonly string[]).includes(k))).flatMap(([k, vals]) => vals.map((v) => ({
      key: `a:${k}:${v}`, label: `${k}: ${v}`, remove: () => applyFilters({ attrs: { ...urlState.attrs, [k]: vals.filter((x) => x !== v) } }),
    }))),
    ...(urlState.minPrice != null || urlState.maxPrice != null
      ? [{ key: 'price', label: `${urlState.minPrice ?? 0}–${urlState.maxPrice ?? '∞'} €`, remove: () => applyFilters({ minPrice: null, maxPrice: null }) }] : []),
    ...(urlState.inStock ? [{ key: 'stock', label: t('Con stock'), remove: () => applyFilters({ inStock: false }) }] : []),
  ];

  const filtersPanel = (
    <CatalogFilters key={searchParamsStr} options={filterOptions} state={urlState} onChange={applyFilters} onClear={clearFilters} />
  );

  const pageItems = useMemo(
    () => getPaginationWindow(urlState.page, Math.max(1, totalPages)),
    [urlState.page, totalPages],
  );

  return (
    <div className="bg-background text-foreground flex flex-col font-sans min-h-screen">
      <Header
        selectedBike={selectedBike}
        onOpenBikeSelector={() => { window.location.href = '/?openSelector=true'; }}
        onCartClick={() => { window.location.href = '/?tab=cart'; }}
        onTabChange={(tab) => { window.location.href = `/?tab=${tab}`; }}
      />

      <main className="flex-1 pb-10">
        <div className="max-w-[1400px] mx-auto px-4 pt-4 md:pt-6 flex flex-col gap-4">
          <SearchBar onSearch={handleSearch} isLoading={isLoading} initialValue={searchQuery || urlState.q} placeholder={t('¿Qué buscas? Ej.: casco, pastillas Brembo…')} />

          {/* Migas + título */}
          <div className="flex flex-col gap-1">
            <nav aria-label={t('Ruta')} className="flex items-center gap-1.5 text-[11px] text-text-muted">
              <Link href="/" className="hover:text-foreground">{t('Inicio')}</Link>
              <span aria-hidden="true">›</span>
              {(parentCategory || isSearch) ? (
                <Link href="/universales" className="hover:text-foreground">{t('Catálogo')}</Link>
              ) : (
                <span className="text-foreground font-medium">{t('Catálogo')}</span>
              )}
              {parentCategory && (
                <>
                  <span aria-hidden="true">›</span>
                  {subCategory ? (
                    <Link href={`/universales/${parentCategory.slug}`} className="hover:text-foreground">{tc(parentCategory.name)}</Link>
                  ) : (
                    <span className="text-foreground font-medium">{tc(parentCategory.name)}</span>
                  )}
                </>
              )}
              {subCategory && (
                <>
                  <span aria-hidden="true">›</span>
                  <span className="text-foreground font-medium">{tc(subCategory.name)}</span>
                </>
              )}
            </nav>
            <div className="flex items-baseline justify-between gap-3">
              <h1 className="text-xl md:text-2xl font-semibold leading-tight">
                {isSearch ? <>{t('Resultados para')} <span className="text-accent-text">{title}</span></> : title}
                {!isSearch && urlState.page > 1 && (
                  <span className="text-sm font-normal text-text-muted ml-2">· {t('Página {n}', { n: urlState.page })}</span>
                )}
              </h1>
              {/* Cada tarjeta es un modelo; sus tallas y colores son referencias. */}
              {showProducts && <span className="text-xs text-text-muted shrink-0 text-right leading-tight">
                {total !== 1 ? t('{n} modelos', { n: total.toLocaleString('es-ES') }) : t('{n} modelo', { n: total.toLocaleString('es-ES') })}
                {refs > total && <><br />{t('{n} referencias', { n: refs.toLocaleString('es-ES') })}</>}
              </span>}
            </div>
          </div>

          {/* Navegación por categorías: carrusel en móvil, rejilla compacta en escritorio */}
          {!parentCategory && !isSearch && (
            <div className="-mx-4 px-4 flex md:grid md:grid-cols-6 lg:grid-cols-8 gap-2 overflow-x-auto no-scrollbar snap-x md:mx-0 md:px-0">
              {mainCategories.map((cat) => {
                const Icon = CATEGORY_HD_ICONS[cat.id]?.icon || IconHerramientas;
                return (
                  <Link
                    key={cat.id}
                    href={`/universales/${cat.slug}`}
                    className="snap-start shrink-0 w-[84px] md:w-auto flex flex-col items-center gap-1.5 p-2 rounded-lg bg-card border border-card-border hover:border-accent text-center"
                  >
                    <span className="w-10 h-10 rounded-full bg-icon-box flex items-center justify-center">
                      <Icon className="w-6 h-6" />
                    </span>
                    <span className="text-[11px] leading-tight line-clamp-2">{tc(cat.name)}</span>
                  </Link>
                );
              })}
            </div>
          )}

          {isTyreMode && (
            <>
              <TyreFinder
                kind={sizedKind!}
                rootSlug={parentCategory!.slug}
                typeSlug={subCategory?.slug || null}
                categoryId={subCategory?.id || parentCategory!.id}
                attrs={urlState.attrs}
                queryString={searchParamsStr}
                onChange={(attrs) => applyFilters({ attrs })}
              />
              <p className="text-xs text-text-muted -mt-1">
                {t('¿Buscas otra cosa?')}{' '}
                {sizedKind !== 'tyre' && (
                  <><Link href={`/universales/${parentCategory!.slug}`} className="underline hover:text-foreground">{t('Neumáticos')}</Link>{' · '}</>
                )}
                {tyreExtras.map((c, i) => (
                  <React.Fragment key={c.id}>
                    {i > 0 && ' · '}
                    <Link href={`/universales/${parentCategory!.slug}/${c.slug}`} className="underline hover:text-foreground">{tc(c.name)}</Link>
                  </React.Fragment>
                ))}
                {sizedKind === 'tube' && (
                  <>{' · '}<Link href="/universales/buscar/fondo%20llanta" className="underline hover:text-foreground">{t('Fondos de llanta')}</Link></>
                )}
              </p>

              {/* Muestra SSR rastreable de modelos en stock antes de elegir medida */}
              {!showProducts && featuredTyreProducts.length > 0 && (
                <section aria-labelledby="tyre-featured-heading" className="mt-4">
                  <div className="flex items-baseline justify-between gap-2 mb-3">
                    <h2 id="tyre-featured-heading" className="text-sm font-mono font-bold uppercase tracking-wider text-foreground">
                      {t('Modelos destacados en stock')}
                    </h2>
                    <span className="text-xs text-text-muted">{t('Selecciona tu medida arriba para filtrar exacto')}</span>
                  </div>
                  <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                    {featuredTyreProducts.map((product, idx) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        onAddToCart={(p) => addToCart(p)}
                        onNotifyMe={setNotifyProduct}
                        priority={idx < 2}
                      />
                    ))}
                  </div>
                </section>
              )}
            </>
          )}

          {parentCategory && subcategories.length > 0 && !isTyreMode && (
            <div className="-mx-4 px-4 flex gap-2 overflow-x-auto no-scrollbar md:mx-0 md:px-0 md:flex-wrap">
              <Link href={`/universales/${parentCategory.slug}`} className={`${chip} ${!subCategory ? chipOn : chipOff}`}>{t('Todo')}</Link>
              {subcategories.map((sub) => (
                <Link
                  key={sub.id}
                  href={`/universales/${parentCategory.slug}/${sub.slug}`}
                  className={`${chip} ${subCategory?.id === sub.id ? chipOn : chipOff}`}
                >
                  {tc(sub.name)}
                </Link>
              ))}
            </div>
          )}

          {showProducts && <>
          {/* Barra de herramientas: fija en móvil al hacer scroll */}
          <div className="sticky top-[var(--header-h)] z-30 -mx-4 px-4 py-2 bg-background/95 backdrop-blur border-b border-card-border/60 flex items-center gap-2 md:static md:mx-0 md:px-0 md:border-0 md:bg-transparent">
            <button
              type="button"
              onClick={() => setFiltersOpen(true)}
              className="md:hidden flex items-center gap-1.5 px-3 py-2 rounded-md border border-card-border bg-card text-sm cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4" /> {t('Filtros')}
              {activeFilterCount > 0 && (
                <span className="ml-0.5 min-w-5 h-5 px-1 rounded-full bg-accent text-slate-950 text-[11px] font-bold flex items-center justify-center">{activeFilterCount}</span>
              )}
            </button>
            <label className="flex-1 md:flex-none md:ml-auto flex items-center gap-2 text-sm">
              <span className="sr-only md:not-sr-only text-text-muted text-xs">{t('Ordenar')}</span>
              <select
                value={urlState.sort}
                onChange={(e) => setSort(e.target.value as CatalogSort)}
                className="w-full md:w-auto px-3 py-2 rounded-md border border-card-border bg-card text-sm cursor-pointer focus:outline-none focus:border-accent"
                aria-label={t('Ordenar productos')}
              >
                {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{t(o.label)}</option>)}
              </select>
            </label>
          </div>

          {removableChips.length > 0 && (
            <div className="-mx-4 px-4 flex gap-2 overflow-x-auto no-scrollbar md:mx-0 md:px-0 md:flex-wrap">
              {removableChips.map((c) => (
                <button key={c.key} type="button" onClick={c.remove} className={`${chip} ${chipOff} flex items-center gap-1`}>
                  {c.label} <X className="w-3 h-3" aria-label={t('Quitar')} />
                </button>
              ))}
              <button type="button" onClick={clearFilters} className="shrink-0 text-xs underline text-text-muted px-1">{t('Limpiar')}</button>
            </div>
          )}

          {correctedQuery && !isLoading && products.length > 0 && (
            <p className="text-sm text-text-muted">{t('Mostrando resultados para')} <strong className="text-foreground">“{correctedQuery}”</strong></p>
          )}
          {!isLoading && products.length > 0 && understood.vehicle && (
            <p className="text-sm text-text-muted">
              {understood.relaxed
                ? <>{t('No tenemos justo lo que buscas para')} <strong className="text-foreground">{understood.vehicle}</strong>{t(': te enseñamos lo que es compatible con ella.')}</>
                : <>{t('Resultados compatibles con')} <strong className="text-foreground">{understood.vehicle}</strong>.</>}
            </p>
          )}
          {!isLoading && products.length > 0 && !understood.vehicle && understood.category && (
            <p className="text-sm text-text-muted">{t('Mostrando también productos de la categoría')} <strong className="text-foreground">{understood.category}</strong>.</p>
          )}
          {isFuzzy && !correctedQuery && !isLoading && products.length > 0 && (
            <p className="text-sm text-text-muted">{t('No hay coincidencias exactas: mostrando resultados parecidos.')}</p>
          )}

          <div className="flex gap-6">
            <aside className="hidden md:block w-60 shrink-0 self-start sticky top-4">
              {filtersPanel}
            </aside>

            <section className="flex-1 min-w-0" aria-busy={isLoading}>
              {isLoading ? (
                <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="bg-card border border-card-border rounded-md p-3 animate-pulse flex flex-col gap-2">
                      <div className="aspect-square bg-icon-box/80 rounded" />
                      <div className="h-3 bg-icon-box rounded w-1/2" />
                      <div className="h-3 bg-icon-box rounded w-3/4" />
                    </div>
                  ))}
                </div>
              ) : products.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 gap-3 border border-dashed border-card-border rounded-md text-center px-6">
                  <Wrench className="w-10 h-10 text-text-muted" />
                  <p className="text-sm text-text-muted">
                    {hasActiveFilters(urlState)
                      ? t('Ningún producto cumple todos los filtros. Prueba a quitar alguno.')
                      : t('No hemos encontrado productos. Prueba con otras palabras o con la referencia del fabricante.')}
                  </p>
                  {hasActiveFilters(urlState) && (
                    <button type="button" onClick={clearFilters} className="text-sm underline">{t('Quitar filtros')}</button>
                  )}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                    {products.map((product, idx) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        onAddToCart={(p) => addToCart(p)}
                        onNotifyMe={setNotifyProduct}
                        priority={idx < 2}
                      />
                    ))}
                  </div>

                  {/* Móvil: cargar más rápido sin perder tarjetas previas */}
                  {loadedPage < totalPages && (
                    <button
                      type="button"
                      onClick={loadMore}
                      disabled={isLoadingMore}
                      className="md:hidden mt-5 w-full py-3 rounded-md border border-card-border bg-card text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      {isLoadingMore ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                      {t('Ver más productos ({n})', { n: Math.max(0, total - products.length).toLocaleString('es-ES') })}
                    </button>
                  )}

                  {/* Paginación HTML rastreable (<a href>) visible en móvil y escritorio para Googlebot Mobile-First */}
                  {totalPages > 1 && (
                    <nav aria-label={t('Paginación del catálogo')} className="flex flex-wrap items-center justify-center gap-1.5 mt-6 md:mt-8">
                      {urlState.page > 1 ? (
                        <Link
                          href={buildPageHref(urlState.page - 1)}
                          rel="prev"
                          onClick={(e) => onPageLinkClick(e, urlState.page - 1)}
                          className="p-2 border border-card-border rounded bg-card hover:border-accent transition-colors"
                          aria-label={t('Página anterior')}
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </Link>
                      ) : (
                        <span className="p-2 border border-card-border rounded bg-card opacity-40" aria-disabled="true">
                          <ChevronLeft className="w-4 h-4" />
                        </span>
                      )}

                      {pageItems.map((item) => {
                        if (item === 'ellipsis-left' || item === 'ellipsis-right') {
                          return (
                            <span key={item} className="px-2 py-1 text-xs text-text-muted select-none" aria-hidden="true">
                              …
                            </span>
                          );
                        }
                        const isCurrent = item === urlState.page;
                        return (
                          <Link
                            key={item}
                            href={buildPageHref(item)}
                            aria-current={isCurrent ? 'page' : undefined}
                            onClick={(e) => onPageLinkClick(e, item)}
                            className={`min-w-8 h-8 px-2.5 rounded border text-xs font-mono flex items-center justify-center transition-colors ${
                              isCurrent
                                ? 'bg-accent text-slate-950 border-accent font-bold'
                                : 'bg-card text-foreground border-card-border hover:border-accent'
                            }`}
                          >
                            {item.toLocaleString('es-ES')}
                          </Link>
                        );
                      })}

                      {urlState.page < totalPages ? (
                        <Link
                          href={buildPageHref(urlState.page + 1)}
                          rel="next"
                          onClick={(e) => onPageLinkClick(e, urlState.page + 1)}
                          className="p-2 border border-card-border rounded bg-card hover:border-accent transition-colors"
                          aria-label={t('Página siguiente')}
                        >
                          <ChevronRight className="w-4 h-4" />
                        </Link>
                      ) : (
                        <span className="p-2 border border-card-border rounded bg-card opacity-40" aria-disabled="true">
                          <ChevronRight className="w-4 h-4" />
                        </span>
                      )}
                    </nav>
                  )}
                </>
              )}
            </section>
          </div>
          </>}

          {/* Directorio SEO de enlazado interno bajo el pliegue (diferido con content-visibility: auto) */}
          {!isSearch && (
            <section
              aria-labelledby="catalog-seo-directory"
              className="mt-10 pt-8 border-t border-card-border flex flex-col gap-6"
              style={{
                contentVisibility: 'auto',
                containIntrinsicSize: 'auto none auto 340px',
              }}
            >
              <div className="flex flex-col gap-1">
                <h2 id="catalog-seo-directory" className="text-sm font-mono font-bold uppercase tracking-wider text-foreground">
                  {parentCategory
                    ? t('Explora más secciones de {nombre} y del catálogo', { nombre: tc(parentCategory.name) })
                    : t('Índice completo de categorías y subcategorías para moto')}
                </h2>
                <p className="text-xs text-text-muted max-w-3xl">
                  {t('Navega directamente por nuestras familias de recambios, mantenimiento, neumáticos, escapes y equipamiento para motorista, o filtra piezas específicas para tu modelo en el')}{' '}
                  <Link href="/escapes" className="text-accent-text hover:underline font-medium">
                    {t('buscador de escapes y recambios por moto')}
                  </Link>
                  .
                </p>
              </div>

              {!parentCategory ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {categoryTree.map((root) => (
                    <div key={root.id} className="p-3.5 rounded-lg bg-card border border-card-border flex flex-col gap-2">
                      <Link
                        href={`/universales/${root.slug}`}
                        className="text-xs font-mono font-bold uppercase tracking-wide text-foreground hover:text-accent-text transition-colors"
                      >
                        {tc(root.name)}
                      </Link>
                      {root.children.length > 0 && (
                        <ul className="flex flex-wrap gap-x-2.5 gap-y-1">
                          {root.children.map((sub) => (
                            <li key={sub.id}>
                              <Link
                                href={`/universales/${root.slug}/${sub.slug}`}
                                className="text-[11px] text-text-muted hover:text-foreground hover:underline transition-colors"
                              >
                                {tc(sub.name)}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {mainCategories.map((root) => (
                    <Link
                      key={root.id}
                      href={`/universales/${root.slug}`}
                      className={`${chip} ${root.id === parentCategory.id ? chipOn : chipOff}`}
                    >
                      {tc(root.name)}
                    </Link>
                  ))}
                </div>
              )}

              {featuredBrandLinks.length > 0 && (
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-foreground">
                      {t('Fabricantes y marcas principales')}
                    </h3>
                    <Link href="/marcas" className="text-xs font-mono font-bold text-accent-text hover:underline">
                      {t('Ver todas las marcas →')}
                    </Link>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {featuredBrandLinks.map((b) => (
                      <Link
                        key={b.href}
                        href={b.href}
                        className="px-2.5 py-1 rounded border border-card-border bg-card text-xs text-foreground hover:border-accent transition-colors"
                      >
                        {b.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-foreground">
                    {t('Escapes y recambios por marca de moto')}
                  </h3>
                  <Link href="/escapes" className="text-xs font-mono font-bold text-accent-text hover:underline">
                    {t('Todos los modelos de moto →')}
                  </Link>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {POPULAR_FOOTER_BRANDS.map((m) => (
                    <Link
                      key={m.href}
                      href={m.href}
                      className="px-2.5 py-1 rounded border border-card-border bg-card text-xs text-text-muted hover:text-foreground hover:border-accent transition-colors"
                    >
                      {t('Escapes {marca}', { marca: m.name })}
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          )}
        </div>
      </main>

      <div className="pb-20 md:pb-0" />

      {/* Filtros en móvil: panel a pantalla completa con resultado en vivo */}
      {filtersOpen && (
        <div className="md:hidden fixed inset-0 z-[70] bg-background flex flex-col sheet-in" role="dialog" aria-modal="true" aria-label={t('Filtros')}>
          <div className="flex items-center justify-between px-4 py-3 border-b border-card-border">
            <h2 className="text-base font-semibold">{t('Filtros')}</h2>
            <button type="button" onClick={() => setFiltersOpen(false)} aria-label={t('Cerrar filtros')} className="p-2 -mr-2 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-4">{filtersPanel}</div>
          <div className="px-4 pt-3 border-t border-card-border" style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}>
            <button
              type="button"
              onClick={() => { setFiltersOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              className="w-full py-3 rounded-md bg-accent text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              {total !== 1 ? t('Ver {n} modelos', { n: total.toLocaleString('es-ES') }) : t('Ver {n} modelo', { n: total.toLocaleString('es-ES') })}
            </button>
          </div>
        </div>
      )}

      <BottomNav activeTab="shop" onTabChange={(tab) => { window.location.href = `/?tab=${tab}`; }} selectedBike={selectedBike} />

      <NotifyMeModal
        isOpen={!!notifyProduct}
        onClose={() => setNotifyProduct(null)}
        productName={notifyProduct?.name || ''}
        productId={notifyProduct?.id || 0}
      />
    </div>
  );
}

export default function CatalogClient(props: Props) {
  return (
    <Suspense fallback={
      <div className="flex justify-center items-center h-screen bg-background">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <CatalogContent {...props} />
    </Suspense>
  );
}
