"use client";

import { useQuery } from "@tanstack/react-query";
import type { SeedListingRecord } from "@stayfinder/db";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { ListingCard } from "@/components/listings/listing-card";
import { useSavedStore } from "@/stores/saved-store";

export default function SavedPage() {
  const savedIds = useSavedStore((s) => s.ids);
  const clear = useSavedStore((s) => s.clear);

  const { data } = useQuery<{ items: SeedListingRecord[] }>({
    queryKey: ["saved-listings-pool"],
    queryFn: async () => {
      const res = await fetch("/api/listings?limit=50");
      return res.json();
    },
  });

  const savedListings = (data?.items ?? []).filter((item) => savedIds.includes(item.id));

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Saved Shortlist</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Rooms you shortlisted for visits ({savedIds.length}).
          </p>
        </div>
        {savedIds.length > 0 ? (
          <Button variant="outline" size="sm" onClick={clear}>
            Clear all
          </Button>
        ) : null}
      </div>

      {savedListings.length === 0 ? (
        <EmptyState
          title="No saved rooms yet"
          description="Tap the heart icon on any PG, single room, or 1RK to save it here."
          actionLabel="Explore rooms"
          actionHref="/search"
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {savedListings.map((item) => (
            <ListingCard key={item.id} listing={item} />
          ))}
        </div>
      )}
    </main>
  );
}
