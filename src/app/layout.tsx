import type { Metadata, Viewport } from "next";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { AppShell } from "@/components/ui/AppShell";
import { VoiceSessionProvider } from "@/components/coach/VoiceSession";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://nexusgg.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "NexusGG — Competitive Fortnite Grind HUD & AI Coach", template: "%s • NexusGG" },
  description: "Daily grind heatmap, 4-view training calendar, Discord-style AI War Room coach with live voice, drop maps, PR decay tracking and FNCS squad tools. Developed by @SELAHH.",
  applicationName: "NexusGG",
  authors: [{ name: "@SELAHH" }],
  creator: "@SELAHH",
  manifest: "/manifest.json",
  appleWebApp: { capable: true, title: "NexusGG", statusBarStyle: "black-translucent" },
  icons: { icon: "/icons/icon.svg", apple: "/icons/icon.svg" },
  openGraph: { title: "NexusGG", description: "Competitive Fortnite grind HUD & AI coach — Developed by @SELAHH", type: "website" },
};

export const viewport: Viewport = {
  themeColor: "#0D0E11",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Rajdhani:wght@600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="antialiased">
        <StoreProvider>
          <VoiceSessionProvider>
            <AppShell>{children}</AppShell>
          </VoiceSessionProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
