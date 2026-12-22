import type { Metadata } from 'next';
import { Geist, Instrument_Serif } from 'next/font/google';
import './enhancements.css';
import Providers from '@/components/Providers';

const geist = Geist({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800', '900'],
  variable: '--font-geist',
});

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-instrument-serif',
});

export const metadata: Metadata = {
  title: 'Kalvarayan Hills Naturals — From the Hills, To Your Home',
  description:
    'Traditional Tamil food products made in small batches by the tribal women producers of Kalvarayan Hills. Natural oils, honey jars, podi varieties, and heirloom rice.',
  icons: {
    icon: 'https://cdn.prod.website-files.com/6a9a97469ce9dca98b513f6b/6b02dd4300da14764fb54f01_lunera-icon-512.png',
    apple:
      'https://cdn.prod.website-files.com/6a9a97469ce9dca98b513f6b/6b02dd43abd268e24d09b37d_lunera-icon-512.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-wf-domain="lunesa.webflow.io"
      data-wf-page="6a9a97489ce9dca98b513fec"
      data-wf-site="6a9a97469ce9dca98b513f6b"
      className={`${geist.variable} ${instrumentSerif.variable}`}
      suppressHydrationWarning
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css?family=Geist:300,400,500,600,700,800,900%7CInstrument+Serif:400&display=swap"
          rel="stylesheet"
        />
        <link rel="stylesheet" href="/styles.css" />
        <style
          dangerouslySetInnerHTML={{
            __html: `.w-webflow-badge{display:none!important}`,
          }}
        />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
