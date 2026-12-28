import type { Metadata } from 'next';
import Home from '../HomeClient';
import { BASE_URL, idiomasAlternos } from '../../lib/i18n/hreflang';

// Versión portuguesa de la portada (ver `app/page.tsx`).
const titulo = 'Escapes e Mais — Escapes de Mota de Alto Desempenho';
const descripcion = 'Encontre escapes homologados e de competição e peças de substituição para a sua mota, com compatibilidade por modelo e ano.';

export const metadata: Metadata = {
  title: titulo,
  description: descripcion,
  alternates: { canonical: `${BASE_URL}/pt`, languages: idiomasAlternos('/', '/pt') },
  openGraph: { type: 'website', title: titulo, description: descripcion, url: `${BASE_URL}/pt`, siteName: 'Escapes e Mais', locale: 'pt_PT' },
};

export default function HomePagePt() {
  return <Home />;
}
