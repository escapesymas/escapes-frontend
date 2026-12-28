import type { Metadata } from 'next';
import LayoutEs from '../../devoluciones/layout';
import { BASE_URL, idiomasAlternos } from '../../../lib/i18n/hreflang';

// Metadata en portugués de Portugal; el resto del layout es el de la versión española.
export const metadata: Metadata = {
  title: 'Devoluções e garantia — Escapes e Mais',
  description: 'Como devolver uma encomenda na Escapes e Mais: prazo de 14 dias, condições e garantia dos produtos.',
  alternates: { canonical: `${BASE_URL}/pt/devoluciones`, languages: idiomasAlternos('/devoluciones', '/pt/devoluciones') },
};

export default LayoutEs;
