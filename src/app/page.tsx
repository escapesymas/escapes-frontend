import { idiomasAlternos } from '../lib/i18n/hreflang';
import type { Metadata } from 'next';
import ReyesMagos2027Landing from '../components/ReyesMagos2027Landing';

// Portada temporal de Reyes Magos 2027.
// Para restaurar la tienda normal, copiar `src/app/_archive/page-home-original.tsx.bak`.
export const metadata: Metadata = {
  title: '¡Felices Reyes Magos 2027! · Escapes y Más',
  description: 'La noche más mágica sobre dos ruedas. Gracias por acompañarnos en cada kilómetro.',
  alternates: { canonical: '/', languages: idiomasAlternos('/', '/pt') },
  openGraph: {
    type: 'website',
    title: '¡Felices Reyes Magos 2027! · Escapes y Más',
    description: 'La noche más mágica sobre dos ruedas. Gracias por acompañarnos en cada kilómetro.',
    url: 'https://escapesymas.com',
    siteName: 'Escapes y Más',
    locale: 'es_ES',
    images: [
      { url: 'https://escapesymas.com/reyes-magos-rally.jpg', width: 1200, height: 675, alt: 'Este año los Reyes Magos vienen en moto · Escapes y Más' },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: '¡Felices Reyes Magos 2027! · Escapes y Más',
    description: 'Este año los Reyes Magos vienen en moto. Gracias por acompañarnos en cada kilómetro.',
    images: ['https://escapesymas.com/reyes-magos-rally.jpg'],
  },
};

export default function HomePage() {
  return <ReyesMagos2027Landing />;
}
