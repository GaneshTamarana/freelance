import type { Metadata } from "next";
import { Outfit, Geist_Mono, Playfair_Display, Plus_Jakarta_Sans, Hanken_Grotesk, Manrope } from "next/font/google";
import "./globals.css";

import SessionProvider from "@/providers/SessionProvider";

import { Toaster } from "@/components/ui/sonner";
import ReactQueryProvider from "@/providers/ReactQueryProvider";
import PushNotificationProvider from "@/providers/PushNotificationProvider";
import SocketProvider from "@/providers/SocketProvider";
import { E2EEProvider } from "@/providers/e2ee/E2EEProvider";
import MarketplaceWrapper from "@/components/MarketplaceWrapper";


// Primary font — Outfit (variable weight 100–900, self-hosted by Next.js)
const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  weight: "variable",
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["200", "300", "400", "500", "600", "700", "800"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
});

const hankenGrotesk = Hanken_Grotesk({
  variable: "--font-hanken",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL('https://freelancehub.com'),
  title: "FreelanceHub | Find the Right Expert. Pay Only When You're Satisfied.",
  description:
    "Connect with verified freelancers in development, design, writing, and marketing. Pay securely only after work is completed and approved.",
  keywords: [
    "freelance marketplace",
    "hire freelancers",
    "escrow payments",
    "remote talent",
    "freelance projects",
    "FreelanceHub",
  ],
  authors: [{ name: "FreelanceHub Team" }],
  openGraph: {
    title: "FreelanceHub | Find the Right Expert. Pay Only When You're Satisfied.",
    description:
      "Connect with verified freelancers in development, design, writing, and marketing. Pay securely only after work is completed and approved.",
    url: "https://freelancehub.com",
    siteName: "FreelanceHub",
    images: [
      {
        url: "/freelancehub-icon.png",
        width: 256,
        height: 256,
        alt: "FreelanceHub Logo",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "FreelanceHub | Find the Right Expert. Pay Only When You're Satisfied.",
    description:
      "Connect with verified freelancers in development, design, writing, and marketing.",
    images: ["/freelancehub-icon.png"],
    creator: "@freelancehub",
  },
  icons: {
    icon: [
      { url: "/freelancehub-icon.svg", type: "image/svg+xml" },
      { url: "/freelancehub-icon.png", type: "image/png", sizes: "256x256" },
    ],
    shortcut: ["/freelancehub-icon.png"],
    apple: [
      { url: "/freelancehub-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

import AgentationWrapper from "@/components/AgentationWrapper";
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getLocale } from 'next-intl/server';

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Resolve locale + messages server-side from the NEXT_LOCALE cookie.
  // getLocale() and getMessages() delegate to src/i18n/request.ts.
  const locale = await getLocale();
  const messages = await getMessages();
  return (
    <html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'} suppressHydrationWarning>
      <head />
      <body
        className={`${outfit.variable} ${plusJakarta.variable} ${plusJakarta.variable} ${playfair.variable} ${hankenGrotesk.variable} ${manrope.variable} font-sans antialiased overflow-x-clip`}
        suppressHydrationWarning
      >
        {/*
          NextIntlClientProvider passes the resolved locale + messages to all
          client components that call useTranslations().

          key={locale} is intentional: it forces a full remount of the provider
          (and all its children) when the locale changes. Without this, client
          components that already mounted with the old messages dict would NOT
          pick up the new one after router.refresh(), because React would reuse
          the existing provider instance. key={locale} is the idiomatic next-intl
          fix for this scenario.
        */}
        <NextIntlClientProvider locale={locale} messages={messages} key={locale}>
          <SessionProvider>
            <ReactQueryProvider>
              <SocketProvider>
                <E2EEProvider>
                  <PushNotificationProvider>
                    <MarketplaceWrapper>
                      {children}
                    </MarketplaceWrapper>
                    <Toaster />
                    <AgentationWrapper />
                  </PushNotificationProvider>
                </E2EEProvider>
              </SocketProvider>
            </ReactQueryProvider>
          </SessionProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}