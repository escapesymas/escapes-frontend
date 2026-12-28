import type { Metadata } from 'next';
import { BASE_URL, idiomasAlternos } from '../../../lib/i18n/hreflang';

// Misma configuración de caché que la versión española (escapes/page.tsx).
export const revalidate = 1800;

export { default } from '../../escapes/page';

const titulo = 'Escapes por Marca e Modelo de Mota — Homologados e Racing | Escapes e Mais';
const descripcion =
  'Encontre escapes completos, silenciosos homologados e de competição, coletores e peças de substituição verificadas para a marca, o modelo e o ano da sua mota. Portes grátis a partir de 200 €.';

export const metadata: Metadata = {
  title: titulo,
  description: descripcion,
  alternates: {
    canonical: `${BASE_URL}/pt/escapes`,
    languages: idiomasAlternos('/escapes', '/pt/escapes'),
  },
  openGraph: {
    title: 'Escapes e Peças de Substituição por Marca e Modelo de Mota | Escapes e Mais',
    description:
      'Procure a sua mota por marca, modelo e ano: escapes IXIL, Yasuni, Tecnigas, Fresco, Yoshimura e mais de 65.000 peças compatíveis em stock.',
    url: `${BASE_URL}/pt/escapes`,
    type: 'website',
    locale: 'pt_PT',
  },
};
