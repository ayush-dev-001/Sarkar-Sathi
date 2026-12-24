import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/noto-sans-devanagari/index.css";
import "@fontsource-variable/noto-sans-telugu/index.css";
import "@fontsource-variable/fraunces/index.css";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

export const metadata: Metadata = {
  other: { google: "notranslate" }, // stop Chrome/Edge auto-translate: it rewrites the text and breaks the animations
  title: "Sarkari Saathi — Har yojana, aapki bhasha mein",
  description: "Voice-first AI guide for government schemes: eligibility, official fee, documents and nearest CSC, step by step in Hindi or English.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#F3EEE6" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hi" className="notranslate" translate="no" suppressHydrationWarning>
      <body suppressHydrationWarning>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
