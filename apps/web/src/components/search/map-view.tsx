"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { SeedListingRecord } from "@stayfinder/db";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function MapView({ listings }: { listings: SeedListingRecord[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [selected, setSelected] = useState<SeedListingRecord | null>(listings[0] ?? null);

  useEffect(() => {
    if (!containerRef.current) return;

    const first = listings[0];
    const center: [number, number] = first ? [first.lng, first.lat] : [80.2337, 12.9915];

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: {
        version: 8,
        sources: {
          osm: {
            type: "raster",
            tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
            tileSize: 256,
            attribution: "© OpenStreetMap contributors",
          },
        },
        layers: [{ id: "osm", type: "raster", source: "osm" }],
      },
      center,
      zoom: 12,
    });

    map.addControl(new maplibregl.NavigationControl(), "top-right");

    const markers: maplibregl.Marker[] = [];
    listings.slice(0, 50).forEach((item) => {
      const el = document.createElement("button");
      el.type = "button";
      el.className =
        "rounded-full bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white shadow-md ring-2 ring-white hover:bg-emerald-700 cursor-pointer";
      el.textContent = `₹${Math.round(item.rent / 1000)}k`;
      el.onclick = () => setSelected(item);

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([item.lng, item.lat])
        .addTo(map);
      markers.push(marker);
    });

    mapRef.current = map;

    return () => {
      markers.forEach((m) => m.remove());
      map.remove();
    };
  }, [listings]);

  return (
    <div className="relative h-[560px] w-full overflow-hidden rounded-xl border border-border bg-muted">
      <div ref={containerRef} className="h-full w-full" />

      {selected ? (
        <div className="absolute bottom-4 left-4 right-4 z-10 mx-auto max-w-md rounded-xl border border-border bg-card p-4 shadow-lg">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Badge variant="emerald">Vacant</Badge>
                <span className="text-xs text-muted-foreground">
                  {selected.area}, {selected.city}
                </span>
              </div>
              <h4 className="mt-1 truncate text-sm font-semibold">{selected.title}</h4>
              <p className="mt-0.5 text-sm font-semibold text-primary">
                ₹{selected.rent.toLocaleString("en-IN")}/mo
              </p>
            </div>
            <Link href={`/listings/${selected.id}`} className="shrink-0">
              <Button size="sm">View</Button>
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
