// app/layout.tsx
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "LuminaDoc",
  description: "AI Academic Writing Assistant",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      // Kita taruh di sini juga supaya aman
      suppressHydrationWarning={true} 
    >
      <body 
        className="min-h-full flex flex-col"
        // INI KUNCINYA: Supaya extension browser gak bikin error
        suppressHydrationWarning={true} 
      >
        {children}
      </body>
    </html>
  );
}