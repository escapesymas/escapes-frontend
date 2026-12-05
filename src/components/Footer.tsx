import Link from 'next/link';
import CookieSettingsButton from './CookieSettingsButton';
import KlarnaLogo from './KlarnaLogo';
import KlarnaInfoLink from './KlarnaInfoLink';
import { KLARNA_PIE } from '../lib/klarna';
import { POPULAR_FOOTER_BRANDS } from '../lib/motoSeo';

function InstagramIcon() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

function TikTokIcon() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
    </svg>
  );
}

export default function Footer() {
  return (
    <footer className="bg-card border-t border-card-border mt-auto">
      <div className="max-w-[1400px] mx-auto px-4 pt-8 pb-24 md:pb-8">
        {/* En móvil el botón del chat y la barra inferior se quedan sobre el pie: sin este
           aire, el enlace de los métodos de pago quedaba debajo del chat (5/12/2026). */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8">
          <div>
            <h4 className="text-[10px] font-mono font-bold uppercase text-foreground tracking-wider mb-3">
              Escapes por Moto
            </h4>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-1.5 mb-2.5">
              {POPULAR_FOOTER_BRANDS.map((brand) => (
                <li key={brand.href}>
                  <Link
                    href={brand.href}
                    className="text-[10px] font-mono text-text-muted hover:text-foreground transition-colors"
                  >
                    Escapes {brand.name}
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              href="/escapes"
              className="text-[10px] font-mono font-bold text-accent-text hover:underline"
            >
              Ver todas las marcas →
            </Link>
          </div>

          <div>
            <h4 className="text-[10px] font-mono font-bold uppercase text-foreground tracking-wider mb-3">
              Legal
            </h4>
            <ul className="space-y-2">
              <li>
                <Link
                  href="/aviso-legal"
                  className="text-[10px] font-mono text-text-muted hover:text-foreground transition-colors"
                >
                  Aviso Legal
                </Link>
              </li>
              <li>
                <Link
                  href="/politica-privacidad"
                  className="text-[10px] font-mono text-text-muted hover:text-foreground transition-colors"
                >
                  Política de Privacidad
                </Link>
              </li>
              <li>
                <Link
                  href="/politica-cookies"
                  className="text-[10px] font-mono text-text-muted hover:text-foreground transition-colors"
                >
                  Política de Cookies
                </Link>
              </li>
              <li>
                <CookieSettingsButton className="text-[10px] font-mono text-text-muted hover:text-foreground transition-colors cursor-pointer" />
              </li>
              <li>
                <Link
                  href="/terminos"
                  className="text-[10px] font-mono text-text-muted hover:text-foreground transition-colors"
                >
                  Términos y Condiciones
                </Link>
              </li>
              <li>
                <Link
                  href="/devoluciones"
                  className="text-[10px] font-mono text-text-muted hover:text-foreground transition-colors"
                >
                  Devoluciones
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-[10px] font-mono font-bold uppercase text-foreground tracking-wider mb-3">
              Contacto
            </h4>
            <ul className="space-y-2">
              <li>
                <Link
                  href="/contacto"
                  className="text-[10px] font-mono text-text-muted hover:text-foreground transition-colors"
                >
                  Formulario de contacto
                </Link>
              </li>
              <li>
                <a
                  href="mailto:info@escapesymas.com"
                  className="text-[10px] font-mono text-text-muted hover:text-foreground transition-colors"
                >
                  info@escapesymas.com
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-[10px] font-mono font-bold uppercase text-foreground tracking-wider mb-3">
              Síguenos
            </h4>
            <div className="flex gap-3">
              <a
                href="https://www.instagram.com/escapesymas"
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded border border-card-border hover:border-accent/40 hover:bg-icon-box/20 transition-all text-text-muted hover:text-foreground"
                aria-label="Instagram @escapesymas"
              >
                <InstagramIcon />
              </a>
              <a
                href="https://www.tiktok.com/@escapesymas"
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded border border-card-border hover:border-accent/40 hover:bg-icon-box/20 transition-all text-text-muted hover:text-foreground"
                aria-label="TikTok @escapesymas"
              >
                <TikTokIcon />
              </a>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-card-border/60 text-center">
          <div className="mb-4 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[10px] font-mono" style={{ color: 'var(--klarna-pie-texto)' }}>
            <span className="font-bold uppercase text-foreground">Métodos de pago:</span>
            <span>Tarjeta</span>
            <span aria-hidden="true">·</span>
            <span>Bizum</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <KlarnaLogo alto={14} />
              <span>{KLARNA_PIE} <span className="text-[8px]">TAE 0 %</span></span>
            </span>
            <KlarnaInfoLink
              placement="pie"
              className="font-bold uppercase text-accent-text hover:underline"
            >
              Cómo funciona
            </KlarnaInfoLink>
          </div>
          <div className="mb-4 flex items-center justify-center gap-2 text-[10px] font-mono text-green-600">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
              <path d="M7 13l3 3 7-7" />
            </svg>
            <span>Comprometidos con el medio ambiente — Envíos neutrales en carbono</span>
          </div>
          <p className="text-[10px] font-mono text-text-muted">
            &copy; {new Date().getFullYear()} Escapes y M&aacute;s &mdash; Todos los derechos reservados
          </p>
        </div>
      </div>
    </footer>
  );
}
