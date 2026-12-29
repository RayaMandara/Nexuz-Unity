// src/app/layout.tsx

import type { Metadata } from "next";

import { Analytics } from "@vercel/analytics/next";
import { LanguageProvider } from "../context/LanguageContext";
import "./globals.css";



export const metadata: Metadata = {
  title: "Nexuz Unity",
  description: "Foto, suara, dan cerita kelas RPL SMK Pariwisata Triatma Jaya Badung.",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/Logo.png", type: "image/png" },
      { url: "/favicon-96x96.png", sizes: "96x96", type: "image/png" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    apple: {
      url: "/apple-touch-icon.png",
      sizes: "180x180",
      type: "image/png",
    },
  },
  manifest: "/site.webmanifest",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <head>
        <style
          dangerouslySetInnerHTML={{
            __html: `
    .goog-te-banner-frame, .goog-te-menu-frame, .VIpgJd-ZVi9od-ORHb-OEVmcd {
      display: none !important;
    }
  `,
          }}
        />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="alternate icon" href="/favicon.ico" />
        <link
          rel="apple-touch-icon"
          sizes="180x180"
          href="/apple-touch-icon.png"
        />
        <link rel="manifest" href="/site.webmanifest" />
      </head>
      <body>
        <LanguageProvider>
          {children}
        </LanguageProvider>
        <Analytics />
      </body>
    </html>
  );
}