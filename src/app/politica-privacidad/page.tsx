'use client';

import Header from '../../components/Header';
import { useT } from '../../lib/i18n';
import { AvisoTraduccion } from '../../lib/i18n/T';

export default function PoliticaPrivacidadPage() {
  const t = useT();
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header />
      <main id="main-content" className="flex-grow max-w-3xl mx-auto px-4 py-10 w-full">
        <title>Política de Privacidad — Escapes y Más</title>
        <h1 className="font-mono text-2xl font-bold uppercase text-foreground mb-6">{t('Política de Privacidad')}</h1>
        <AvisoTraduccion />

        <div className="text-xs font-sans text-foreground/80 leading-relaxed space-y-4">
          <section>
            <h2 className="font-mono text-sm font-bold uppercase text-foreground mb-2">{t('1. Responsable del Tratamiento')}</h2>
            <p>
              {t('De acuerdo con el Reglamento General de Protección de Datos (RGPD) y la Ley Orgánica 3/2018 de Protección de Datos Personales, le informamos que los datos personales que nos proporcione serán tratados por:')}
            </p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li><strong>{t('Titular:')}</strong> Escapes y Más</li>
              <li><strong>{t('Correo electrónico:')}</strong> info@escapesymas.com</li>
            </ul>
          </section>

          <section>
            <h2 className="font-mono text-sm font-bold uppercase text-foreground mb-2">{t('2. Finalidad del Tratamiento')}</h2>
            <p>{t('Los datos personales recogidos se utilizan para las siguientes finalidades:')}</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>{t('Gestión de pedidos y facturación.')}</li>
              <li>{t('Atención al cliente y resolución de incidencias.')}</li>
              <li>{t('Envío de notificaciones de disponibilidad de productos (cuando el usuario lo solicite).')}</li>
              <li>{t('Chat de atención con un asesor y avisos de sus respuestas (cuando el usuario lo active).')}</li>
              <li>{t('Cumplimiento de obligaciones legales y fiscales.')}</li>
              <li>{t('Medición de las compras y visitas que llegan desde TikTok (solo si acepta las cookies de marketing): se comunica a TikTok Technology Limited el importe y los productos comprados, junto con su email y teléfono cifrados (SHA-256) y datos técnicos de la visita.')}</li>
              <li>{t('Encuesta de opinión de Google (solo si acepta las cookies de marketing): al confirmar un pedido, se comunica a Google Ireland Limited su email, el número de pedido, el país y la fecha estimada de entrega para ofrecerle una encuesta sobre la compra, que solo recibirá si la acepta.')}</li>
            </ul>
          </section>

          <section>
            <h2 className="font-mono text-sm font-bold uppercase text-foreground mb-2">{t('3. Legitimación')}</h2>
            <p>
              {t('La base legal para el tratamiento de sus datos es la ejecución de un contrato (compra de productos), su consentimiento explícito (notificaciones de stock, avisos del chat de atención y medición en TikTok mediante las cookies de marketing) y el cumplimiento de obligaciones legales.')}
            </p>
          </section>

          <section>
            <h2 className="font-mono text-sm font-bold uppercase text-foreground mb-2">{t('4. Conservación de los Datos')}</h2>
            <p>
              {t('Sus datos se conservarán durante el tiempo necesario para cumplir con la finalidad para la que fueron recogidos y durante los plazos legalmente establecidos.')}
            </p>
          </section>

          <section>
            <h2 className="font-mono text-sm font-bold uppercase text-foreground mb-2">{t('5. Derechos del Usuario')}</h2>
            <p>{t('El usuario tiene derecho a:')}</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>{t('Acceder a sus datos personales.')}</li>
              <li>{t('Solicitar la rectificación o supresión de los mismos.')}</li>
              <li>{t('Solicitar la limitación u oposición del tratamiento.')}</li>
              <li>{t('Portar sus datos a otro responsable.')}</li>
              <li>{t('Retirar el consentimiento en cualquier momento.')}</li>
            </ul>
            <p className="mt-2">
              {t('Para ejercer estos derechos, envíe un correo a')} <strong>info@escapesymas.com</strong> {t('indicando el derecho que desea ejercer.')}
            </p>
          </section>

          <section id="chat">
            <h2 className="font-mono text-sm font-bold uppercase text-foreground mb-2">{t('6. Chat de atención y notificaciones')}</h2>
            <p>
              {t('Cuando hablas con nuestro asistente o con un asesor, guardamos los mensajes y las fotos que envías para poder atenderte y para el seguimiento de tu consulta y de los pedidos que te preparemos. Si hablas con el asistente sin haber iniciado sesión, la conversación se guarda sin asociarla a ninguna cuenta.')}
            </p>
            <p className="mt-2">
              {t('Si activas los avisos del chat, usaremos las notificaciones de tu navegador o móvil')} <strong>{t('solo para la atención')}</strong>{t(': avisarte de las respuestas de tu asesor, de si sigues conectado y del pedido que te haya preparado.')} <strong>{t('Nunca te enviaremos publicidad por este medio.')}</strong> {t('Puedes desactivarlas cuando quieras desde los ajustes de notificaciones de tu navegador o de tu móvil.')}
            </p>
          </section>

          <section>
            <h2 className="font-mono text-sm font-bold uppercase text-foreground mb-2">{t('7. Seguridad')}</h2>
            <p>
              {t('Implementamos las medidas técnicas y organizativas necesarias para garantizar la seguridad e integridad de sus datos personales y evitar su alteración, pérdida o acceso no autorizado.')}
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
