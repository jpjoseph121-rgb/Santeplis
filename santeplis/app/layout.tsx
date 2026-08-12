import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Santeplis — Plateforme de soins infirmiers à domicile",
  description: "Démo : coordination des soins infirmiers à domicile pour les familles de la diaspora.",
};

// Explicit, in case any device/browser doesn't pick up Next.js's own default viewport tag — this is
// what makes the layout actually scale to a phone/tablet's screen width instead of rendering at a
// fixed desktop width and shrinking everything to fit.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
