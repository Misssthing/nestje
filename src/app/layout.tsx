import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { ToastProvider } from '@/components/Toast';
import { CONFIG } from '@/lib/config';
import Meting from '@/components/Meting';
import Clarity from '@/components/Clarity';
import SiteKop from '@/components/SiteKop';
import './globals.css';
import './sitekop.css';

// Het lettertype staat in het project zelf (src/app/fonts), zodat de build niet afhangt van Google Fonts.
const bricolage = localFont({
  src: './fonts/bricolage-grotesque.woff2',
  weight: '200 800',
  variable: '--font-bricolage',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(CONFIG.siteUrl),
  // Sitenaam met "kattenverzorging.com": onderscheid in Google en tabbladen met sites met een vergelijkbare naam.
  title: { default: 'Nestje: één pagina voor je nestje kittens | kattenverzorging.com', template: '%s | Nestje · kattenverzorging.com' },
  openGraph: { siteName: 'Nestje van kattenverzorging.com', locale: 'nl_NL', type: 'website' },
  description: 'Plaats gratis je kittens op Nestje: één eigen pagina voor je hele nestje, die je overal deelt. Gratis, op je telefoon.',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, statusBarStyle: 'default', title: 'Nestje' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  // Gelijk aan de bovenbalk (--surface), zodat de statusbalk van de telefoon er naadloos in overgaat.
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FFFFFF' },
    { media: '(prefers-color-scheme: dark)', color: '#1F2722' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nl" className={bricolage.variable}>
      <body>
        {/* Effen strook achter de klok en batterij (iPhone). Safari ziet een vast element bovenaan en neemt
            dan die kleur over, in plaats van de bovenrand van de pagina wazig te maken ("mistig"). */}
        <div className="statusbalk-vulling" aria-hidden="true" />
        <ToastProvider>
          <SiteKop />
          {children}
        </ToastProvider>
        <Meting />
        <Clarity />
      </body>
    </html>
  );
}
