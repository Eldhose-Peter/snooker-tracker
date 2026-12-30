import type { Metadata, Viewport } from "next";
import { FirebasePerformanceInit } from "@/components/telemetry/FirebasePerformanceInit";
import "./globals.css";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

export const metadata: Metadata = {
  title: "SnookerTrack • Live Scorer & Group Leaderboard",
  description: "Live snooker scoring engine, points remaining math, foul handling, and friend group rankings.",
  applicationName: "SnookerTrack",
  icons: {
    icon: [
      { url: `${basePath}/icon-192.png`, sizes: "192x192", type: "image/png" },
      { url: `${basePath}/icon-512.png`, sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: `${basePath}/icon-192.png`, sizes: "192x192", type: "image/png" },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "SnookerTrack",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <meta name="text-scale" content="scale" />
        <link rel="dns-prefetch" href="https://api.dicebear.com" />
      </head>
      <body className="min-h-full flex flex-col">
        <FirebasePerformanceInit />
        {children}
      </body>
    </html>
  );
}
