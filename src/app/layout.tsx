import { Suspense } from "react";
import type { Metadata } from "next";
import { Oswald, Inter, IBM_Plex_Mono } from "next/font/google";
import JsonLd from "@/components/seo/JsonLd";
import GoogleAnalytics from "@/components/seo/GoogleAnalytics";
import VisitorTracker from "@/components/analytics/VisitorTracker";
import AiChatWidget from "@/components/chat/AiChatWidget";
import ClientProviders from "@/components/ClientProviders";
import { ROOT_METADATA } from "@/lib/siteSeo";
import "./globals.css";

const oswald = Oswald({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  ...ROOT_METADATA,
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? "https://www.kyber-it.com",
  ),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${oswald.variable} ${inter.variable} ${ibmPlexMono.variable} antialiased font-sans`}>
        <ClientProviders>
          <GoogleAnalytics />
          <Suspense fallback={null}>
            <VisitorTracker />
          </Suspense>
          <JsonLd />
          {children}
          <AiChatWidget />
        </ClientProviders>
      </body>
    </html>
  );
}
