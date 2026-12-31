"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Check, Minus, X } from "lucide-react";
import type { SeedListingRecord } from "@stayfinder/db";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { useCompareStore } from "@/stores/compare-store";

export default function ComparePage() {
  const compareIds = useCompareStore((s) => s.ids);
  const remove = useCompareStore((s) => s.remove);
  const clear = useCompareStore((s) => s.clear);

  const { data } = useQuery<{ items: SeedListingRecord[] }>({
    queryKey: ["compare-listings-pool"],
    queryFn: async () => {
      const res = await fetch("/api/listings?limit=50");
      return res.json();
    },
  });

  const selected = (data?.items ?? []).filter((item) => compareIds.includes(item.id));

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Compare Rooms</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Side-by-side comparison for up to 3 shortlisted properties.
          </p>
        </div>
        {selected.length > 0 ? (
          <Button variant="outline" size="sm" onClick={clear}>
            Clear comparison
          </Button>
        ) : null}
      </div>

      {selected.length === 0 ? (
        <EmptyState
          title="No rooms selected for comparison"
          description="Tap the scale icon on up to 3 listings to compare rent, deposit, and amenities."
          actionLabel="Browse rooms"
          actionHref="/search"
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-secondary/40">
                <th className="p-4 font-semibold text-muted-foreground">Feature</th>
                {selected.map((item) => (
                  <th key={item.id} className="p-4 align-top">
                    <div className="flex items-start justify-between gap-2">
                      <Link href={`/listings/${item.id}`} className="font-semibold hover:underline">
                        {item.title}
                      </Link>
                      <button
                        type="button"
                        onClick={() => remove(item.id)}
                        aria-label="Remove from compare"
                        className="rounded-md p-1 text-muted-foreground hover:bg-secondary cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="mt-1 text-xs font-normal text-muted-foreground">
                      {item.area}, {item.city}
                    </p>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              <tr>
                <td className="p-4 font-medium">Monthly Rent</td>
                {selected.map((i) => (
                  <td key={i.id} className="p-4 text-base font-semibold text-primary">
                    ₹{i.rent.toLocaleString("en-IN")}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium">Security Deposit</td>
                {selected.map((i) => (
                  <td key={i.id} className="p-4">
                    ₹{i.deposit.toLocaleString("en-IN")}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium">Gender &amp; Sharing</td>
                {selected.map((i) => (
                  <td key={i.id} className="p-4 capitalize">
                    {i.genderPref} • {i.sharing}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium">Furnishing</td>
                {selected.map((i) => (
                  <td key={i.id} className="p-4 capitalize">
                    {i.furnishing.replace("_", " ")}
                  </td>
                ))}
              </tr>
              {(
                [
                  ["Food Included", "foodIncluded"],
                  ["Air Conditioning", "ac"],
                  ["High-Speed WiFi", "wifi"],
                  ["Attached Bathroom", "attachedBathroom"],
                  ["Parking", "parking"],
                ] as const
              ).map(([label, key]) => (
                <tr key={key}>
                  <td className="p-4 font-medium">{label}</td>
                  {selected.map((i) => (
                    <td key={i.id} className="p-4">
                      {i[key] ? (
                        <Check className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <Minus className="h-4 w-4 text-muted-foreground" />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
