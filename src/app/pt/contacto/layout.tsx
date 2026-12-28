import type { Metadata } from 'next';
import LayoutEs from '../../contacto/layout';
import { BASE_URL, idiomasAlternos } from '../../../lib/i18n/hreflang';

// Metadata en portugués de Portugal; el resto del layout es el de la versión española.
export const metadata: Metadata = {
  title: 'Contacto — Escapes e Mais',
  description: 'Escreva-nos para tirar dúvidas de compatibilidade, sobre o estado de uma encomenda, garantias ou devoluções. Respondemos por email.',
  alternates: { canonical: `${BASE_URL}/pt/contacto`, languages: idiomasAlternos('/contacto', '/pt/contacto') },
};

export default LayoutEs;
