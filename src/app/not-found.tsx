'use client';

import Header from '../components/Header';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { trackEvent as trackUmami } from '../lib/umami';
import { useT } from '../lib/i18n';

export default function NotFound() {
  const t = useT();
  const router = useRouter();
  // Enlaces rotos (de Google, redes o campañas antiguas): para redirigirlos.
  useEffect(() => {
    trackUmami('not_found', { path: window.location.pathname.slice(0, 200), referrer: document.referrer.slice(0, 200) });
  }, []);
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header
        selectedBike=""
        onOpenBikeSelector={() => router.push('/?openSelector=true')}
        onCartClick={() => router.push('/?tab=cart')}
        onTabChange={(tab: string) => router.push(`/?tab=${tab}`)}
      />
      <main id="main-content" className="flex-grow max-w-2xl mx-auto px-4 py-16 w-full text-center">
        <div className="flex flex-col items-center gap-6">
          <p className="font-mono text-[10px] uppercase tracking-wider text-accent-text">
            {t('Error 404')}
          </p>
          <h1 className="font-mono text-4xl md:text-5xl font-bold uppercase text-foreground">
            {t('Página no encontrada')}
          </h1>
          <p className="text-sm text-text-muted max-w-md leading-relaxed">
            {t('El enlace que has seguido puede estar roto, o la página ha sido movida.')}
            {t('Vuelve a la tienda para seguir buscando lo que necesitas.')}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 mt-2">
            <button
              onClick={() => router.push('/')}
              className="px-6 py-3 bg-accent text-slate-950 rounded font-mono text-xs font-bold uppercase tracking-wider hover:bg-accent-hover transition-all cursor-pointer"
            >
              {t('Ir a la tienda')}
            </button>
            <button
              onClick={() => router.push('/universales')}
              className="px-6 py-3 border border-card-border bg-card text-foreground rounded font-mono text-xs font-bold uppercase tracking-wider hover:bg-icon-box/40 transition-all cursor-pointer"
            >
              {t('Explorar catálogo')}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
