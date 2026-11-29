import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Item } from "@/lib/api";

const MAX = 20;

type PickItem = Pick<Item, "id" | "k" | "slug" | "n" | "l" | "t" | "p" | "in" | "a" | "c" | "img">;

type PicksStore = {
  items: PickItem[];
  addItem: (item: PickItem) => void;
  removeItem: (id: number, k: "plant" | "pot") => void;
  clearItems: () => void;
  hasItem: (id: number, k: "plant" | "pot") => boolean;
};

export const usePicksStore = create<PicksStore>()(
  persist(
    (set, get) => ({
      items: [],
      addItem: (item) => {
        if (!item.in) return;
        const { items } = get();
        if (items.some((x) => x.id === item.id && x.k === item.k)) return;
        if (items.length >= MAX) return;
        set({ items: [...items, item] });
      },
      removeItem: (id, k) =>
        set((s) => ({ items: s.items.filter((x) => !(x.id === id && x.k === k)) })),
      clearItems: () => set({ items: [] }),
      hasItem: (id, k) => get().items.some((x) => x.id === id && x.k === k),
    }),
    {
      name: "belur-picks",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
    }
  )
);
