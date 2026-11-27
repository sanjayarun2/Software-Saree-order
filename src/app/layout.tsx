import type { Metadata } from "next";
import Script from "next/script";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { ThemeProvider } from "@/lib/theme-context";
import { ToastProvider } from "@/lib/toast-context";
import { SearchProvider } from "@/lib/search-context";
import { DataProvider } from "@/lib/data-provider";
import { LanguageProvider } from "@/lib/language-context";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AppShell } from "@/components/AppShell";
import { OrderAlertToast } from "@/components/OrderAlertToast";
import { SplashController } from "@/lib/SplashController";
import { NativeOAuthBridge } from "@/components/NativeOAuthBridge";
import { NativeGoogleAuthBootstrap } from "@/components/NativeGoogleAuthBootstrap";
import { OrderNotificationBridge } from "@/components/OrderNotificationBridge";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const SITE_URL = "https://orderbook.velosoft.in";
const SITE_NAME = "Saree Order Book";
const SITE_DESCRIPTION =
  "Saree Order Book (Velo) by Velosoft: book saree orders, track dispatch, print PDF labels and send WhatsApp updates. Built for saree shops in India.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Saree Order Book | Order management for saree shops | Velosoft",
    template: "%s | Saree Order Book",
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: "Velosoft", url: "https://velosoft.in" }],
  alternates: { canonical: "./" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_IN",
    url: SITE_URL,
    title: "Saree Order Book | Order management for saree shops",
    description: SITE_DESCRIPTION,
    images: [{ url: "/icon-512.png", width: 512, height: 512, alt: "Saree Order Book logo" }],
  },
  twitter: {
    card: "summary",
    title: "Saree Order Book | Order management for saree shops",
    description: SITE_DESCRIPTION,
    images: ["/icon-512.png"],
  },
  icons: {
    icon: { url: "/icon.svg", type: "image/svg+xml" },
    apple: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "SoftwareApplication",
              "@id": `${SITE_URL}/#app`,
              name: SITE_NAME,
              alternateName: "Velo",
              url: SITE_URL,
              description: SITE_DESCRIPTION,
              applicationCategory: "BusinessApplication",
              operatingSystem: "Web, Android",
              inLanguage: "en-IN",
              publisher: { "@type": "Organization", name: "Velosoft", url: "https://velosoft.in" },
            }),
          }}
        />
        <Script
          id="theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `(function(){var t=localStorage.getItem('theme');var d=document.documentElement;if(t==='dark')d.classList.add('dark');else if(t==='light')d.classList.remove('dark');else if(window.matchMedia('(prefers-color-scheme:dark)').matches)d.classList.add('dark');else d.classList.remove('dark');})();`,
          }}
        />
        <ErrorBoundary>
          <ThemeProvider>
            <AuthProvider>
              <NativeOAuthBridge />
              <NativeGoogleAuthBootstrap />
              <OrderNotificationBridge />
              <LanguageProvider>
                <SplashController>
                  <ToastProvider>
                    <DataProvider>
                      <SearchProvider>
                        <AppShell>
                          <OrderAlertToast />
                          {children}
                        </AppShell>
                      </SearchProvider>
                    </DataProvider>
                  </ToastProvider>
                </SplashController>
              </LanguageProvider>
            </AuthProvider>
          </ThemeProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
