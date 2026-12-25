import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import DetailPage from "@/components/DetailPage";
import JsonLd from "@/components/JsonLd";
import { fetchPlantBySlug, type Item } from "@/lib/api";
import { breadcrumbJsonLd, productJsonLd, productMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

const getPlant = cache((slug: string) => fetchPlantBySlug(slug));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const item = await getPlant(slug).catch(() => null);
  if (!item) return { title: "Plant not found", robots: { index: false, follow: false } };
  return productMetadata(item);
}

export default async function PlantDetail({ params }: Props) {
  const { slug } = await params;
  let item: Item | null = null;
  let initialError: string | undefined;
  try {
    item = await getPlant(slug);
  } catch (e) {
    initialError = e instanceof Error ? e.message : "Could not load this product.";
  }
  if (!item && initialError === undefined) notFound();

  return (
    <>
      {item && <JsonLd data={productJsonLd(item)} />}
      {item && <JsonLd data={breadcrumbJsonLd(item)} />}
      <DetailPage slug={slug} kind="plant" initialItem={item} initialError={initialError} />
    </>
  );
}
