'use client';
import { useIdioma } from '../../lib/i18n';

import { useMemo, useState } from 'react';
import Link from '../../lib/i18n/Link';
import { CompatRow } from './compat';
import { resolveKnownBrandSlug, slugifyMoto } from '../../lib/motoSeo';

interface Props {
  rows: CompatRow[];
  /** Páginas de modelo que existen («marca/modelo», desde el servidor): solo se enlaza si está aquí. */
  motoPages?: string[];
}

const PAGE = 12;
/** Filas que van ya en el HTML (ocultas tras «Ver más») para que Google siga sus enlaces; más engordaría el móvil. */
const EN_HTML = 48;

/**
 * Compatibilidades agrupadas por marca + modelo con sus años en una línea
 * (en lugar de una tabla de 5 columnas con scroll lateral en móvil).
 */
export default function CompatibilityList({ rows, motoPages }: Props) {
  const { t } = useIdioma();
  const [query, setQuery] = useState('');
  const [visible, setVisible] = useState(PAGE);
  const paginas = useMemo(() => new Set(motoPages ?? []), [motoPages]);

  const groups = useMemo(() => {
    const q = query.toLowerCase().trim();
    const map = new Map<string, { brand: string; model: string; cc: string; years: Set<string> }>();
    for (const r of rows) {
      const hay = `${r.brand} ${r.model} ${r.year} ${r.cc}`.toLowerCase();
      if (q && !q.split(/\s+/).every((t) => hay.includes(t))) continue;
      const key = `${r.brand}|${r.model}|${r.cc}`;
      const g = map.get(key) || { brand: r.brand, model: r.model, cc: r.cc, years: new Set<string>() };
      if (r.year) g.years.add(r.year);
      map.set(key, g);
    }
    return [...map.values()].sort((a, b) => a.brand.localeCompare(b.brand) || a.model.localeCompare(b.model));
  }, [rows, query]);

  const yearRange = (years: Set<string>) => {
    const ys = [...years].map(Number).filter(Boolean).sort((a, b) => a - b);
    if (!ys.length) return '';
    // Años consecutivos como rango: 2008-2012, 2015
    const parts: string[] = [];
    let start = ys[0];
    let prev = ys[0];
    for (const y of ys.slice(1).concat(Number.NaN)) {
      if (y === prev + 1) { prev = y; continue; }
      parts.push(start === prev ? String(start) : `${start}-${prev}`);
      start = y;
      prev = y;
    }
    return parts.join(', ');
  };

  return (
    <div className="flex flex-col gap-3">
      <input
        type="search"
        value={query}
        onChange={(e) => { setQuery(e.target.value); setVisible(PAGE); }}
        placeholder={t('Busca tu moto (marca, modelo o año)')}
        aria-label={t('Buscar moto compatible')}
        className="w-full px-3 py-2 bg-select-bg border border-card-border rounded text-sm placeholder:text-text-muted text-foreground focus:outline-none focus:border-accent/60"
      />
      {groups.length === 0 ? (
        <p className="text-xs text-text-muted py-2">{t('Ningún vehículo coincide con la búsqueda.')}</p>
      ) : (
        <ul className="divide-y divide-card-border border border-card-border rounded">
          {groups.slice(0, Math.max(visible, EN_HTML)).map((g, i) => {
            const brandSlug = resolveKnownBrandSlug(g.brand);
            const modelSlug = brandSlug && g.model ? slugifyMoto(g.model) : null;
            // Solo se enlaza la página de modelo si existe (evita 404 en Google).
            const tienePagina = !!brandSlug && !!modelSlug && paginas.has(`${brandSlug}/${modelSlug}`);
            return (
              <li key={`${g.brand}|${g.model}|${g.cc}`} className={`px-3 py-2 items-baseline justify-between gap-3 ${i < visible ? 'flex' : 'hidden'}`}>
                <span className="text-sm text-foreground">
                  {brandSlug ? (
                    <Link
                      href={`/escapes/${brandSlug}`}
                      className="font-semibold hover:text-accent-text hover:underline transition-colors"
                    >
                      {g.brand}
                    </Link>
                  ) : (
                    <span className="font-semibold">{g.brand}</span>
                  )}{' '}
                  {tienePagina ? (
                    <Link
                      href={`/escapes/${brandSlug}/${modelSlug}`}
                      className="text-foreground hover:text-accent-text hover:underline transition-colors"
                    >
                      {g.model}
                    </Link>
                  ) : (
                    <span>{g.model}</span>
                  )}
                  {g.cc && <span className="text-text-muted text-xs"> {t('· {cc} cc', { cc: g.cc })}</span>}
                </span>
                <span className="text-xs font-mono text-text-muted text-right shrink-0">{yearRange(g.years)}</span>
              </li>
            );
          })}
        </ul>
      )}
      {groups.length > visible && (
        <button
          type="button"
          onClick={() => setVisible((v) => v + PAGE * 2)}
          className="self-center px-4 py-2 text-xs font-mono font-bold uppercase border border-card-border rounded hover:border-accent cursor-pointer"
        >
          {t('Ver más ({n})', { n: groups.length - visible })}
        </button>
      )}
    </div>
  );
}
