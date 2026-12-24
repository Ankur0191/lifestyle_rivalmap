import type { Metadata } from "next";
// Bundle the font assets via npm instead of downloading them during next build.
import "@fontsource-variable/nunito";
import "@fontsource-variable/space-grotesk";
import "./globals.css";
import Script from "next/script";
import { WORKSPACE_THEME_IDS } from "@/lib/workspace/settings";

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

export const metadata: Metadata = {
  title: "RivalMap | Intel",
  description: "Executive competitive intelligence platform",
  icons: {
    icon: [{ url: "/rivalmap-mark.svg?v=3", type: "image/svg+xml" }],
    shortcut: ["/rivalmap-mark.svg?v=3"],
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
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased font-sans">
        <Script id="rivalmap-theme-init" strategy="beforeInteractive" dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        {children}
      </body>
    </html>
  );
}
