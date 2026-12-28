import type { Metadata } from 'next';
import LayoutEs from '../../terminos/layout';
import { BASE_URL, idiomasAlternos } from '../../../lib/i18n/hreflang';

// Metadata en portugués de Portugal; el resto del layout es el de la versión española.
export const metadata: Metadata = {
  title: 'Termos e condições — Escapes e Mais',
  description: 'Condições de compra na Escapes e Mais: preços, portes, pagamentos e devoluções.',
  alternates: { canonical: `${BASE_URL}/pt/terminos`, languages: idiomasAlternos('/terminos', '/pt/terminos') },
};

export default LayoutEs;
