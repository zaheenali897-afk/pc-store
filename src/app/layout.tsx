import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "PC store", template: "%s | PC store" },
  description: "Gaming PC components.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="min-h-dvh bg-white text-neutral-900 antialiased">{children}</body>
    </html>
  );
}
