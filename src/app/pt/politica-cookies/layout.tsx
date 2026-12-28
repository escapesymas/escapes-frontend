import type { Metadata } from 'next';
import LayoutEs from '../../politica-cookies/layout';
import { BASE_URL, idiomasAlternos } from '../../../lib/i18n/hreflang';

// Metadata en portugués de Portugal; el resto del layout es el de la versión española.
export const metadata: Metadata = {
  title: 'Política de cookies — Escapes e Mais',
  description: 'Que cookies utiliza a Escapes e Mais e como as gerir.',
  alternates: { canonical: `${BASE_URL}/pt/politica-cookies`, languages: idiomasAlternos('/politica-cookies', '/pt/politica-cookies') },
};

export default LayoutEs;
