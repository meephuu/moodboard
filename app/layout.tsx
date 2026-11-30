import type { Metadata, Viewport } from "next";
import { fontVariables } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "moodboard",
  description: "Collect what moves you. Images, type, color and drawings on as many boards as you like.",
  applicationName: "moodboard",
  appleWebApp: { title: "moodboard", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

/**
 * Frosted-glass blur for `.glass` / `.glass-strong` (see globals.css).
 * Shipped raw on purpose: Next's CSS compiler (Lightning CSS) rewrites `backdrop-filter`
 * to only `-webkit-backdrop-filter`, which Chrome ignores — so the blur silently vanished.
 */
const GLASS_FILTERS = `
.glass::before{-webkit-backdrop-filter:blur(var(--glass-blur)) saturate(180%);backdrop-filter:blur(var(--glass-blur)) saturate(180%)}
.glass-strong::before{-webkit-backdrop-filter:blur(var(--glass-blur-strong)) saturate(180%);backdrop-filter:blur(var(--glass-blur-strong)) saturate(180%)}
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fontVariables} h-full antialiased`}>
      <head>
        <style>{GLASS_FILTERS}</style>
      </head>
      {/* Extensions (e.g. color pickers) inject attributes on <body>; don't warn about those. */}
      <body className="min-h-full" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
