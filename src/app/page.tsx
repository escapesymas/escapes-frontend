import { idiomasAlternos } from '../lib/i18n/hreflang';
import type { Metadata } from 'next';
import NewYear2027Landing from '../components/NewYear2027Landing';

// Portada temporal de Año Nuevo 2027 (marketing pasivo).
// Para restaurar la tienda normal, volver a renderizar <Home /> de './HomeClient'.
export const metadata: Metadata = {
  title: '¡Feliz Año Nuevo 2027! · Escapes y Más',
  description: 'Gracias por rodar con nosotros en 2026. Os deseamos un 2027 lleno de curvas, buen sonido y rutas inolvidables.',
  alternates: { canonical: '/', languages: idiomasAlternos('/', '/pt') },
};

export default function HomePage() {
  return <NewYear2027Landing />;
}
