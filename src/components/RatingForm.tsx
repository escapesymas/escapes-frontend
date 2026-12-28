'use client';

import React from 'react';
import { useT } from '../lib/i18n';

/**
 * Valoración de la atención (19/12/2026).
 *
 * - Al llegar **no hay ninguna estrella marcada**: hay que elegir una nota para
 *   poder enviar el formulario.
 * - La escala es de **0 a 5**: el «0» es la peor nota y se marca como una opción
 *   más (a la izquierda de las estrellas), no como «sin elegir».
 */

interface RatingFormProps {
  /** Pregunta principal («¿Qué tal te hemos atendido?»). */
  title: string;
  /** A quién se valora («Al asistente de la web», «A Uri»…). */
  subtitle?: string;
  /** Nota elegida o null si todavía no ha elegido. */
  rating: number | null;
  comment: string;
  onChangeRating: (rating: number) => void;
  onChangeComment: (comment: string) => void;
  onSubmit: () => void;
  busy?: boolean;
  error?: string | null;
}

export default function RatingForm({
  title, subtitle, rating, comment, onChangeRating, onChangeComment, onSubmit, busy, error,
}: RatingFormProps) {
  const t = useT();
  return (
    <div className="text-xs bg-card border border-card-border rounded-xl p-3 space-y-2 text-center">
      <p className="text-foreground font-bold">{t(title)}</p>
      {subtitle && <p className="text-muted-foreground">{t(subtitle)}</p>}

      <div className="flex justify-center items-center gap-1" role="radiogroup" aria-label={t(title)}>
        {/* 0 estrellas: la peor nota (la escala va de 0 a 5). */}
        <button
          type="button"
          onClick={() => onChangeRating(0)}
          aria-label={t('Ninguna estrella (0)')}
          aria-pressed={rating === 0}
          title={t('Ninguna estrella (0)')}
          className={`text-[11px] font-mono font-bold px-2 py-1 rounded-md border transition-colors ${
            rating === 0
              ? 'bg-accent text-accent-foreground border-accent'
              : 'bg-background text-muted-foreground border-card-border hover:text-foreground'
          }`}
        >
          0
        </button>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChangeRating(n)}
            aria-label={t(n === 1 ? '1 estrella' : '{n} estrellas', { n })}
            aria-pressed={rating !== null && n <= rating}
            className={`text-2xl leading-none transition-colors ${
              rating !== null && n <= rating ? 'text-accent' : 'text-muted-foreground/40 hover:text-muted-foreground'
            }`}
          >
            ★
          </button>
        ))}
      </div>

      {rating !== null && (
        <>
          <textarea
            value={comment}
            onChange={(e) => onChangeComment(e.target.value)}
            rows={2}
            maxLength={500}
            placeholder={t('Cuéntanos algo más (opcional)')}
            className="w-full px-2 py-1.5 text-xs bg-background border border-card-border rounded-lg resize-none"
          />
          <button
            type="button"
            onClick={onSubmit}
            disabled={busy}
            className="px-3 py-1.5 rounded-lg bg-accent text-accent-foreground font-mono uppercase font-bold text-[10px] disabled:opacity-60"
          >
            {busy ? t('Enviando…') : t('Enviar valoración')}
          </button>
        </>
      )}

      {error && <p className="text-red-500">{t(error)}</p>}
    </div>
  );
}
