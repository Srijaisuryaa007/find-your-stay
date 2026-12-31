"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { CheckCircle2, Heart, MapPin, Scale, Users, Utensils, Wifi, Wind } from "lucide-react";
import type { SeedListingRecord } from "@stayfinder/db";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useCompareStore } from "@/stores/compare-store";
import { useSavedStore } from "@/stores/saved-store";

const TYPE_LABELS: Record<SeedListingRecord["type"], string> = {
  pg: "PG",
  single_room: "Single Room",
  one_rk: "1RK",
  one_bhk: "1BHK",
  two_bhk_shared: "2BHK Shared",
  hostel: "Hostel",
};

export function ListingCard({ listing }: { listing: SeedListingRecord }) {
  const savedIds = useSavedStore((s) => s.ids);
  const toggleSaved = useSavedStore((s) => s.toggle);
  const compareIds = useCompareStore((s) => s.ids);
  const toggleCompare = useCompareStore((s) => s.toggle);

  const isSaved = savedIds.includes(listing.id);
  const isCompared = compareIds.includes(listing.id);

  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ duration: 0.18 }}
      className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xs transition-shadow hover:shadow-md"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
        <Link href={`/listings/${listing.id}`} className="block h-full w-full">
          <Image
            src={listing.images[0] ?? "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=900&q=80"}
            alt={listing.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </Link>

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {listing.status === "vacant" ? (
            <Badge variant="emerald">Vacant now</Badge>
          ) : (
            <Badge variant="amber">Occupied</Badge>
          )}
          <Badge variant="outline" className="bg-card/90 backdrop-blur-xs">
            {TYPE_LABELS[listing.type]}
          </Badge>
        </div>

        <div className="absolute right-3 top-3 flex gap-1.5">
          <button
            type="button"
            aria-label={isSaved ? "Remove from saved" : "Save listing"}
            onClick={() => toggleSaved(listing.id)}
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-full border border-border/60 bg-card/90 backdrop-blur-xs transition-colors cursor-pointer",
              isSaved ? "text-red-500" : "text-foreground hover:bg-card",
            )}
          >
            <Heart className={cn("h-4 w-4", isSaved && "fill-current")} />
          </button>
          <button
            type="button"
            aria-label={isCompared ? "Remove from compare" : "Compare listing"}
            onClick={() => toggleCompare(listing.id)}
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-full border border-border/60 bg-card/90 backdrop-blur-xs transition-colors cursor-pointer",
              isCompared ? "text-primary" : "text-foreground hover:bg-card",
            )}
          >
            <Scale className="h-4 w-4" />
          </button>
        </div>
      </div>

      <Link href={`/listings/${listing.id}`} className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-lg font-semibold tracking-tight">
              ₹{listing.rent.toLocaleString("en-IN")}
              <span className="text-xs font-normal text-muted-foreground"> / month</span>
            </p>
            <p className="text-xs text-muted-foreground">
              Deposit ₹{listing.deposit.toLocaleString("en-IN")}
            </p>
          </div>
          {listing.verified ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-[11px] font-medium text-accent-foreground">
              <CheckCircle2 className="h-3 w-3" />
              Verified
            </span>
          ) : null}
        </div>

        <h3 className="mt-2.5 line-clamp-1 text-sm font-semibold text-foreground">
          {listing.title}
        </h3>

        <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span className="truncate">
            {listing.area}, {listing.city}
          </span>
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1 capitalize">
            <Users className="h-3.5 w-3.5" />
            {listing.genderPref === "any" ? "Co-living" : listing.genderPref} • {listing.sharing}
          </span>
          {listing.wifi ? (
            <span className="inline-flex items-center gap-1">
              <Wifi className="h-3.5 w-3.5" /> WiFi
            </span>
          ) : null}
          {listing.ac ? (
            <span className="inline-flex items-center gap-1">
              <Wind className="h-3.5 w-3.5" /> AC
            </span>
          ) : null}
          {listing.foodIncluded ? (
            <span className="inline-flex items-center gap-1">
              <Utensils className="h-3.5 w-3.5" /> Food
            </span>
          ) : null}
        </div>
      </Link>
    </motion.article>
  );
}
