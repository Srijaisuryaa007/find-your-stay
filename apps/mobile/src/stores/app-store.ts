import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { PropertyType, GenderPref, SharingType, Furnishing, UserRole } from "@stayfinder/validators";

export interface MobileFilters {
  q: string;
  city: string;
  type: PropertyType | "";
  genderPref: GenderPref | "";
  sharing: SharingType | "";
  furnishing: Furnishing | "";
  maxRent: number | null;
  foodIncluded: boolean;
  ac: boolean;
  wifi: boolean;
  attachedBathroom: boolean;
  parking: boolean;
  studentFriendly: boolean;
  professionalFriendly: boolean;
}

export const DEFAULT_FILTERS: MobileFilters = {
  q: "",
  city: "",
  type: "",
  genderPref: "",
  sharing: "",
  furnishing: "",
  maxRent: null,
  foodIncluded: false,
  ac: false,
  wifi: false,
  attachedBathroom: false,
  parking: false,
  studentFriendly: false,
  professionalFriendly: false,
};

export interface MobileUser {
  id: string;
  phone: string;
  email?: string | null;
  name: string;
  role: UserRole;
  occupation?: "student" | "working_professional" | "other" | null;
  collegeOrCompany?: string | null;
  preferredCity?: string | null;
  budgetMax?: number | null;
}

interface AppState {
  savedIds: string[];
  compareIds: string[];
  filters: MobileFilters;
  user: MobileUser | null;
  authToken: string | null;
  language: "en" | "hi" | "ta";
  onboardingIntent: "seeker" | "owner" | null;
  lastInquiryPhone: string | null;
  hasHydrated: boolean;
  toggleSaved: (id: string) => void;
  toggleCompare: (id: string) => { ok: boolean; reason?: string };
  removeCompare: (id: string) => void;
  clearCompare: () => void;
  setFilters: (patch: Partial<MobileFilters>) => void;
  resetFilters: () => void;
  setUser: (user: MobileUser | null) => void;
  setAuthToken: (token: string | null) => void;
  setLanguage: (lang: "en" | "hi" | "ta") => void;
  setOnboardingIntent: (intent: "seeker" | "owner" | null) => void;
  setLastInquiryPhone: (phone: string | null) => void;
  setHasHydrated: (hydrated: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      savedIds: [],
      compareIds: [],
      filters: DEFAULT_FILTERS,
      user: null,
      authToken: null,
      language: "en",
      onboardingIntent: null,
      lastInquiryPhone: null,
      hasHydrated: false,
      toggleSaved: (id) =>
        set((s) => ({
          savedIds: s.savedIds.includes(id)
            ? s.savedIds.filter((x) => x !== id)
            : [...s.savedIds, id],
        })),
      toggleCompare: (id) => {
        const current = get().compareIds;
        if (current.includes(id)) {
          set({ compareIds: current.filter((x) => x !== id) });
          return { ok: true };
        }
        if (current.length >= 3) {
          return { ok: false, reason: "You can compare up to 3 listings at a time." };
        }
        set({ compareIds: [...current, id] });
        return { ok: true };
      },
      removeCompare: (id) =>
        set((s) => ({ compareIds: s.compareIds.filter((x) => x !== id) })),
      clearCompare: () => set({ compareIds: [] }),
      setFilters: (patch) =>
        set((s) => ({ filters: { ...s.filters, ...patch } })),
      resetFilters: () => set({ filters: DEFAULT_FILTERS }),
      setUser: (user) =>
        set({
          user,
          ...(user ? {} : { authToken: null, lastInquiryPhone: null }),
        }),
      setAuthToken: (authToken) => set({ authToken }),
      setLanguage: (language) => set({ language }),
      setOnboardingIntent: (onboardingIntent) => set({ onboardingIntent }),
      setLastInquiryPhone: (lastInquiryPhone) => set({ lastInquiryPhone }),
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),
    }),
    {
      name: "stayfinder-mobile-v1",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        savedIds: state.savedIds,
        compareIds: state.compareIds,
        filters: state.filters,
        user: state.user,
        authToken: state.authToken,
        language: state.language,
        onboardingIntent: state.onboardingIntent,
        lastInquiryPhone: state.lastInquiryPhone,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
