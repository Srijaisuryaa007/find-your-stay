import type { Metadata } from "next";
import { ListingCard } from "@/components/listings/listing-card";
import { EmptyState } from "@/components/ui/empty-state";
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
  params: Promise<{ city: string; area: string }>;
}): Promise<Metadata> {
  const { city, area } = await params;
  const c = titleCase(city);
  const a = titleCase(area);
  return {
    title: `Rooms & PGs in ${a}, ${c} | StayFinder`,
    description: `Browse verified vacant PGs, single rooms, 1RK and shared flats in ${a}, ${c}. Direct owner contact.`,
  };
}

export default async function RoomsInAreaPage({
  params,
}: {
  params: Promise<{ city: string; area: string }>;
}) {
  const { city, area } = await params;
  const cityLabel = titleCase(city);
  const areaLabel = titleCase(area);
  const { items, total } = await searchListings({ city: cityLabel, area: areaLabel, limit: 24 });

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
        Rooms &amp; PGs in {areaLabel}, {cityLabel}
      </h1>
      <p className="mt-1.5 text-sm text-muted-foreground">
        {total} verified vacant rooms available for students &amp; working professionals.
      </p>

      <div className="mt-6">
        {items.length === 0 ? (
          <EmptyState
            title={`No listings found in ${areaLabel}`}
            description="Browse all nearby areas in this city."
            actionLabel={`Explore ${cityLabel}`}
            actionHref={`/pg-in/${city.toLowerCase()}`}
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <ListingCard key={item.id} listing={item} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
