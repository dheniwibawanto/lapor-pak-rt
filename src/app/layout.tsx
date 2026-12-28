import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lapor Pak RT 4 — Layanan Digital Warga",
  description:
    "Sistem informasi dan pelayanan digital warga RT/RW multi-tenant SaaS. Layanan aspirasi, keluhan, surat pengantar, dan informasi warga.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-[#03110F] text-white antialiased">
        {children}
      </body>
    </html>
  );
}
