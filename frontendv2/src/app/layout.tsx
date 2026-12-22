import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { getThemeInitScript } from "@/lib/theme";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "roselle.dev — Engineering Portfolio Workspace",
  description: "Responsive Graphite Monochrome portfolio workspace shell for roselle.dev.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: getThemeInitScript() }} />
      </head>
      <body className="min-h-screen overflow-x-hidden bg-[var(--bg-base)] font-sans text-[var(--fg-primary)] antialiased">
        {children}
      </body>
    </html>
  );
}
