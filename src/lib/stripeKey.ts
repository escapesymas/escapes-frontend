import { IS_STAGING } from './appEnv';

/**
 * Clave publicable de Stripe (auditoría 2026-08-15, punto 41: una pk_live_ estaba
 * en el código). La clave sale del servidor o de NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
 * en el build; si falta se avisa en consola y se devuelve null, nunca se cae a
 * una clave de prueba sin que se note.
 */
export const getStripeKey = (overrideKey?: string): string | null => {
  // Entorno de pruebas: nunca se admite una clave publicable en vivo (pk_live_), venga de donde venga.
  if (IS_STAGING && ((overrideKey || '').startsWith('pk_live_') || (process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '').startsWith('pk_live_'))) {
    console.error('[STRIPE] Entorno de pruebas con una clave de Stripe en vivo: bloqueada.');
    return null;
  }
  if (overrideKey && typeof overrideKey === 'string' && overrideKey.startsWith('pk_')) {
    return overrideKey;
  }
  const envKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_STRIPE_TEST_PUBLISHABLE_KEY;
  if (!envKey || !envKey.startsWith('pk_')) {
    if (typeof window !== 'undefined') {
      console.error('[STRIPE] Falta NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY. Configúrala en el build.');
    }
    return null;
  }
  return envKey;
};
