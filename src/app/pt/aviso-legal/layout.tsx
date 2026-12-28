import type { Metadata } from 'next';
import LayoutEs from '../../aviso-legal/layout';
import { BASE_URL, idiomasAlternos } from '../../../lib/i18n/hreflang';

// Metadata en portugués de Portugal; el resto del layout es el de la versión española.
export const metadata: Metadata = {
  title: 'Aviso legal — Escapes y Más',
  description: 'Dados do titular da Escapes y Más e condições de utilização do site.',
  alternates: { canonical: `${BASE_URL}/pt/aviso-legal`, languages: idiomasAlternos('/aviso-legal', '/pt/aviso-legal') },
};

export default LayoutEs;
