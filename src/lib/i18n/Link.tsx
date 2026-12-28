'use client';

// Sustituto de `next/link`: en las páginas /pt mantiene a quien navega (y a Google) en la versión portuguesa.
import NextLink from 'next/link';
import { usePathname } from 'next/navigation';
import type { ComponentProps } from 'react';
import { esRutaPt, rutaPt } from './rutas';

export default function Link({ href, ...props }: ComponentProps<typeof NextLink>) {
  const ruta = usePathname() || '/';
  const destino = esRutaPt(ruta) && typeof href === 'string' ? rutaPt(href) : href;
  return <NextLink href={destino} {...props} />;
}
