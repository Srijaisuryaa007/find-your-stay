import Link from "next/link";
import { Building2 } from "lucide-react";

const CITIES = ["Chennai", "Bengaluru", "Pune"];

export function Footer() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link href="/" className="flex items-center gap-2 font-semibold">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Building2 className="h-4 w-4" />
              </span>
              <span>StayFinder</span>
            </Link>
            <p className="mt-3 text-sm text-muted-foreground">
              Verified PGs, single rooms, 1RK, and shared flats for students and working
              professionals across India.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold">Popular PG Cities</h4>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              {CITIES.map((city) => (
                <li key={city}>
                  <Link
                    href={`/pg-in/${city.toLowerCase()}`}
                    className="hover:text-foreground transition-colors"
                  >
                    PGs in {city}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold">Popular Areas</h4>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/rooms-in/chennai/velachery" className="hover:text-foreground">
                  Rooms in Velachery, Chennai
                </Link>
              </li>
              <li>
                <Link href="/rooms-in/chennai/adyar" className="hover:text-foreground">
                  Rooms in Adyar, Chennai
                </Link>
              </li>
              <li>
                <Link href="/rooms-in/bengaluru/koramangala" className="hover:text-foreground">
                  Rooms in Koramangala, Bengaluru
                </Link>
              </li>
              <li>
                <Link href="/rooms-in/pune/hinjewadi" className="hover:text-foreground">
                  Rooms in Hinjewadi, Pune
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold">Near Campuses & Tech Parks</h4>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/near/iit-madras" className="hover:text-foreground">
                  Rooms near IIT Madras
                </Link>
              </li>
              <li>
                <Link href="/near/anna-university" className="hover:text-foreground">
                  PGs near Anna University
                </Link>
              </li>
              <li>
                <Link href="/near/manyata-tech-park" className="hover:text-foreground">
                  PGs near Manyata Tech Park
                </Link>
              </li>
              <li>
                <Link href="/near/rajiv-gandhi-infotech-park" className="hover:text-foreground">
                  Rooms near Hinjewadi IT Park
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>© {new Date().getFullYear()} StayFinder India. Built for seekers and verified owners.</p>
          <div className="flex gap-4">
            <Link href="/owner" className="hover:text-foreground">
              Owner Dashboard
            </Link>
            <Link href="/admin" className="hover:text-foreground">
              Moderation
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
