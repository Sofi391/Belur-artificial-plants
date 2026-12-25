import type { Metadata } from "next";
import HomeClient from "@/components/HomeClient";
import { fetchPlants, fetchPots, type Item } from "@/lib/api";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Artificial Plants & Pots in Ethiopia",
  description: "Shop artificial indoor plants, artificial trees, and decorative pots in Addis Ababa, Ethiopia. Clear sizes and ETB prices from Belur.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Belur | Artificial Plants & Pots in Ethiopia",
    url: "/",
  },
};

export default async function Home() {
  let plants: Item[] = [];
  let pots: Item[] = [];
  let initialError: string | undefined;
  try {
    [plants, pots] = await Promise.all([fetchPlants(), fetchPots()]);
  } catch (e) {
    initialError = e instanceof Error ? e.message : "Could not load the catalogue.";
  }
  return <HomeClient initialPlants={plants} initialPots={pots} initialError={initialError} />;
}
