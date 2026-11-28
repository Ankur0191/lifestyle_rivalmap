import type { Metadata } from "next";
import { Nunito, Space_Grotesk } from "next/font/google";
import Script from "next/script";
import { WORKSPACE_THEMES } from "@/lib/workspace/settings";
import "./globals.css";


const WORKSPACE_THEME_IDS = WORKSPACE_THEMES.map((theme) => theme.id);

const themeInitScript = `(() => {
  try {
    const allowedThemes = ${JSON.stringify(WORKSPACE_THEME_IDS)};
    let selectedTheme = window.localStorage.getItem("rivalmap:workspace-theme");
    const cachedSettings = window.localStorage.getItem("rivalmap:workspace-settings-cache");
    if (cachedSettings) {
      try {
        const parsed = JSON.parse(cachedSettings);
        if (parsed && allowedThemes.includes(parsed.theme)) selectedTheme = parsed.theme;
      } catch {}
    }
    if (selectedTheme && allowedThemes.includes(selectedTheme)) {
      document.documentElement.dataset.theme = selectedTheme;
    }
  } catch {}
})();`;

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
  icons: {
    icon: "https://rivalmap.ai/wp-content/uploads/2026/11/rivalmap-favicon-v2.png",
    shortcut: "https://rivalmap.ai/wp-content/uploads/2026/11/rivalmap-favicon-v2.png",
    apple: "https://rivalmap.ai/wp-content/uploads/2026/11/rivalmap-favicon-v2.png",
  },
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
    <html lang="en" className={`${nunito.variable} ${spaceGrotesk.variable}`} suppressHydrationWarning>
      <body className="antialiased font-sans">
        <Script id="rivalmap-theme-init" strategy="beforeInteractive" dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        {children}
      </body>
    </html>
  );
}
