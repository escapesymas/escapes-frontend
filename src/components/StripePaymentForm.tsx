'use client';
import { useIdioma } from '../lib/i18n';

import React, { useEffect, useState } from 'react';
import { PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';

interface StripePaymentFormProps {
  orderId: string | null;
  clientSecret: string;
  onSuccess: (paymentIntentId: string) => void;
  onError: (error: string) => void;
  onCancel: () => void;
  /** Vuelve a pedir la pasarela para el mismo pedido (sin crear otro). */
  onRetry?: () => void;
  /** La pasarela no se ha podido cargar (bloqueador, navegador integrado…). */
  loadError?: string | null;
}

/** Segundos que se espera a que el formulario de Stripe esté listo antes de avisar. */
const SEGUNDOS_ESPERA = 12;

export default function StripePaymentForm({ orderId, clientSecret, onSuccess, onError, onCancel, onRetry, loadError }: StripePaymentFormProps) {
  const { t } = useIdioma();
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notReady, setNotReady] = useState(false);

  // Si el formulario de pago no llega a estar listo (Stripe.js no carga), antes
  // el botón se quedaba deshabilitado y sin explicación: el cliente no podía
  // pagar y no sabía por qué (25/12/2026, pedido 153).
  useEffect(() => {
    if (stripe && elements) { setNotReady(false); return; }
    const t = setTimeout(() => setNotReady(true), SEGUNDOS_ESPERA * 1000);
    return () => clearTimeout(t);
  }, [stripe, elements]);

  const sinPasarela = Boolean(loadError) || notReady;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setLoading(true);
    setError(null);

    sessionStorage.setItem('stripe_pending_order', JSON.stringify({
      orderId,
      clientSecret,
    }));

    const { error: confirmError } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: window.location.origin + '/checkout/success',
      },
    });

    if (confirmError) {
      sessionStorage.removeItem('stripe_pending_order');
      setError(confirmError.message || 'Error al procesar el pago');
      onError(confirmError.message || 'Error al procesar el pago');
    }

    setLoading(false);
  };

  const handleCancel = () => {
    if (!loading) {
      sessionStorage.removeItem('stripe_pending_order');
      onCancel();
    }
  };

  if (sinPasarela) {
    return (
      <div className="space-y-4">
        <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded text-xs space-y-2">
          <p className="font-bold text-amber-500 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" /> {t('No hemos podido cargar la pasarela de pago')}
          </p>
          <p className="text-text-muted leading-relaxed">
            {t(loadError || 'El formulario de pago no se ha cargado en este navegador.')} {t('Suele deberse a un bloqueador de anuncios o a un navegador integrado (por ejemplo, el de una red social). Prueba a desactivar el bloqueador o a abrir la web en Chrome.')}
          </p>
          <p className="text-text-muted leading-relaxed">
            {t('Tu pedido está guardado: no hace falta repetirlo. Si no lo consigues, escríbenos por el chat y te ayudamos.')}
          </p>
        </div>
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleCancel}
            className="flex-1 bg-transparent hover:bg-card-border/25 border border-card-border text-text-muted hover:text-foreground font-mono text-xs font-bold uppercase tracking-wider py-3 rounded transition-colors cursor-pointer text-center"
          >
            {t('Cerrar')}
          </button>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="flex-1 bg-accent text-slate-950 font-mono text-xs font-bold uppercase tracking-wider py-3 rounded hover:bg-accent-hover transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> {t('Reintentar')}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="bg-background border border-card-border/60 rounded p-4 mb-2 shadow-inner">
        <PaymentElement />
      </div>

      {error && (
        <div className="p-3 bg-red-500/10 border border-red-500/20 rounded text-red-500 text-xs font-mono flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">{t('Error en el pago')}</p>
            <p className="text-[10px] text-red-400/90">{t(error)}</p>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={handleCancel}
          disabled={loading}
          className="flex-1 bg-transparent hover:bg-card-border/25 border border-card-border text-text-muted hover:text-foreground font-mono text-xs font-bold uppercase tracking-wider py-3 rounded transition-colors cursor-pointer text-center disabled:opacity-50"
        >
          {t('Cancelar')}
        </button>
        <button
          type="submit"
          disabled={!stripe || !elements || loading}
          className="flex-1 bg-accent text-slate-950 font-mono font-bold uppercase tracking-wider py-3 rounded hover:bg-accent-hover transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          {loading ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> {t('Procesando...')}</>
          ) : (
            t('Pagar Ahora')
          )}
        </button>
      </div>
    </form>
  );
}
