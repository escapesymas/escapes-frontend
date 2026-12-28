import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "../context/AuthContext";
import { CartProvider } from "../context/CartContext";
import { ToastProvider } from "../context/ToastContext";
import SchemaMarkup from "../components/SchemaMarkup";
import ServiceWorkerRegistration from "../components/ServiceWorkerRegistration";
import ScrollFxGate from "../components/ScrollFxGate";
import CookieBanner from "../components/CookieBanner";
import ChatWidget from "../components/ChatWidget";
import Footer from "../components/Footer";
import UmamiScript from "../components/UmamiScript";
import StagingBadge from "../components/StagingBadge";
import TikTokPixel from "../components/TikTokPixel";
import VisitorTracker from "../components/VisitorTracker";
import { GtmScript, GtmNoScript } from "../lib/analytics";
import { IdiomaProvider } from '../lib/i18n';

export const metadata: Metadata = {
  metadataBase: new URL('https://escapesymas.com'),
  title: "Escapes y Más — Escapes de Moto de Alto Rendimiento",
  description: "Encuentra escapes homologados y de competición y recambios para tu moto, con compatibilidad por modelo y año.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Escapes y Más',
  },
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    type: 'website',
    title: "Escapes y Más — Escapes de Moto de Alto Rendimiento",
    description: "Encuentra escapes homologados y de competición y recambios para tu moto, con compatibilidad por modelo y año.",
    url: 'https://escapesymas.com',
    siteName: 'Escapes y Más',
    locale: 'es_ES',
    images: [
      { url: 'https://escapesymas.com/og-image.png', width: 1200, height: 630, alt: 'Escapes y Más' },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: "Escapes y Más — Escapes de Moto de Alto Rendimiento",
    description: "Encuentra escapes homologados y de competición y recambios para tu moto.",
    images: ['https://escapesymas.com/og-image.png'],
  },
  // Sin canonical global: lo heredaban todas las páginas sin el suyo (catálogo,
  // legales…) y le decía a Google que todas eran copias de la home.
  other: {
    'mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-status-bar-style': 'black-translucent',
  },
  // Iconos: los genera Next a partir de src/app/favicon.ico, icon.png y apple-icon.png.
};

export const viewport: Viewport = {
  // viewport-fit=cover es imprescindible para que iOS exponga
  // env(safe-area-inset-bottom) correctamente
  viewportFit: 'cover',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#0f0f0f',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`h-full antialiased`}
      suppressHydrationWarning
    >
<body className="min-h-full flex flex-col">
        <GtmScript />
        <GtmNoScript />
        <UmamiScript />
        <TikTokPixel />
        <VisitorTracker />
        <SchemaMarkup />
        <ServiceWorkerRegistration />
        <ScrollFxGate />
        <StagingBadge />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:bg-accent focus:text-slate-950 focus:px-4 focus:py-2 focus:rounded focus:font-mono focus:bold text-xs focus:uppercase focus:tracking-wider"
        >
          Saltar al contenido principal
        </a>
        <IdiomaProvider>
          <AuthProvider>
            <ToastProvider>
              <CartProvider>
                <div className="flex-1 flex flex-col">
                  {children}
                </div>
                <Footer />
                <CookieBanner />
                <ChatWidget />
              </CartProvider>
            </ToastProvider>
          </AuthProvider>
        </IdiomaProvider>
      </body>
    </html>
  );
}
