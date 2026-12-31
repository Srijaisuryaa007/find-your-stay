"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, GraduationCap, MapPin, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface Suggestion {
  label: string;
  sublabel: string;
  kind: "city" | "area" | "hub";
  value: string;
  city?: string;
}

export function SearchBar({
  defaultValue = "",
  placeholder = "Search city, area, college (e.g. IIT Madras, Koramangala, Hinjewadi)...",
  className = "",
}: {
  defaultValue?: string;
  placeholder?: string;
  className?: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState(defaultValue);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/autocomplete?q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as { suggestions: Suggestion[] };
        setSuggestions(data.suggestions ?? []);
      } catch {
        // Ignore abort
      }
    }, 150);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setOpen(false);
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    router.push(`/search?${params.toString()}`);
  }

  function handleSelect(item: Suggestion) {
    setOpen(false);
    const params = new URLSearchParams();
    if (item.kind === "city") {
      params.set("city", item.value);
    } else if (item.kind === "area") {
      if (item.city) params.set("city", item.city);
      params.set("area", item.value);
    } else {
      params.set("q", item.value);
    }
    setQuery(item.label);
    router.push(`/search?${params.toString()}`);
  }

  return (
    <div className={`relative w-full ${className}`}>
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 rounded-2xl border border-border bg-card p-1.5 shadow-sm focus-within:ring-2 focus-within:ring-ring"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            placeholder={placeholder}
            aria-label="Search city, area, college or office"
            className="border-0 bg-transparent pl-9 shadow-none focus-visible:ring-0"
          />
        </div>
        <Button type="submit" size="default" className="shrink-0 rounded-xl px-5">
          Search
        </Button>
      </form>

      {open && suggestions.length > 0 ? (
        <div
          className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-border bg-card shadow-lg"
          onMouseLeave={() => setOpen(false)}
        >
          <ul className="divide-y divide-border">
            {suggestions.map((item) => (
              <li key={`${item.kind}-${item.label}`}>
                <button
                  type="button"
                  onClick={() => handleSelect(item)}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-secondary cursor-pointer"
                >
                  {item.kind === "hub" ? (
                    <GraduationCap className="h-4 w-4 shrink-0 text-primary" />
                  ) : item.kind === "city" ? (
                    <Building2 className="h-4 w-4 shrink-0 text-muted-foreground" />
                  ) : (
                    <MapPin className="h-4 w-4 shrink-0 text-muted-foreground" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{item.label}</p>
                    <p className="truncate text-xs capitalize text-muted-foreground">
                      {item.sublabel}
                    </p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
