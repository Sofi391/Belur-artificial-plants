import type { Metadata } from "next";
import type { Item } from "./api";
import { SITE_URL } from "./data";

function truncate(text: string, max: number): string {
  const clean = text.trim().replace(/\s+/g, " ");
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

export function productPath(item: Pick<Item, "k" | "slug">): string {
  return `/${item.k === "plant" ? "plants" : "pots"}/${encodeURIComponent(item.slug)}`;
}

export function productUrl(item: Pick<Item, "k" | "slug">): string {
  return `${SITE_URL}${productPath(item)}`;
}

export function productMetadata(item: Item): Metadata {
  const kind = item.k === "plant" ? "Artificial Plant" : "Decorative Pot";
  const base = item.d?.trim()
    ? `${item.n}: ${item.d}`
    : `${item.n} — ${kind.toLowerCase()} from Belur in Addis Ababa, Ethiopia.`;
  const description = truncate(
    `${base.replace(/[.!?]+$/, "")} - ${item.p.toLocaleString("en-US")} ETB, ${item.in ? "in stock" : "out of stock"}.`,
    200
  );

  return {
    title: `${item.n} — ${kind} in Ethiopia`,
    description,
    alternates: { canonical: productPath(item) },
    openGraph: {
      title: `${item.n} — Belur`,
      description,
      url: productUrl(item),
      type: "website",
      ...(item.img ? { images: [item.img] } : {}),
    },
  };
}

export function productJsonLd(item: Item): Record<string, unknown> {
  const url = productUrl(item);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: item.n,
    brand: { "@type": "Brand", name: "Belur" },
    ...(item.d?.trim() ? { description: item.d.trim() } : {}),
    ...((item.imgs.length || item.img)
      ? { image: item.imgs.length ? item.imgs : [item.img] }
      : {}),
    category: item.k === "plant" ? item.t || "Artificial plants" : "Decorative pots",
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "ETB",
      price: item.p.toFixed(2),
      availability: item.in ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };
}

export function breadcrumbJsonLd(item: Item): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: item.n, item: productUrl(item) },
    ],
  };
}

export const organizationJsonLd: Record<string, unknown> = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Belur",
  url: SITE_URL,
  logo: `${SITE_URL}/logo.jpg`,
  description: "Artificial indoor plants, artificial trees, and decorative pots in Addis Ababa, Ethiopia.",
};
