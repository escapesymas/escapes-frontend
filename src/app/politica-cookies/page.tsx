'use client';

import Header from '../../components/Header';
import { useT } from '../../lib/i18n';
import { AvisoTraduccion } from '../../lib/i18n/T';

export default function PoliticaCookiesPage() {
  const t = useT();
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header />
      <main id="main-content" className="flex-grow max-w-3xl mx-auto px-4 py-10 w-full">
        <h1 className="font-mono text-2xl font-bold uppercase text-foreground mb-6">{t('Política de Cookies')}</h1>
        <AvisoTraduccion />

        <div className="text-xs font-sans text-foreground/80 leading-relaxed space-y-4">
          <section>
            <h2 className="font-mono text-sm font-bold uppercase text-foreground mb-2">{t('¿Qué son las cookies?')}</h2>
            <p>
              {t('Las cookies son pequeños archivos de texto que un sitio web almacena en el dispositivo del usuario cuando visita el sitio. Las cookies permiten al sitio web reconocer el navegador del usuario y recordar información sobre su visita.')}
            </p>
          </section>

          <section>
            <h2 className="font-mono text-sm font-bold uppercase text-foreground mb-2">{t('¿Qué cookies utilizamos?')}</h2>
            <p>{t('En')} <strong>escapesymas.com</strong> {t('utilizamos las siguientes categorías de cookies:')}</p>
            <ul className="list-disc pl-5 mt-2 space-y-2">
              <li><strong>{t('Cookies estrictamente necesarias:')}</strong> {t('imprescindibles para el funcionamiento del sitio web, como la gestión del carrito de la compra, la autenticación de usuarios y la seguridad. Estas cookies no requieren consentimiento.')}</li>
              <li><strong>{t('Cookies de análisis (opcionales):')}</strong> {t('nos permiten medir y analizar la navegación de los usuarios en el sitio para mejorar nuestros servicios y avisar a nuestro equipo de la actividad en la tienda (visita, producto visto, carrito, salida). Solo se activan con tu consentimiento. La estadística agregada de la web no usa cookies.')}</li>
              <li><strong>{t('Cookies de marketing (opcionales):')}</strong> {t('las usa el píxel de TikTok para medir las compras y visitas que llegan desde nuestras publicaciones y anuncios en TikTok, y la encuesta de «Reseñas de clientes» de Google en la página de pedido confirmado. Solo se activan si aceptas la categoría «Marketing» en el aviso de cookies.')}</li>
              <li><strong>{t('Cookies de funcionalidad (opcionales):')}</strong> {t('permiten recordar tus preferencias (idioma, configuración del selector de moto, productos favoritos) para ofrecerte una experiencia personalizada.')}</li>
            </ul>
          </section>

          <section>
            <h2 className="font-mono text-sm font-bold uppercase text-foreground mb-2">{t('Cookies específicas utilizadas')}</h2>
            <table className="w-full text-xs border-collapse mt-2">
              <thead>
                <tr className="border-b border-card-border">
                  <th className="text-left py-2 font-bold">{t('Cookie')}</th>
                  <th className="text-left py-2 font-bold">{t('Tipo')}</th>
                  <th className="text-left py-2 font-bold">{t('Finalidad')}</th>
                  <th className="text-left py-2 font-bold">{t('Duración')}</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-card-border/50">
                  <td className="py-2">tg_session</td>
                  <td className="py-2">{t('Estrictamente necesaria')}</td>
                  <td className="py-2">{t('Autenticación de usuario (JWT de sesión)')}</td>
                  <td className="py-2">{t('Sesión')}</td>
                </tr>
                <tr className="border-b border-card-border/50">
                  <td className="py-2">tg_cart_token</td>
                  <td className="py-2">{t('Estrictamente necesaria')}</td>
                  <td className="py-2">{t('Identificador de carrito persistente (guest)')}</td>
                  <td className="py-2">{t('30 días')}</td>
                </tr>
                <tr className="border-b border-card-border/50">
                  <td className="py-2">eym_sid, eym_*</td>
                  <td className="py-2">{t('Análisis (solo con tu consentimiento)')}</td>
                  <td className="py-2">{t('Identificador de la visita, páginas vistas y tiempo, para avisar a nuestro equipo de la actividad en la tienda. Se guardan en la pestaña y se borran al cerrarla')}</td>
                  <td className="py-2">{t('Sesión')}</td>
                </tr>
                <tr className="border-b border-card-border/50">
                  <td className="py-2">tg_selected_bike</td>
                  <td className="py-2">{t('Funcionalidad')}</td>
                  <td className="py-2">{t('Recordar la moto seleccionada para filtrar compatibilidades')}</td>
                  <td className="py-2">{t('365 días')}</td>
                </tr>
                <tr className="border-b border-card-border/50">
                  <td className="py-2">_ttp, _tt_enable_cookie, ttcsid</td>
                  <td className="py-2">{t('Marketing (TikTok, solo con tu consentimiento)')}</td>
                  <td className="py-2">{t('Medir visitas y compras procedentes de TikTok. Proveedor: TikTok Technology Limited')}</td>
                  <td className="py-2">{t('Hasta 13 meses')}</td>
                </tr>
                <tr className="border-b border-card-border/50">
                  <td className="py-2">cookie_consent</td>
                  <td className="py-2">{t('Estrictamente necesaria')}</td>
                  <td className="py-2">{t('Almacenar tu elección de consentimiento de cookies')}</td>
                  <td className="py-2">{t('365 días')}</td>
                </tr>
              </tbody>
            </table>
            <p className="mt-3">{t('Las cookies publicitarias son las del píxel de TikTok y las de la encuesta de Google, y solo se instalan si aceptas la categoría «Marketing». Cuando la aceptas y compras, enviamos a TikTok desde nuestro servidor el importe, los productos y tu email y teléfono cifrados (SHA-256), para medir la compra. En la página de pedido confirmado, Google puede usar cookies y balizas web y recibe tu email, el número de pedido, el país y la fecha estimada de entrega para ofrecerte su encuesta. Puedes cambiar tu elección cuando quieras, como se explica en «Gestión de cookies».')}</p>
          </section>

          <section>
            <h2 className="font-mono text-sm font-bold uppercase text-foreground mb-2">{t('Gestión de cookies')}</h2>
            <p>
              {t('Puedes configurar o rechazar las cookies opcionales a través del banner de cookies que aparece en tu primera visita, o actualizar tus preferencias en cualquier momento haciendo clic en el botón “Gestionar cookies” en el pie de página.')}
            </p>
            <p>
              {t('También puedes configurar tu navegador para que rechace todas las cookies o avise antes de instalarlas. La mayoría de los navegadores aceptan las cookies por defecto, pero puedes cambiar la configuración en cualquier momento. Ten en cuenta que bloquear las cookies estrictamente necesarias puede impedir el correcto funcionamiento del sitio.')}
            </p>
          </section>

          <section>
            <h2 className="font-mono text-sm font-bold uppercase text-foreground mb-2">{t('Cambios en la política de cookies')}</h2>
            <p>
              {t('Escapes y Más podrá modificar la presente política para adaptarla a novedades legislativas o jurisprudenciales. En caso de cambios sustanciales, se notificará al usuario mediante un aviso visible en el sitio web.')}
            </p>
          </section>

          <p className="text-foreground/60 italic mt-8">{t('Última actualización: octubre de 2026.')}</p>
        </div>
      </main>
    </div>
  );
}
