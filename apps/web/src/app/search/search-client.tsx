"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { parseAsBoolean, parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { List, Map as MapIcon, SlidersHorizontal } from "lucide-react";
import type { SeedListingRecord } from "@stayfinder/db";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { ListingCard } from "@/components/listings/listing-card";
import { MapView } from "@/components/search/map-view";
import { SearchBar } from "@/components/search/search-bar";

const filterParsers = {
  q: parseAsString.withDefault(""),
  city: parseAsString.withDefault(""),
  area: parseAsString.withDefault(""),
  type: parseAsString.withDefault(""),
  genderPref: parseAsString.withDefault(""),
  sharing: parseAsString.withDefault(""),
  furnishing: parseAsString.withDefault(""),
  maxRent: parseAsInteger,
  foodIncluded: parseAsBoolean.withDefault(false),
  ac: parseAsBoolean.withDefault(false),
  wifi: parseAsBoolean.withDefault(false),
  attachedBathroom: parseAsBoolean.withDefault(false),
  parking: parseAsBoolean.withDefault(false),
  studentFriendly: parseAsBoolean.withDefault(false),
  professionalFriendly: parseAsBoolean.withDefault(false),
  availableFrom: parseAsString.withDefault(""),
};

export function SearchClient() {
  const [filters, setFilters] = useQueryStates(filterParsers);
  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [cursor, setCursor] = useState<string | null>(null);

  const queryString = (() => {
    const p = new URLSearchParams();
    if (filters.q) p.set("q", filters.q);
    if (filters.city) p.set("city", filters.city);
    if (filters.area) p.set("area", filters.area);
    if (filters.type) p.set("type", filters.type);
    if (filters.genderPref) p.set("genderPref", filters.genderPref);
    if (filters.sharing) p.set("sharing", filters.sharing);
    if (filters.furnishing) p.set("furnishing", filters.furnishing);
    if (filters.maxRent) p.set("maxRent", String(filters.maxRent));
    if (filters.foodIncluded) p.set("foodIncluded", "true");
    if (filters.ac) p.set("ac", "true");
    if (filters.wifi) p.set("wifi", "true");
    if (filters.attachedBathroom) p.set("attachedBathroom", "true");
    if (filters.parking) p.set("parking", "true");
    if (filters.studentFriendly) p.set("studentFriendly", "true");
    if (filters.professionalFriendly) p.set("professionalFriendly", "true");
    if (filters.availableFrom) p.set("availableFrom", filters.availableFrom);
    if (cursor) p.set("cursor", cursor);
    p.set("limit", "18");
    return p.toString();
  })();

  const { data, isLoading } = useQuery<{
    items: SeedListingRecord[];
    total: number;
    nextCursor: string | null;
  }>({
    queryKey: ["listings", queryString],
    queryFn: async () => {
      const res = await fetch(`/api/listings?${queryString}`);
      if (!res.ok) throw new Error("Failed to fetch listings");
      return res.json();
    },
  });

  function clearAll() {
    setCursor(null);
    void setFilters({
      q: "",
      city: "",
      area: "",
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
      availableFrom: "",
    });
  }

  const filterForm = (
    <div className="space-y-5 text-sm">
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          City
        </label>
        <select
          value={filters.city}
          onChange={(e) => {
            setCursor(null);
            void setFilters({ city: e.target.value });
          }}
          className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm"
        >
          <option value="">All Cities</option>
          <option value="Chennai">Chennai</option>
          <option value="Bengaluru">Bengaluru</option>
          <option value="Pune">Pune</option>
        </select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Property Type
        </label>
        <select
          value={filters.type}
          onChange={(e) => {
            setCursor(null);
            void setFilters({ type: e.target.value });
          }}
          className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm"
        >
          <option value="">All Types</option>
          <option value="pg">PG / Co-living</option>
          <option value="single_room">Single Room</option>
          <option value="one_rk">1RK (Room + Kitchen)</option>
          <option value="one_bhk">1BHK Flat</option>
          <option value="two_bhk_shared">2BHK Shared</option>
          <option value="hostel">Hostel</option>
        </select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Max Monthly Rent: {filters.maxRent ? `₹${filters.maxRent.toLocaleString("en-IN")}` : "Any"}
        </label>
        <input
          type="range"
          min={5000}
          max={30000}
          step={1000}
          value={filters.maxRent ?? 30000}
          onChange={(e) => {
            setCursor(null);
            const val = Number(e.target.value);
            void setFilters({ maxRent: val === 30000 ? null : val });
          }}
          className="w-full accent-emerald-600"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Gender
          </label>
          <select
            value={filters.genderPref}
            onChange={(e) => void setFilters({ genderPref: e.target.value })}
            className="h-10 w-full rounded-xl border border-input bg-card px-2.5 text-sm"
          >
            <option value="">Any</option>
            <option value="boys">Boys</option>
            <option value="girls">Girls</option>
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Sharing
          </label>
          <select
            value={filters.sharing}
            onChange={(e) => void setFilters({ sharing: e.target.value })}
            className="h-10 w-full rounded-xl border border-input bg-card px-2.5 text-sm"
          >
            <option value="">Any</option>
            <option value="single">Single</option>
            <option value="double">Double</option>
            <option value="triple">Triple</option>
            <option value="private">Private</option>
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Furnishing
        </label>
        <select
          value={filters.furnishing}
          onChange={(e) => void setFilters({ furnishing: e.target.value })}
          className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm"
        >
          <option value="">Any</option>
          <option value="fully_furnished">Fully Furnished</option>
          <option value="semi_furnished">Semi Furnished</option>
          <option value="unfurnished">Unfurnished</option>
        </select>
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Amenities &amp; Preferences
        </p>
        <div className="space-y-2">
          {(
            [
              ["foodIncluded", "Food Included"],
              ["ac", "AC"],
              ["wifi", "High-Speed WiFi"],
              ["attachedBathroom", "Attached Bathroom"],
              ["parking", "Parking"],
              ["studentFriendly", "Student Friendly"],
              ["professionalFriendly", "Working Professional Friendly"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex items-center gap-2.5 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(filters[key])}
                onChange={(e) => void setFilters({ [key]: e.target.checked })}
                className="h-4 w-4 rounded border-input accent-emerald-600"
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </div>

      <Button variant="outline" className="w-full" onClick={clearAll}>
        Reset all filters
      </Button>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      {/* Top Search & View Toggle */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchBar defaultValue={filters.q} className="max-w-xl" />

        <div className="flex items-center justify-between gap-2 sm:justify-end">
          <Button
            variant="outline"
            size="default"
            className="gap-2 lg:hidden"
            onClick={() => setMobileFilterOpen(true)}
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </Button>

          <div className="inline-flex rounded-xl border border-border bg-card p-1">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                viewMode === "list"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground"
              }`}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode("map")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                viewMode === "map"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground"
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              Map
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mt-6 grid gap-6 lg:grid-cols-[280px_1fr]">
        <aside className="hidden rounded-xl border border-border bg-card p-5 lg:block h-fit sticky top-20">
          <h2 className="mb-4 text-sm font-semibold">Filters</h2>
          {filterForm}
        </aside>

        <div>
          <div className="mb-4 flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {isLoading ? "Searching rooms..." : `${data?.total ?? 0} vacant rooms found`}
            </p>
          </div>

          {isLoading ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="space-y-3 rounded-xl border border-border p-3">
                  <Skeleton className="aspect-[16/10] w-full" />
                  <Skeleton className="h-5 w-1/2" />
                  <Skeleton className="h-4 w-3/4" />
                </div>
              ))}
            </div>
          ) : !data || data.items.length === 0 ? (
            <EmptyState
              title="No matching rooms found"
              description="Try widening your budget, removing a filter, or searching a nearby area."
              actionLabel="Reset filters"
              onAction={clearAll}
            />
          ) : viewMode === "map" ? (
            <MapView listings={data.items} />
          ) : (
            <>
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {data.items.map((item) => (
                  <ListingCard key={item.id} listing={item} />
                ))}
              </div>

              {data.nextCursor ? (
                <div className="mt-8 flex justify-center">
                  <Button
                    variant="outline"
                    onClick={() => setCursor(data.nextCursor)}
                  >
                    Load next page
                  </Button>
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>

      {/* Mobile Bottom Sheet Filters */}
      <Modal
        open={mobileFilterOpen}
        onOpenChange={setMobileFilterOpen}
        title="Filter Rooms & PGs"
        side="bottom"
      >
        {filterForm}
        <Button className="mt-4 w-full" onClick={() => setMobileFilterOpen(false)}>
          Show Results
        </Button>
      </Modal>
    </div>
  );
}
