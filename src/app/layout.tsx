import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geist = Geist({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Gestión de Obra",
  description: "Control financiero y seguimiento de obra de construcción",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className={`${geist.className} bg-zinc-950 text-white`}>
        {children}
      </body>
    </html>
  );
}
