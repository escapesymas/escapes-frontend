/**
 * «Reseñas de clientes en Google» (Merchant Center): en «pedido confirmado» Google ofrece una
 * encuesta y, si el cliente la acepta, le escribe pasada la fecha de entrega.
 * Solo con cookies de marketing: el script de Google recibe su correo.
 */
import { IS_STAGING } from './appEnv';
import { hasMarketingConsent } from './tiktok';

const MERCHANT_ID = 5879712004;

export interface DatosEncuesta {
  orderId: number;
  email: string;
  /** ISO de dos letras. */
  country: string;
}

/** Fecha «AAAA-MM-DD» sumando días laborables: el plazo máximo anunciado (10 en España, 12 en Portugal). */
export function fechaEntregaEstimada(pais: string, desde = new Date()): string {
  const fecha = new Date(desde);
  let quedan = pais === 'PT' ? 12 : 10;
  while (quedan > 0) {
    fecha.setDate(fecha.getDate() + 1);
    if (fecha.getDay() !== 0 && fecha.getDay() !== 6) quedan--;
  }
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`;
}

type Gapi = {
  load: (modulo: string, listo: () => void) => void;
  surveyoptin: { render: (datos: Record<string, unknown>) => void };
};

export function ofrecerEncuestaGoogle(d: DatosEncuesta): void {
  if (typeof window === 'undefined' || IS_STAGING || !hasMarketingConsent() || !d.email) return;
  const pais = (d.country || 'ES').toUpperCase();
  const w = window as unknown as { gapi?: Gapi; renderGoogleOptIn?: () => void };
  w.renderGoogleOptIn = () => {
    w.gapi?.load('surveyoptin', () => {
      w.gapi?.surveyoptin.render({
        merchant_id: MERCHANT_ID,
        order_id: String(d.orderId),
        email: d.email,
        delivery_country: pais,
        estimated_delivery_date: fechaEntregaEstimada(pais),
      });
    });
  };
  if (document.getElementById('google-reviews')) return;
  const script = document.createElement('script');
  script.id = 'google-reviews';
  script.src = 'https://apis.google.com/js/platform.js?onload=renderGoogleOptIn';
  script.async = true;
  script.defer = true;
  document.body.appendChild(script);
}
