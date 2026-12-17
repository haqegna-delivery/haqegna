import type { Metadata, Viewport } from "next";
import { connection } from "next/server";

// Self-hosted fonts (DOC-14 §4): Next bundles these files and serves them from this origin, so
// the CSP's font-src 'self' holds and no font is fetched from a third party.
import "@fontsource/noto-sans/400.css";
import "@fontsource/noto-sans/600.css";
import "@fontsource/noto-sans/700.css";
import "@fontsource/noto-sans-ethiopic/400.css";
import "@fontsource/noto-sans-ethiopic/600.css";
import "@fontsource/noto-sans-ethiopic/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Haqegna",
  description: "Send goods with the right vehicle",
};

export const viewport: Viewport = {
  themeColor: "#073d2d",
};

// Pages render per request (nonce CSP); no static shell is prerendered.
export const instant = false;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Every page renders per request so the CSP nonce from src/proxy.ts applies (DOC-18 §5).
  await connection();
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
