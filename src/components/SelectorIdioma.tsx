'use client';

import { useIdioma, useT, type Idioma } from '../lib/i18n';

/**
 * Selector de idioma «ES | PT». Cambia toda la tienda al momento; la elección
 * la guarda el proveedor de idioma (localStorage).
 */
export default function SelectorIdioma({ className = '' }: { className?: string }) {
  const { idioma, setIdioma } = useIdioma();
  const t = useT();

  const opciones: { id: Idioma; etiqueta: string; titulo: string }[] = [
    { id: 'es', etiqueta: 'ES', titulo: t('Ver la tienda en español') },
    { id: 'pt', etiqueta: 'PT', titulo: t('Ver la tienda en portugués') },
  ];

  return (
    <div
      role="group"
      aria-label={t('Idioma')}
      className={`inline-flex items-center gap-1 font-mono text-[10px] font-bold ${className}`}
    >
      {opciones.map((o, i) => {
        const activo = idioma === o.id;
        return (
          <span key={o.id} className="inline-flex items-center gap-1">
            {i > 0 && <span aria-hidden="true" className="text-text-muted">|</span>}
            <button
              type="button"
              aria-pressed={activo}
              title={o.titulo}
              onClick={() => setIdioma(o.id)}
              className={`px-0.5 bg-transparent border-0 cursor-pointer transition-colors ${
                activo ? 'text-accent' : 'text-text-muted hover:text-foreground'
              }`}
            >
              {o.etiqueta}
            </button>
          </span>
        );
      })}
    </div>
  );
}
