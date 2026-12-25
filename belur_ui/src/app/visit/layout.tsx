import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Visit Belur | Artificial Plants & Pots in Addis Ababa",
  description: "Visit Belur in Addis Ababa, Ethiopia to see our artificial indoor plants, artificial trees, and decorative pots in person.",
  alternates: { canonical: "/visit" },
  openGraph: {
    title: "Visit Belur | Artificial Plants & Pots in Addis Ababa",
    url: "/visit",
  },
};

export default function VisitLayout({ children }: { children: React.ReactNode }) {
  return children;
}
