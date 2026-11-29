"use client";
import { create } from "zustand";
import type { AdminUser } from "@/lib/adminApi";

type AdminStore = {
  user: AdminUser | null;
  ready: boolean;
  setUser: (u: AdminUser | null) => void;
  setReady: (r: boolean) => void;
};

export const useAdminStore = create<AdminStore>((set) => ({
  user: null,
  ready: false,
  setUser: (user) => set({ user }),
  setReady: (ready) => set({ ready }),
}));
