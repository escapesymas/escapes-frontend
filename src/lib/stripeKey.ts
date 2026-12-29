import { IS_STAGING } from './appEnv';

/**
 * Clave publicable de Stripe: sale siempre del servidor, que la manda con cada intento de pago
 * (`create-payment-intent`). La tienda no usa ninguna de su build (la
 * NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY de Coolify se quedó antigua y Stripe la rechazaba, 29/12/2026).
 * Auditoría 2026-08-15, punto 41: tampoco va ninguna escrita en el código.
 */
export const getStripeKey = (serverKey?: string): string | null => {
  if (!serverKey || typeof serverKey !== 'string' || !serverKey.startsWith('pk_')) return null;
  // Entorno de pruebas: nunca se admite una clave publicable en vivo (pk_live_).
  if (IS_STAGING && serverKey.startsWith('pk_live_')) {
    console.error('[STRIPE] Entorno de pruebas con una clave de Stripe en vivo: bloqueada.');
    return null;
  }
  return serverKey;
};
