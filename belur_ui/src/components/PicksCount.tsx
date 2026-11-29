"use client";

import { useEffect, useState } from "react";
import { usePicksStore } from "@/stores/picksStore";

export default function PicksCount() {
  const [hydrated, setHydrated] = useState(false);
  const count = usePicksStore((s) => s.items.length);

  useEffect(() => {
    usePicksStore.persist.rehydrate();
    setHydrated(true);
  }, []);

  if (!hydrated || count === 0) return null;
  return <span className="cnt">{count}</span>;
}
