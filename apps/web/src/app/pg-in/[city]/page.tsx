import type { Metadata } from "next";
import { ListingCard } from "@/components/listings/listing-card";
import { searchListings } from "@/server/listings-service";

export const revalidate = 3600;

function titleCase(str: string) {
  return decodeURIComponent(str)
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ city: string }>;
}): Promise<Metadata> {
  const { city } = await params;
  const c = titleCase(city);
  return {
    title: `Best PGs & Shared Rooms in ${c} | StayFinder`,
    description: `Find boys PG, girls PG, and co-living spaces in ${c} with food, WiFi, and AC.`,
  };
}

export default async function PgInCityPage({
  params,
}: {
  params: Promise<{ city: string }>;
}) {
  const { city } = await params;
  const cityLabel = titleCase(city);
  const { items, total } = await searchListings({ city: cityLabel, type: "pg", limit: 24 });

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
        PGs &amp; Co-living in {cityLabel}
      </h1>
      <p className="mt-1.5 text-sm text-muted-foreground">
        {total} PG options with transparent deposits and verified owners.
      </p>

      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <ListingCard key={item.id} listing={item} />
        ))}
      </div>
    </main>
  );
}
