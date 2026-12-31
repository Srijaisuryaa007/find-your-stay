import { describe, expect, it } from "vitest";
import { CreateLeadSchema, SearchFiltersSchema } from "@stayfinder/validators";
import { scoreAndRankListings } from "../server/recommendation-engine";
import type { ListingRecord } from "../server/listings-service";

describe("StayFinder Validators", () => {
  it("validates SearchFiltersSchema defaults and coerces numbers", () => {
    const parsed = SearchFiltersSchema.parse({
      city: "Chennai",
      maxRent: "12000",
      foodIncluded: "true",
    });
    expect(parsed.city).toBe("Chennai");
    expect(parsed.maxRent).toBe(12000);
    expect(parsed.foodIncluded).toBe(true);
    expect(parsed.limit).toBe(20);
  });

  it("rejects negative rent in SearchFiltersSchema", () => {
    const res = SearchFiltersSchema.safeParse({ minRent: -500 });
    expect(res.success).toBe(false);
  });

  it("validates Indian mobile numbers in CreateLeadSchema", () => {
    const valid = CreateLeadSchema.safeParse({
      propertyId: "10000000-0000-4000-8000-000000000001",
      phone: "9876543210",
      message: "Interested in single sharing room",
    });
    expect(valid.success).toBe(true);

    const invalid = CreateLeadSchema.safeParse({
      propertyId: "10000000-0000-4000-8000-000000000001",
      phone: "12345",
      message: "Interested",
    });
    expect(invalid.success).toBe(false);
  });

  it("ranks rooms by budget, proximity, and optional features", () => {
    const base: Omit<ListingRecord, "id" | "title" | "rent" | "lat" | "lng" | "ac" | "foodIncluded"> = {
      ownerId: "u1",
      ownerName: "Owner",
      ownerType: "owner",
      ownerPhone: "+919840000001",
      ownerVerified: true,
      type: "pg",
      description: "Clean room",
      deposit: 10000,
      genderPref: "any",
      sharing: "double",
      furnishing: "fully_furnished",
      wifi: true,
      attachedBathroom: true,
      parking: false,
      studentFriendly: true,
      professionalFriendly: true,
      availableFrom: "2026-12-01",
      status: "vacant",
      city: "Chennai",
      area: "Velachery",
      address: "Velachery Main Road",
      houseRules: [],
      verified: true,
      viewsCount: 10,
      images: [],
      nearbyHubs: [],
      createdAt: new Date().toISOString(),
    };

    const candidates: ListingRecord[] = [
      {
        ...base,
        id: "far-expensive",
        title: "Far Expensive PG",
        rent: 18000,
        lat: 13.085,
        lng: 80.21,
        ac: false,
        foodIncluded: false,
      },
      {
        ...base,
        id: "best-match",
        title: "Best Match PG",
        rent: 9500,
        lat: 12.976,
        lng: 80.221,
        ac: true,
        foodIncluded: true,
      },
    ];

    const ranked = scoreAndRankListings(candidates, {
      budgetMax: 11000,
      lat: 12.9756,
      lng: 80.2207,
      occupation: "student",
      ac: true,
      foodIncluded: true,
    });

    expect(ranked[0]?.id).toBe("best-match");
    expect(ranked[0]?.matchScore).toBeGreaterThan(ranked[1]?.matchScore ?? 0);
    expect(ranked[0]?.matchReasons.length).toBeGreaterThan(0);
  });
});
