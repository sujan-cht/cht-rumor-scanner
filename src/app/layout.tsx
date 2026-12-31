import type { Metadata, Viewport } from "next";
import { Hind_Siliguri, Inter, Noto_Sans_Bengali } from "next/font/google";
import { LanguageProvider } from "@/components/LanguageProvider";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { PwaManager } from "@/components/PwaManager";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getServerLocale } from "@/lib/i18n-server";
import { SITE_NAME_BN, SITE_NAME_EN, SITE_TAGLINE_EN } from "@/lib/i18n";
import "./globals.css";

const notoSansBengali = Noto_Sans_Bengali({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-bengali",
  display: "swap",
});

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["500", "600", "700"],
  variable: "--font-hind-siliguri",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${SITE_NAME_EN} | ${SITE_NAME_BN}`,
  description: SITE_TAGLINE_EN,
  applicationName: SITE_NAME_EN,
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "CHT Scanner",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0f4c5c" },
    { media: "(prefers-color-scheme: dark)", color: "#0c1219" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const initialLocale = await getServerLocale();

  return (
    <html
      lang={initialLocale}
      suppressHydrationWarning
      className={`${notoSansBengali.variable} ${hindSiliguri.variable} ${inter.variable}`}
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var s=localStorage.getItem("color-scheme");if(s==="light"||s==="dark"){document.querySelector('meta[name="color-scheme"]').content=s;}}catch(e){}`,
          }}
        />
      </head>
      <body className="flex min-h-screen flex-col antialiased">
        <LanguageProvider initialLocale={initialLocale}>
          <PwaManager />
          <SiteHeader />
          <main id="main-content" className="flex-1 pb-20 md:pb-0">
            {children}
          </main>
          <div className="pb-20 md:pb-0">
            <SiteFooter />
          </div>
          <MobileBottomNav />
        </LanguageProvider>
      </body>
    </html>
  );
}
