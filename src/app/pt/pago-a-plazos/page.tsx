import type { Metadata } from 'next';
import PagoAPlazosEs from '../../pago-a-plazos/page';
import { BASE_URL, idiomasAlternos } from '../../../lib/i18n/hreflang';

export const metadata: Metadata = {
  title: 'Pague em 3 prestações sem juros com a Klarna — Escapes e Mais',
  description:
    'Pague a sua compra de escapes e peças de mota em 3 prestações sem juros com a Klarna. Como funciona, para quem é e quanto pode diferir.',
  alternates: { canonical: `${BASE_URL}/pt/pago-a-plazos`, languages: idiomasAlternos('/pago-a-plazos', '/pt/pago-a-plazos') },
};

export default PagoAPlazosEs;
