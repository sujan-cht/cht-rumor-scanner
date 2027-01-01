import type { Metadata, Viewport } from "next";
import { Anek_Bangla, Inter } from "next/font/google";
import { EditorialProvider } from "@/components/EditorialProvider";
import { LanguageProvider } from "@/components/LanguageProvider";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { PwaManager } from "@/components/PwaManager";
import { SavedDrawer } from "@/components/SavedDrawer";
import { ShareCardModal } from "@/components/ShareCardModal";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { SITE_NAME_BN, SITE_NAME_EN, SITE_TAGLINE_EN } from "@/lib/i18n";
import { getServerLocale } from "@/lib/i18n-server";
import "./globals.css";

const anekBangla = Anek_Bangla({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-anek-bangla",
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
    title: "CHT Fact Checker",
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
    { media: "(prefers-color-scheme: light)", color: "#0F4C5C" },
    { media: "(prefers-color-scheme: dark)", color: "#0B1120" },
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
      className={`${anekBangla.variable} ${inter.variable}`}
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
          <EditorialProvider>
            <PwaManager />
            <SiteHeader />
            <main id="main-content" className="flex-1 pb-24 md:pb-0">
              {children}
            </main>
            <div className="pb-20 md:pb-0">
              <SiteFooter />
            </div>
            <MobileBottomNav />
            <SavedDrawer />
            <ShareCardModal />
          </EditorialProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
