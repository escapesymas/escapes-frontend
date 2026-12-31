import type { Metadata } from 'next';
import NewYear2027Landing from '../../components/NewYear2027Landing';
import { BASE_URL, idiomasAlternos } from '../../lib/i18n/hreflang';

// Portada temporal de Ano Novo 2027 em português.
// Para restaurar a loja normal, copiar `src/app/_archive/page-home-pt-original.tsx.bak`.
const titulo = 'Feliz Ano Novo 2027! · Escapes y Más';
const descripcion = 'Obrigado por rodar connosco em 2026. Desejamos um 2027 cheio de curvas, bom som e estradas inesquecíveis.';

export const metadata: Metadata = {
  title: titulo,
  description: descripcion,
  alternates: { canonical: `${BASE_URL}/pt`, languages: idiomasAlternos('/', '/pt') },
  openGraph: {
    type: 'website',
    title: titulo,
    description: descripcion,
    url: `${BASE_URL}/pt`,
    siteName: 'Escapes y Más',
    locale: 'pt_PT',
    images: [
      { url: `${BASE_URL}/og-2027-pt.png`, width: 1200, height: 630, alt: titulo },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: titulo,
    description: descripcion,
    images: [`${BASE_URL}/og-2027-pt.png`],
  },
};

export default function HomePagePt() {
  return <NewYear2027Landing locale="pt" />;
}
