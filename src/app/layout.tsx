import type { Metadata } from "next";
import { Nunito, Space_Grotesk } from "next/font/google";
import "./globals.css";

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Aspire Lifestyles | Rivalmap Intelligence",
  description: "Global concierge, loyalty and premium lifestyle intelligence workspace for Aspire Lifestyles.",
};

/**
 * Root layout — only html/body/font setup.
 * AppShell lives in (app)/layout.tsx so auth pages don't get the sidebar.
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${nunito.variable} ${spaceGrotesk.variable}`}>
      <body className="antialiased font-sans">
        {children}
      </body>
    </html>
  );
}
