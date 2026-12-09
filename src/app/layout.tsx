import type { Metadata, Viewport } from "next";
import "@fontsource-variable/instrument-sans";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";

export const metadata: Metadata = {
  title: "SENTINEL",
  description: "Your personal command centre.",
  applicationName: "SENTINEL",
  appleWebApp: {
    capable: true,
    title: "SENTINEL",
    statusBarStyle: "black-translucent",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#0a0c10",
  viewportFit: "cover",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-AU" data-mode="day" suppressHydrationWarning>
      <body className="h-full">{children}</body>
    </html>
  );
}
