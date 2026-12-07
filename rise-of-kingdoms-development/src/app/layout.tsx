import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "صعود الممالك | Rise of Kingdoms",
  description: "A 3D educational kingdom-building strategy game for the browser — build with resources, grow with knowledge.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, maximumScale: 1, userScalable: false };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className="bg-slate-900 text-amber-50 antialiased">{children}</body>
    </html>
  );
}
