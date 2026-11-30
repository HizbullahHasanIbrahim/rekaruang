import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RekaRuang — 3D Room & Workspace Configurator",
  description:
    "Konfigurator ruang kerja 3D open-source berbasis browser (local-first, tanpa akun).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-zinc-50 text-zinc-900 font-sans">
        {children}
      </body>
    </html>
  );
}
