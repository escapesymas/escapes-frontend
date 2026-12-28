'use client';

import React from 'react';
import { useIdioma } from '../lib/i18n';

export default function CheckoutSkeleton() {
  const { t } = useIdioma();
  return (
    <div className="flex flex-col justify-center items-center py-32 space-y-4">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent" />
      <p className="text-text-muted font-mono text-xs uppercase tracking-wider animate-pulse">
        {t('Conectando con pasarela bancaria segura...')}
      </p>
    </div>
  );
}
