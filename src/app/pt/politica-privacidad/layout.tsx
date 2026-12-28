import type { Metadata } from 'next';
import LayoutEs from '../../politica-privacidad/layout';
import { BASE_URL, idiomasAlternos } from '../../../lib/i18n/hreflang';

// Metadata en portugués de Portugal; el resto del layout es el de la versión española.
export const metadata: Metadata = {
  title: 'Política de privacidade — Escapes e Mais',
  description: 'Como a Escapes e Mais trata os seus dados pessoais e como exercer os seus direitos.',
  alternates: { canonical: `${BASE_URL}/pt/politica-privacidad`, languages: idiomasAlternos('/politica-privacidad', '/pt/politica-privacidad') },
};

export default LayoutEs;
