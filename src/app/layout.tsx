import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import "@fontsource/noto-sans-sinhala/400.css";
import "@fontsource/noto-sans-sinhala/600.css";
import "@fontsource/noto-sans-sinhala/800.css";
import "@fontsource/abhaya-libre/700.css";
import "@fontsource/abhaya-libre/800.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Amaya Elite Parcel Label",
  description: "පාර්සල් ලේබල් හදලා A4 PDF එකක් විදිහට download කරන්න.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="si">
      <body>{children}</body>
    </html>
  );
}
