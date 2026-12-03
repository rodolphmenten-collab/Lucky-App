import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, Inter, IBM_Plex_Mono } from 'next/font/google';
import { AuthRecoveryListener } from '@/components/AuthRecoveryListener';
import { LanguageProvider } from '@/components/LanguageProvider';
import { CookieConsent } from '@/components/CookieConsent';
import './globals.css';

const display = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--font-display',
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  weight: ['400', '500'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Lucky — Meet the people already around you',
  description: 'Dating. Business. Social. Right here, right now.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Lucky',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#0B0A08',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${inter.variable} ${plexMono.variable}`}>
      {/* La traduction automatique du navigateur remplace les nœuds de texte
          sous les pieds de React, qui ne retrouve plus ceux qu'il doit mettre
          à jour : la page tombe alors en « erreur d'application ». Elle
          renommait aussi les lieux (« le chérine » devenait « la chérie »).
          Lucky parle déjà français, anglais et espagnol par lui-même, avec un
          sélecteur de langue : on n'a rien à y gagner, et tout à y perdre. */}
      <body translate="no" className="notranslate">
        <AuthRecoveryListener />
        <LanguageProvider>{children}</LanguageProvider>
        <CookieConsent />
      </body>
    </html>
  );
}
