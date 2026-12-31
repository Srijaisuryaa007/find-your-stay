import React, { Suspense } from "react";
import type { Metadata } from "next";
import { SearchClient } from "./search-client";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Search PGs, Single Rooms & 1RK Flats | StayFinder",
  description: "Filter vacant rooms by rent, sharing, gender preference, food, AC, and location.",
};

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <Skeleton className="h-12 w-full max-w-xl" />
          <div className="mt-6 grid gap-5 sm:grid-cols-3">
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        </div>
      }
    >
      <SearchClient />
    </Suspense>
  );
}
