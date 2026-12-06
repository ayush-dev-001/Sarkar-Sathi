import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Devanagari, Noto_Sans_Telugu, Fraunces } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const deva = Noto_Sans_Devanagari({ subsets: ["devanagari"], weight: ["400", "500", "600"], variable: "--font-deva", display: "swap" });
const telu = Noto_Sans_Telugu({ subsets: ["telugu"], weight: ["400", "500", "600"], variable: "--font-telu", display: "swap" });
const serif = Fraunces({ subsets: ["latin"], variable: "--font-serif", display: "swap" });

export const metadata: Metadata = {
  other: { google: "notranslate" }, // stop Chrome/Edge auto-translate: it rewrites the text and breaks the animations
  title: "Sarkari Saathi — Har yojana, aapki bhasha mein",
  description: "Voice-first AI guide for government schemes: eligibility, official fee, documents and nearest CSC, step by step in Hindi or English.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#F3EEE6" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hi" className={`${inter.variable} ${deva.variable} ${telu.variable} ${serif.variable} notranslate`} translate="no" suppressHydrationWarning>
      <body suppressHydrationWarning>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
