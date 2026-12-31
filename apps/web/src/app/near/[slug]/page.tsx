import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HUBS } from "@stayfinder/db";
import { ListingCard } from "@/components/listings/listing-card";
import { searchListings } from "@/server/listings-service";

export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const hub = HUBS.find((h) => h.slug === slug);
  if (!hub) return { title: "Nearby Rooms | StayFinder" };

  return {
    title: `Rooms & PGs near ${hub.name}, ${hub.city} | StayFinder`,
    description: `Vacant PGs, single rooms, and 1RK flats within 5 km of ${hub.name} (${hub.area}, ${hub.city}).`,
  };
}

export default async function NearHubPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const hub = HUBS.find((h) => h.slug === slug);
  if (!hub) notFound();

  const { items, total } = await searchListings({
    lat: hub.lat,
    lng: hub.lng,
    radiusKm: 5,
    limit: 24,
  });

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
        Rooms &amp; PGs near {hub.name}
      </h1>
      <p className="mt-1.5 text-sm text-muted-foreground">
        {total} vacant stays within 5 km of {hub.name} ({hub.area}, {hub.city}).
      </p>

      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <ListingCard key={item.id} listing={item} />
        ))}
      </div>
    </main>
  );
}
