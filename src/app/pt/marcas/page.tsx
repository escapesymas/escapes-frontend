import type { Metadata } from 'next';
import { BASE_URL, idiomasAlternos } from '../../../lib/i18n/hreflang';

// Misma configuración de caché que la versión española (marcas/page.tsx).
export const revalidate = 1800;

export { default } from '../../marcas/page';

const titulo = 'Marcas de Escapes, Peças e Equipamento de Mota — Catálogo | Escapes e Mais';
const descripcion =
  'Diretório completo de mais de 200 fabricantes de escapes, travões, kits de transmissão, capacetes e pneus de mota: IXIL, Yasuni, Tecnigas, Yoshimura, Brembo, Arai, AFAM e Michelin.';

export const metadata: Metadata = {
  title: titulo,
  description: descripcion,
  alternates: {
    canonical: `${BASE_URL}/pt/marcas`,
    languages: idiomasAlternos('/marcas', '/pt/marcas'),
  },
  openGraph: {
    title: 'Marcas de Escapes, Peças e Equipamento de Mota | Escapes e Mais',
    description:
      'Explore mais de 200 fabricantes de escapes, peças e acessórios de mota com stock em tempo real, garantia de 3 anos e portes grátis a partir de 200 €.',
    url: `${BASE_URL}/pt/marcas`,
    type: 'website',
    locale: 'pt_PT',
  },
};
