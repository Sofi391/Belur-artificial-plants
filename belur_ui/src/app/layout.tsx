import type { Metadata } from "next";
import { Lora, DM_Sans } from "next/font/google";
import JsonLd from "@/components/JsonLd";
import { SITE_URL } from "@/lib/data";
import { organizationJsonLd } from "@/lib/seo";
import "./globals.css";

const lora = Lora({ subsets: ["latin"], weight: ["500", "600"], variable: "--font-lora" });
const dmSans = DM_Sans({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--font-dm-sans" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Belur | Artificial Plants & Pots in Ethiopia",
    template: "%s | Belur",
  },
  description: "Artificial indoor plants, artificial trees, and decorative pots in Addis Ababa, Ethiopia. Clear sizes and prices in ETB.",
  applicationName: "Belur",
  openGraph: {
    siteName: "Belur",
    locale: "en_ET",
    type: "website",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${lora.variable} ${dmSans.variable}`}>
      <body>
        <JsonLd data={organizationJsonLd} />
        {children}
      </body>
    </html>
  );
}
