'use client';

/**
 * Pago de un pedido pendiente desde «Mis pedidos» (25/12/2026).
 *
 * Antes el perfil no dejaba pagar un pedido pendiente: había que volver a
 * comprar desde el carrito (pedido nuevo, y si quedaba una unidad, se perdía).
 * Aquí se pide la pasarela para ESE pedido (el servidor cobra el importe
 * guardado del pedido, nunca el que le pase el cliente) y se confirma igual
 * que en el carrito.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { Elements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { AlertCircle, Loader2, ShieldCheck, X } from 'lucide-react';
import StripePaymentForm from './StripePaymentForm';
import { apiRequest, formatOrderNumber } from '../lib/constants';
import { getStripeKey } from '../lib/stripeKey';
import { useT } from '../lib/i18n';

interface PayOrderModalProps {
  orderId: number;
  orderDate?: string | Date;
  total: number;
  email?: string;
  /** Líneas del pedido, para comprobar que sigue habiendo stock antes de cobrar. */
  items?: Array<{ productId: number; productName: string; quantity: number }>;
  onClose: () => void;
  onPaid: () => void;
}

export default function PayOrderModal({ orderId, orderDate, total, email, items, onClose, onPaid }: PayOrderModalProps) {
  const t = useT();
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [stripePromise, setStripePromise] = useState<ReturnType<typeof loadStripe> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [starting, setStarting] = useState(true);
  const [agotado, setAgotado] = useState<string | null>(null);

  /**
   * Un pedido pendiente no reserva nada: si el producto se ha agotado mientras
   * tanto, cobrarlo sería un problema. Se mira el stock en vivo; si el servidor
   * no contesta, se deja pagar (no se bloquea por un fallo técnico).
   */
  const comprobarStock = useCallback(async (): Promise<string | null> => {
    if (!items || items.length === 0) return null;
    try {
      const res = await fetch('/api/catalog/live-stock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: items.map((i) => i.productId) }),
      });
      if (!res.ok) return null;
      const live = ((await res.json()) as { live?: Record<string, { stock: number; inStock: boolean; restocking?: boolean }> }).live || {};
      for (const it of items) {
        const d = live[String(it.productId)];
        if (d && !d.restocking && (d.stock ?? 0) < it.quantity) {
          return t('«{producto}» se ha agotado mientras el pedido estaba pendiente. No podemos cobrarte: escríbenos y lo resolvemos.', { producto: it.productName });
        }
      }
      return null;
    } catch {
      return null;
    }
  }, [items, t]);

  const pedirPasarela = useCallback(async () => {
    setStarting(true);
    setError(null);
    setLoadError(null);
    setAgotado(null);
    setClientSecret(null);
    const sinStock = await comprobarStock();
    if (sinStock) { setAgotado(sinStock); setStarting(false); return; }
    try {
      const res = await apiRequest('/create-payment-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, amount: total, currency: 'EUR', customerEmail: email || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(t(data.error || 'No se ha podido iniciar el pago'));
      const key = getStripeKey(data.publishableKey);
      if (!key) throw new Error(t('La pasarela de pago no está configurada.'));
      const promesa = loadStripe(key);
      promesa.catch(() => setLoadError(t('No se ha podido descargar el formulario de pago.')));
      setStripePromise(promesa);
      setClientSecret(data.clientSecret);
    } catch (e) {
      setError(e instanceof Error ? e.message : t('Error de conexión'));
    } finally {
      setStarting(false);
    }
  }, [orderId, total, email, comprobarStock, t]);

  useEffect(() => { pedirPasarela(); }, [pedirPasarela]);

  const confirmar = async (paymentIntentId: string) => {
    try {
      const res = await apiRequest('/orders/finalize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: String(orderId), paymentId: paymentIntentId, status: 'processing' }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(t(data.error || 'Error al confirmar el pago en el servidor.'));
        return;
      }
      onPaid();
    } catch {
      setError(t('Error de red al confirmar el pago.'));
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pay-order-title"
        className="bg-card border border-card-border rounded-2xl shadow-2xl max-w-md w-full p-5 md:p-6 max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 mb-4 border-b border-card-border/60 pb-3">
          <h3 id="pay-order-title" className="font-mono font-bold text-foreground uppercase text-sm flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-accent" />
            {t('Pagar pedido #{numero}', { numero: formatOrderNumber(orderId, orderDate) })}
          </h3>
          <button type="button" onClick={onClose} className="text-text-muted hover:text-foreground cursor-pointer p-1" aria-label={t('Cerrar')}>
            <X className="w-5 h-5" />
          </button>
        </div>

        {starting && (
          <div className="py-8 flex flex-col items-center gap-3 text-text-muted">
            <Loader2 className="w-6 h-6 animate-spin text-accent" />
            <p className="text-xs font-mono">{t('Preparando la pasarela de pago…')}</p>
          </div>
        )}

        {agotado && !starting && (
          <div className="space-y-3">
            <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded text-xs font-mono text-amber-600 dark:text-amber-400">
              {t(agotado)}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full bg-transparent hover:bg-card-border/25 border border-card-border text-text-muted hover:text-foreground font-mono text-xs font-bold uppercase tracking-wider py-3 rounded-xl transition-colors cursor-pointer"
            >
              {t('Cerrar')}
            </button>
          </div>
        )}

        {error && !starting && !agotado && (
          <div className="space-y-3">
            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded text-red-500 text-xs font-mono flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{t(error)}</span>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 bg-transparent hover:bg-card-border/25 border border-card-border text-text-muted hover:text-foreground font-mono text-xs font-bold uppercase tracking-wider py-3 rounded-xl transition-colors cursor-pointer"
              >
                {t('Cerrar')}
              </button>
              <button
                type="button"
                onClick={pedirPasarela}
                className="flex-1 bg-accent text-slate-950 font-mono text-xs font-bold uppercase tracking-wider py-3 rounded-xl hover:bg-accent-hover transition-colors cursor-pointer"
              >
                {t('Reintentar')}
              </button>
            </div>
          </div>
        )}

        {!starting && !error && !agotado && clientSecret && stripePromise && (
          <Elements stripe={stripePromise} options={{ clientSecret }}>
            <StripePaymentForm
              orderId={String(orderId)}
              clientSecret={clientSecret}
              onSuccess={confirmar}
              onError={(m) => setError(m)}
              onCancel={onClose}
              onRetry={pedirPasarela}
              loadError={loadError}
            />
          </Elements>
        )}
      </div>
    </div>
  );
}
