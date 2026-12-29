import { idiomasAlternos } from '../../lib/i18n/hreflang';
import Link from '../../lib/i18n/Link';
import { Metadata } from 'next';
import Header from '../../components/Header';
import { T } from '../../lib/i18n/T';
import { KLARNA_LEGAL, KLARNA_MAX, KLARNA_MAX_PT, KLARNA_MIN, KLARNA_MIN_PEDIDO, KLARNA_NOTA } from '../../lib/klarna';

export const metadata: Metadata = {
  title: 'Paga en 3 plazos sin intereses con Klarna — Escapes y Más',
  description:
    'Paga tu compra de escapes y recambios de moto en 3 plazos sin intereses con Klarna. Cómo funciona, para quién es y cuánto puedes aplazar.',
  alternates: { canonical: 'https://escapesymas.com/pago-a-plazos', languages: idiomasAlternos('/pago-a-plazos', '/pt/pago-a-plazos') },
};

const PASOS = [
  {
    titulo: 'Elige Klarna al pagar',
    texto:
      'En el paso final del pedido, entre tarjeta, Bizum y Klarna, eliges Klarna. No hay que pedirlo por adelantado ni volver a hacerlo después.',
  },
  {
    titulo: 'Klarna te da el visto bueno en el momento',
    texto:
      'Te abre la página de Klarna, introduces tus datos (puedes usar una tarjeta o tu cuenta bancaria) y en unos segundos sabes si te lo aprueban. Es una decisión de Klarna, no nuestra.',
  },
  {
    titulo: 'Pagas el primer plazo y el resto solo',
    texto:
      'Se carga el primer plazo al confirmar el pedido. Los otros dos se cargan automáticamente 30 y 60 días después, sin que tengas que hacer nada.',
  },
];

const PREGUNTAS = [
  {
    pregunta: '¿De verdad no hay intereses ni comisiones?',
    respuesta:
      'Sí, si pagas a tiempo. El «paga en 3 plazos» de Klarna va sin intereses: TIN 0 % y TAE 0 %. No pagamos comisión y el importe total que pagas es exactamente el del pedido.',
  },
  {
    pregunta: '¿Sobre qué importe se calculan los plazos?',
    respuesta:
      'Sobre el total del pedido: productos, envío y descuentos aplicados. En las fichas y en el catálogo, el importe que se enseña es el del producto sin envío, así que puede variar un poco al llegar al paso de pago. Klarna reparte siempre el importe total del pedido.',
  },
  {
    pregunta: '¿Necesito tener cuenta en Klarna?',
    respuesta:
      'No. Puedes pagar con Klarna sin ser cliente. Si ya tienes cuenta, al entrar con ella verás todos tus pedidos juntos y será más rápido la próxima vez.',
  },
  {
    pregunta: '¿Cuándo se cobra cada plazo?',
    respuesta:
      'El primero, al confirmar el pedido (suele ser cuando sale del almacén). El segundo, 30 días más tarde. El tercero, 60 días después de esa primera fecha. Klarna te avisa de cada cobro antes de que ocurra.',
  },
  {
    pregunta: '¿Puedo devolver el producto si lo paga a plazos?',
    respuesta:
      'Claro. Tienes 14 días para desistir, como con cualquier otra compra. Cuando confirmamos el reembolso, Klarna anula los plazos que quedaban pendientes y te devolvemos el dinero. Tienes más detalle en la política de devoluciones.',
  },
  {
    pregunta: '¿Cuánto puedo aplazar?',
    respuesta:
      'En España, el pago en 3 plazos de Klarna va de {minimo} € a {maximo} € por compra, y el importe mínimo y máximo puede variar según el comercio. Además está sujeto a la aprobación de Klarna: si no te lo aprueban, puedes pagar con tarjeta o Bizum sin problema. En nuestra tienda lo anunciamos a partir de {pedido} € de pedido (productos + envío − descuentos): por debajo de esa cantidad te decimos cuánto falta por añadir.',
    // `maximo_pt` solo lo usa la traducción al portugués (en Portugal el tope es otro).
    valores: { minimo: KLARNA_MIN, maximo: KLARNA_MAX.toLocaleString('es-ES'), maximo_pt: KLARNA_MAX_PT, pedido: KLARNA_MIN_PEDIDO },
  },
  {
    pregunta: '¿Es seguro pagar con Klarna aquí?',
    respuesta:
      'El pago se hace a través de Stripe, el proveedor que gestiona todas las formas de pago de la tienda. Tus datos no pasan por nosotros ni los guardamos: los gestiona Klarna. Y si algo no cuadra, Escapes y Más responde igual que con cualquier otra compra.',
  },
];

export default function PagoAPlazosPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header />
      <main id="main-content" className="flex-grow max-w-3xl mx-auto px-4 py-10 w-full">
        <h1 className="font-mono text-2xl font-bold uppercase text-foreground mb-2">
          <T texto="Paga en 3 plazos sin intereses con Klarna" />
        </h1>
        <p className="text-xs font-sans text-foreground/80 leading-relaxed mb-8">
          <T texto="Todos los escapes y recambios de la tienda se pueden pagar en tres plazos sin intereses. Pagas el primer plazo al confirmar el pedido y los otros dos más adelante, sin que te cueste nada si pagas a tiempo." />
        </p>

        <div className="text-xs font-sans text-foreground/80 leading-relaxed space-y-4">
          <section>
            <h2 className="font-mono text-sm font-bold uppercase text-foreground mb-3"><T texto="Cómo funciona" /></h2>
            <ol className="space-y-3">
              {PASOS.map((paso, i) => (
                <li key={paso.titulo} className="flex gap-3">
                  <span className="shrink-0 w-6 h-6 rounded-full bg-accent text-slate-950 font-mono font-bold text-xs flex items-center justify-center">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="font-mono font-bold uppercase text-foreground"><T texto={paso.titulo} /></h3>
                    <p><T texto={paso.texto} /></p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section>
            <h2 className="font-mono text-sm font-bold uppercase text-foreground mb-2"><T texto="Sin intereses, sin comisiones si pagas a tiempo" /></h2>
            <p>
              <T texto="El producto «Paga en 3 plazos sin intereses» es un producto ofrecido por Klarna Bank AB. Cuando eliges Klarna en el momento de pagar, Klarna te muestra las opciones disponibles para tu compra y tú decides." />
            </p>
            <p><T texto={KLARNA_LEGAL} /></p>
            <p><T texto={KLARNA_NOTA} /></p>
          </section>

          <section>
            <h2 className="font-mono text-sm font-bold uppercase text-foreground mb-2"><T texto="Preguntas frecuentes" /></h2>
            <dl className="space-y-4">
              {PREGUNTAS.map((p) => (
                <div key={p.pregunta}>
                  <dt className="font-mono font-bold uppercase text-foreground"><T texto={p.pregunta} /></dt>
                  <dd className="mt-1"><T texto={p.respuesta} valores={(p as { valores?: Record<string, string | number> }).valores} /></dd>
                </div>
              ))}
            </dl>
          </section>

          <section>
            <h2 className="font-mono text-sm font-bold uppercase text-foreground mb-2"><T texto="Lo de siempre" /></h2>
            <ul className="list-disc pl-5 space-y-1">
              <li><T texto="14 días para devolverlo, sin usar ni montar." /></li>
              <li><T texto="3 años de garantía legal para particulares." /></li>
              <li><T texto="Envío gratis desde 200 € y 5-10 días laborables en España." /></li>
              <li><T texto="Pago seguro gestionado por Stripe." /></li>
            </ul>
            <p className="mt-3">
              <Link href="/devoluciones" className="underline underline-offset-2"><T texto="Política de devoluciones" /></Link>
              {' · '}
              <Link href="/terminos" className="underline underline-offset-2"><T texto="Términos y condiciones" /></Link>
              {' · '}
              <Link href="/universales" className="underline underline-offset-2"><T texto="Ver el catálogo" /></Link>
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
