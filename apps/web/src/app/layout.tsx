import type { Metadata } from 'next';
import { Barlow, Barlow_Condensed } from 'next/font/google';
import { SiteHeader } from '@/components/site-header';
import { getCurrentUser } from '@/lib/session';
import './globals.css';

const body = Barlow({ subsets: ['latin'], weight: ['400', '600'], variable: '--font-body' });
const condensed = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-condensed',
});

export const metadata: Metadata = {
  title: { default: 'TurnoCancha', template: '%s | TurnoCancha' },
  description: 'Reservá canchas de fútbol y pádel: horarios libres y precios de cada turno.',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Si la API está caída, el menú se muestra igual, como si no hubiera sesión.
  const user = await getCurrentUser().catch(() => null);
  return (
    <html lang="es-AR" className={`${body.variable} ${condensed.variable}`}>
      <body>
        <SiteHeader user={user} />
        <main>{children}</main>
      </body>
    </html>
  );
}
