import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { VantageProvider } from "@/lib/store";
import "./globals.css";

export const metadata: Metadata = {
  title: "Vantage — Meridian AI Security Operations",
  description: "Internal AI security operations console. Visibility across every layer of the model stack.",
  applicationName: "Vantage",
  keywords: ["AI security", "SOC", "prompt injection", "model security", "MCP", "agent security"],
};

export const viewport: Viewport = {
  themeColor: "#08090b",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const cookieTheme = (await cookies()).get("vantage.theme")?.value;
  const theme = cookieTheme === "light" ? "light" : "dark";
  return (
    <html lang="en" data-theme={theme} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <VantageProvider>{children}</VantageProvider>
      </body>
    </html>
  );
}
