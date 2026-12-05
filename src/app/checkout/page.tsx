import CartView from '../../components/CartView';
import KlarnaStrip from '../../components/KlarnaStrip';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Checkout — Escapes y Más',
  description: 'Finaliza tu compra de escapes de moto y recambios.',
  robots: { index: false, follow: false },
  alternates: { canonical: 'https://escapesymas.com/checkout' },
};

export default function CheckoutPage() {
  return (
    <>
      {/* Esta página no monta la cabecera, así que la barra de Klarna va aquí (5/12/2026). */}
      <KlarnaStrip />
      <div className="py-4 md:py-8">
        <CartView initialStep="checkout" />
      </div>
    </>
  );
}
