import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import "./globals.css";
import "./command-terminal.css";

export const metadata: Metadata = {
  title: "Rivalmap | Aspire Global Intelligence",
  description: "A global intelligence terminal for Aspire Lifestyles — opportunities, competitors, markets and evidence.",
  applicationName: "Rivalmap"
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#eff3f8"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
