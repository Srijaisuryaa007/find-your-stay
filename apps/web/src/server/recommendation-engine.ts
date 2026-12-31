import type { ListingRecord } from "./listings-service";

export interface RecommendationInput {
  budgetMax?: number;
  lat?: number;
  lng?: number;
  preferredCity?: string;
  occupation?: "student" | "working_professional" | "other";
  genderPref?: "boys" | "girls" | "any";
  // Optional features — user selects only if needed
  foodIncluded?: boolean;
  ac?: boolean;
  wifi?: boolean;
  attachedBathroom?: boolean;
  parking?: boolean;
  limit?: number;
}

export interface RecommendedListing extends ListingRecord {
  matchScore: number;
  distanceKm: number | null;
  matchReasons: string[];
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export function scoreAndRankListings(
  listings: ListingRecord[],
  input: RecommendationInput,
): RecommendedListing[] {
  const optionalKeys = (
    [
      ["foodIncluded", "Food"],
      ["ac", "AC"],
      ["wifi", "WiFi"],
      ["attachedBathroom", "Attached Bath"],
      ["parking", "Parking"],
    ] as const
  ).filter(([k]) => Boolean(input[k]));

  const scored: RecommendedListing[] = listings
    .filter((item) => {
      if (item.status !== "vacant") return false;
      if (
        input.genderPref &&
        input.genderPref !== "any" &&
        item.genderPref !== "any" &&
        item.genderPref !== input.genderPref
      ) {
        return false;
      }
      return true;
    })
    .map((item) => {
      let score = 0;
      const reasons: string[] = [];

      // 1. Budget score (max 40)
      if (input.budgetMax !== undefined && input.budgetMax > 0) {
        if (item.rent <= input.budgetMax) {
          score += 40;
          reasons.push(`Within ₹${input.budgetMax.toLocaleString("en-IN")} budget`);
        } else if (item.rent <= input.budgetMax * 1.15) {
          score += 20;
          reasons.push("Close to your budget");
        }
      } else {
        score += 25;
      }

      // 2. Location / Distance score (max 35)
      let distanceKm: number | null = null;
      if (input.lat !== undefined && input.lng !== undefined) {
        distanceKm = Number(haversineKm(input.lat, input.lng, item.lat, item.lng).toFixed(1));
        if (distanceKm <= 2) {
          score += 35;
          reasons.push(`${distanceKm} km away`);
        } else if (distanceKm <= 5) {
          score += 25;
          reasons.push(`${distanceKm} km away`);
        } else if (distanceKm <= 12) {
          score += 12;
          reasons.push(`${distanceKm} km away`);
        }
      } else if (
        input.preferredCity &&
        item.city.toLowerCase() === input.preferredCity.toLowerCase()
      ) {
        score += 30;
        reasons.push(`In ${item.city}`);
      } else {
        score += 15;
      }

      // 3. Occupation & Optional Features (max 25)
      if (input.occupation === "student" && item.studentFriendly) {
        score += 10;
        reasons.push("Student friendly");
      } else if (input.occupation === "working_professional" && item.professionalFriendly) {
        score += 10;
        reasons.push("Working pro friendly");
      } else {
        score += 5;
      }

      if (optionalKeys.length > 0) {
        const perFeature = 15 / optionalKeys.length;
        const matchedLabels: string[] = [];
        for (const [key, label] of optionalKeys) {
          if (item[key]) {
            score += perFeature;
            matchedLabels.push(label);
          }
        }
        if (matchedLabels.length > 0) {
          reasons.push(`Has ${matchedLabels.join(", ")}`);
        }
      } else {
        score += 10;
      }

      if (item.verified) {
        score += 5;
      }

      return {
        ...item,
        matchScore: Math.min(100, Math.round(score)),
        distanceKm,
        matchReasons: reasons.slice(0, 3),
      };
    });

  scored.sort((a, b) => b.matchScore - a.matchScore || a.rent - b.rent);
  return scored.slice(0, input.limit ?? 10);
}
