import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { getSettings } from "@/lib/settings";
import { mediaUrl, siteUrl } from "@/lib/site";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });

export async function generateMetadata(): Promise<Metadata> {
  const { store, seo } = await getSettings();
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `${store.name}: ${seo.title}`, template: `%s | ${store.name}` },
    description: seo.description,
    robots: { index: seo.indexing, follow: seo.indexing },
    openGraph: { siteName: store.name, type: "website", images: [seo.imageId ? mediaUrl(seo.imageId) : "/scenes/share.jpg"] },
    twitter: { card: "summary_large_image" },
  };
}

export async function generateViewport(): Promise<Viewport> {
  const { theme } = await getSettings();
  return { themeColor: theme.background, viewportFit: "cover" };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { theme } = await getSettings();
  const colours = {
    "--ground": theme.background,
    "--surface": theme.surface,
    "--primary": theme.primary,
    "--accent": theme.accent,
    "--glow": theme.glow,
    "--ink": theme.text,
    "--muted": theme.muted,
  } as React.CSSProperties;

  return (
    <html lang="en" className={archivo.variable} style={colours}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
