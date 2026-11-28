import type { Metadata } from "next";
import { Inter, Poppins, Titan_One } from "next/font/google";
import AnalyticsTracker from '@/components/AnalyticsTracker';
import LayoutShell from './LayoutShell';
import PromoPopup from '@/components/PromoPopup';
import Footer from '@/components/Footer';
import { getPublicSiteSettings } from '@/lib/data/public';
import { normalizeFrozenConfig } from '@/lib/frozen';
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

const titanOne = Titan_One({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-titan",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://svargadimsum.com"),
  title: {
    default: "Svarga Dimsum | Dimsum Mentai & Ayam Premium di Depok",
    template: "%s | Svarga Dimsum",
  },
  description:
    "Svarga Dimsum menyediakan dimsum mentai, ayam, dan keju premium dengan harga terjangkau. Lokasi di Cilodong, Depok dan sekitarnya. Halal & Lezat!",
  keywords: [
    "dimsum cilodong", "dimsum depok", "svarga dimsum", "dimsum mentai",
    "dimsum premium", "dimsum halal depok", "svarga foodies", "kuliner depok",
    "dimsum enak", "dimsum frozen",
  ],
  authors: [{ name: "Svarga Dimsum" }],
  creator: "Svarga Dimsum",
  publisher: "Svarga Dimsum",
  formatDetection: { email: false, address: false, telephone: false },
  verification: { google: "8p15wd6yl-CjizAp0im8nx2ft2bxEXz3gK_yYl7IcPo" },
  openGraph: {
    title: "Svarga Dimsum | Dimsum Mentai & Ayam Premium",
    description: "Nikmati kelezatan Svarga Dimsum. Dimsum Mentai, Ayam, dan Keju terbaik di Depok.",
    url: "https://svargadimsum.com",
    siteName: "Svarga Dimsum",
    images: [{ url: "/img/DimsumMentai.jpeg", width: 1200, height: 630, alt: "Svarga Dimsum Mentai" }],
    locale: "id_ID",
    type: "website",
  },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-video-preview": -1, "max-image-preview": "large", "max-snippet": -1 } },
  icons: { icon: "/favicon.svg", shortcut: "/favicon.svg", apple: "/favicon.svg" },
  other: { "apple-mobile-web-app-capable": "yes" }
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "Svarga Dimsum",
  "url": "https://svargadimsum.com",
  "logo": "https://svargadimsum.com/favicon.svg",
  "description": "Svarga Dimsum menyediakan dimsum mentai, ayam, dan keju premium dengan harga terjangkau di Depok.",
  "sameAs": ["https://www.instagram.com/svargadimsum", "https://wa.me/6282123149872"],
  "contactPoint": { "@type": "ContactPoint", "telephone": "+62-821-2314-9872", "contactType": "customer service", "areaServed": "ID", "availableLanguage": "Indonesian" }
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const settings = await getPublicSiteSettings();
  const frozenConfig = normalizeFrozenConfig(settings.frozen_config);

  return (
    <html
      lang="id"
      className={`${inter.variable} ${poppins.variable} ${titanOne.variable}`}
      suppressHydrationWarning
    >
      <body suppressHydrationWarning>
        <AnalyticsTracker />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" />

        <LayoutShell
          showFrozenNav={frozenConfig.showInNav}
          frozenLabel={frozenConfig.navLabel}
        >
          {children}
        </LayoutShell>
        <PromoPopup />
        <Footer />
      </body>
    </html>
  );
}
