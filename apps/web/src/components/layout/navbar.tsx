"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, Heart, Home, PlusCircle, Scale, ShieldCheck, User } from "lucide-react";
import { ThemeToggle } from "./theme-toggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useCompareStore } from "@/stores/compare-store";
import { useSavedStore } from "@/stores/saved-store";

export function Navbar() {
  const pathname = usePathname();
  const compareCount = useCompareStore((s) => s.ids.length);
  const savedCount = useSavedStore((s) => s.ids.length);

  const links = [
    { href: "/search", label: "Explore", icon: Home },
    { href: "/saved", label: `Saved${savedCount ? ` (${savedCount})` : ""}`, icon: Heart },
    { href: "/compare", label: `Compare${compareCount ? ` (${compareCount})` : ""}`, icon: Scale },
    { href: "/owner", label: "List Property", icon: PlusCircle },
    { href: "/admin", label: "Admin", icon: ShieldCheck },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Building2 className="h-4 w-4" />
          </span>
          <span className="text-base">StayFinder</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/login">
            <Button variant="outline" size="sm" className="gap-1.5">
              <User className="h-3.5 w-3.5" />
              <span>Sign in</span>
            </Button>
          </Link>
        </div>
      </div>
    </header>
  );
}
