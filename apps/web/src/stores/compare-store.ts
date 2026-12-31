"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { toast } from "sonner";

interface CompareState {
  ids: string[];
  toggle: (id: string) => void;
  remove: (id: string) => void;
  clear: () => void;
}

export const useCompareStore = create<CompareState>()(
  persist(
    (set, get) => ({
      ids: [],
      toggle: (id) => {
        const current = get().ids;
        if (current.includes(id)) {
          set({ ids: current.filter((item) => item !== id) });
          return;
        }
        if (current.length >= 3) {
          toast.error("You can compare up to 3 listings at a time.");
          return;
        }
        set({ ids: [...current, id] });
        toast.success("Added to comparison");
      },
      remove: (id) => set((state) => ({ ids: state.ids.filter((item) => item !== id) })),
      clear: () => set({ ids: [] }),
    }),
    { name: "stayfinder-compare" },
  ),
);
