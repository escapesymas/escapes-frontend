'use client';

import Header from '../../components/Header';
import { useT } from '../../lib/i18n';
import { AvisoTraduccion } from '../../lib/i18n/T';

export default function DevolucionesPage() {
  const t = useT();
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header />
      <main id="main-content" className="flex-grow max-w-3xl mx-auto px-4 py-10 w-full">
        <h1 className="font-mono text-2xl font-bold uppercase text-foreground mb-6">{t('Política de Devoluciones y Desistimiento')}</h1>
        <AvisoTraduccion />

        <div className="text-xs font-sans text-foreground/80 leading-relaxed space-y-4">
          <section>
            <h2 className="font-mono text-sm font-bold uppercase text-foreground mb-2">{t('1. Derecho de desistimiento (consumidores UE)')}</h2>
            <p>
              {t('De conformidad con el Real Decreto Legislativo 1/2007, de 16 de noviembre, por el que se aprueba el texto refundido de la Ley General para la Defensa de los Consumidores y Usuarios, el cliente consumidor tiene derecho a desistir del contrato en un plazo de')} <strong>{t('14 días naturales')}</strong>{t(' desde la recepción del producto, sin necesidad de justificación alguna.')}
            </p>
            <p>
              {t('Para ejercer el derecho de desistimiento, el consumidor deberá notificar su decisión a través de cualquiera de los siguientes medios antes de la finalización del plazo:')}
            </p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>{t('Email a info@escapesymas.com indicando el número de pedido.')}</li>
              <li>{t('Formulario de desistimiento que el cliente puede solicitar y que enviaremos por email.')}</li>
            </ul>
          </section>

          <section>
            <h2 className="font-mono text-sm font-bold uppercase text-foreground mb-2">{t('2. Condiciones de devolución')}</h2>
            <p>
              {t('El producto deberá devolverse en su embalaje original, sin usar, sin montar y en perfecto estado, incluyendo todos sus componentes, manuales y accesorios. No se aceptarán devoluciones de productos que muestren señales de uso, montaje o manipulación.')}
            </p>
            <p>
              {t('Los gastos de envío de la devolución correrán por cuenta del cliente, salvo en los casos de producto defectuoso o error en el envío, en los que Escapes y Más asumirá los costes íntegros de la recogida y reposición.')}
            </p>
          </section>

          <section>
            <h2 className="font-mono text-sm font-bold uppercase text-foreground mb-2">{t('3. Excepciones al derecho de desistimiento')}</h2>
            <p>{t('Conforme al artículo 103 de la LGDCU, el derecho de desistimiento NO será aplicable en los siguientes casos:')}</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>{t('Productos sellados que no sean aptos para devolución por razones de protección de la salud o higiene y hayan sido desprecintados tras la entrega (por ejemplo: líquidos, lubricantes, cascos interiores).')}</li>
              <li>{t('Productos elaborados conforme a especificaciones del cliente o claramente personalizados.')}</li>
              <li>{t('Productos de recambio eléctrico o electrónico cuyo precinto haya sido retirado tras la entrega.')}</li>
              <li>{t('Productos que, tras su entrega, se hayan mezclado de forma indisociable con otros bienes.')}</li>
            </ul>
          </section>

          <section>
            <h2 className="font-mono text-sm font-bold uppercase text-foreground mb-2">{t('4. Plazo de reembolso')}</h2>
            <p>
              {t('Una vez recibido el producto devuelto y verificado su estado, Escapes y Más procederá al reembolso del importe íntegro del producto en el plazo máximo de')} <strong>{t('14 días naturales')}</strong>{t(', utilizando el mismo método de pago empleado por el cliente en la compra original, salvo que el cliente indique expresamente otro método.')}
            </p>
          </section>

          <section>
            <h2 className="font-mono text-sm font-bold uppercase text-foreground mb-2">{t('5. Garantía legal de productos defectuosos')}</h2>
            <p>
              {t('Todos los productos comercializados en Escapes y Más están cubiertos por la garantía legal de conformidad de')} <strong>{t('3 años')}</strong>{t(' (artículos 114-126 del TRLGDCU) para consumidores finales, y de')} <strong>{t('1 año')}</strong>{t(' para clientes profesionales o empresas.')}
            </p>
            <p>
              {t('En caso de producto defectuoso o en mal estado, contacta con info@escapesymas.com indicando el número de pedido, una descripción del problema y, si es posible, fotografías adjuntas. Gestionaremos la recogida y sustitución o reembolso sin coste alguno.')}
            </p>
          </section>

          <section>
            <h2 className="font-mono text-sm font-bold uppercase text-foreground mb-2">{t('6. Dirección de devolución')}</h2>
            <p>{t('Los productos devueltos deben enviarse a la dirección que te indicaremos por email una vez aprobada la solicitud de devolución. No se aceptarán devoluciones en puntos diferentes a los expresamente autorizados.')}</p>
          </section>

          <section>
            <h2 className="font-mono text-sm font-bold uppercase text-foreground mb-2">{t('7. Modelos oficiales de desistimiento')}</h2>
            <p>{t('Conforme al artículo 68.2 del TRLGDCU, ponemos a tu disposición el siguiente modelo de formulario de desistimiento (puedes usarlo o enviar uno con contenido equivalente):')}</p>
            <blockquote className="border-l-4 border-card-border pl-4 my-4 text-foreground/70 italic">
              <p>{t('A la atención de Escapes y Más (a través del correo electrónico')} <strong>info@escapesymas.com</strong>{t('):')}</p>
              <p>{t('Por la presente le comunico que desisto del contrato de venta del siguiente bien:')}</p>
              <ul className="list-none mt-2">
                <li>{t('- Pedido nº: [_______________]')}</li>
                <li>{t('- Recibido el día: [_______________]')}</li>
                <li>{t('- Nombre del consumidor: [_______________]')}</li>
                <li>{t('- Domicilio del consumidor: [_______________]')}</li>
                <li>{t('- Fecha y firma (solo si se presenta en papel): [_______________]')}</li>
              </ul>
            </blockquote>
          </section>

          <section>
            <h2 className="font-mono text-sm font-bold uppercase text-foreground mb-2">{t('8. Legislación aplicable')}</h2>
            <p>{t('La presente política de devoluciones se rige por el Real Decreto Legislativo 1/2007 (LGDCU) y por las restantes normas españolas y europeas aplicables al comercio electrónico y la protección de los consumidores.')}</p>
          </section>

          <p className="text-foreground/60 italic mt-8">{t('Última actualización: junio de 2026.')}</p>
        </div>
      </main>
    </div>
  );
}
