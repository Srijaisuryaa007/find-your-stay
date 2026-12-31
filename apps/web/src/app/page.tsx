import Link from "next/link";
import { ArrowRight, Building, CheckCircle2, GraduationCap, ShieldCheck } from "lucide-react";
import { SearchBar } from "@/components/search/search-bar";
import { ListingCard } from "@/components/listings/listing-card";
import BlurText from "@/components/reactbits/BlurText";
import { MagneticButton } from "@/components/reactbits/MagneticButton";
import SpotlightCard from "@/components/reactbits/SpotlightCard";
import { TiltedCard } from "@/components/reactbits/TiltedCard";
import { HeroCanvas } from "@/components/three/HeroCanvas";
import { FadeUp } from "@/components/ui/fade-up";
import { GsapStagger } from "@/components/ui/gsap-stagger";
import { Button } from "@/components/ui/button";
import { searchListings } from "@/server/listings-service";

const QUICK_TYPES = [
  { label: "PG / Co-living", href: "/search?type=pg" },
  { label: "Single Room", href: "/search?type=single_room" },
  { label: "1RK with Kitchen", href: "/search?type=one_rk" },
  { label: "1BHK Flat", href: "/search?type=one_bhk" },
  { label: "2BHK Shared", href: "/search?type=two_bhk_shared" },
  { label: "Hostel", href: "/search?type=hostel" },
];

const POPULAR_HUBS = [
  { name: "IIT Madras", city: "Chennai", href: "/near/iit-madras" },
  { name: "TIDEL Park", city: "Chennai", href: "/near/tidel-park-chennai" },
  { name: "Manyata Tech Park", city: "Bengaluru", href: "/near/manyata-tech-park" },
  { name: "Hinjewadi IT Park", city: "Pune", href: "/near/rajiv-gandhi-infotech-park" },
];

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { items: featured, total } = await searchListings({ limit: 6 });

  return (
    <main>
      {/* Aubergine Hero Section with Three.js Ambient Particles */}
      <section className="relative overflow-hidden rounded-b-[32px] bg-[#382548] text-white shadow-lg">
        <HeroCanvas />
        <div className="relative z-10 mx-auto max-w-5xl px-4 py-14 text-center sm:px-6 sm:py-20">
          <FadeUp>
            <div className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-[#49355E] px-3.5 py-1.5 text-xs font-semibold text-[#E9D5FF]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#EBB036]" />
              {total > 0
                ? `${total} Live Vacant Rooms Available`
                : "Direct Owner Listings · Zero Broker Fees"}
            </div>
            <BlurText
              text="Find vacant PGs, single rooms & 1RK flats near your campus or office."
              delay={45}
              animateBy="words"
              direction="top"
              trigger="load"
              className="mx-auto max-w-3xl justify-center text-3xl font-bold tracking-tight text-white sm:text-5xl"
            />
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[#E9D5FF]/90 sm:text-base">
              Built for students and working professionals. Direct owner contact, transparent
              deposits, and real-time availability.
            </p>
          </FadeUp>

          <FadeUp delay={0.08} className="mx-auto mt-8 max-w-2xl">
            <SearchBar />
          </FadeUp>

          <FadeUp delay={0.14} className="mt-6 flex flex-wrap items-center justify-center gap-2">
            {QUICK_TYPES.map((t) => (
              <Link
                key={t.href}
                href={t.href}
                className="rounded-full bg-[#49355E] px-4 py-1.5 text-xs font-semibold text-[#E9D5FF] transition-colors hover:bg-[#EBB036] hover:text-white"
              >
                {t.label}
              </Link>
            ))}
          </FadeUp>
        </div>
      </section>

      {/* Browse Near Campuses & Offices */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight">Near Campuses &amp; Tech Parks</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Commute-friendly stays near major colleges and IT hubs.
            </p>
          </div>
          <Link href="/search" className="hidden sm:block">
            <MagneticButton>
              <Button variant="ghost" size="sm" className="gap-1">
                Explore all <ArrowRight className="h-4 w-4" />
              </Button>
            </MagneticButton>
          </Link>
        </div>

        <GsapStagger className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {POPULAR_HUBS.map((hub) => (
            <Link key={hub.href} href={hub.href} className="block h-full">
              <TiltedCard maxTilt={6}>
                <SpotlightCard
                  theme="light"
                  spotlightColor="#EBB036"
                  intensity={0.22}
                  className="flex h-full items-center gap-3 rounded-[20px] p-4"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#059669]">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-foreground">{hub.name}</p>
                    <p className="text-xs text-muted-foreground">{hub.city}</p>
                  </div>
                </SpotlightCard>
              </TiltedCard>
            </Link>
          ))}
        </GsapStagger>
      </section>

      {/* Featured Vacant Rooms */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight">Vacant Now</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Live listings from PostgreSQL ready for immediate move-in.
            </p>
          </div>
          <Link href="/search">
            <Button variant="outline" size="sm" className="gap-1">
              View all <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        {featured.length === 0 ? (
          <div className="mt-6 rounded-[22px] border border-border bg-card p-10 text-center">
            <p className="text-base font-bold text-foreground">No vacant rooms posted yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Post the first real property from the Owner Studio to see it live here.
            </p>
            <Link href="/owner" className="mt-4 inline-block">
              <Button className="bg-[#EBB036] text-white hover:bg-[#D99F2D]">List a Room</Button>
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((listing, idx) => (
              <FadeUp key={listing.id} delay={idx * 0.05}>
                <ListingCard listing={listing} />
              </FadeUp>
            ))}
          </div>
        )}

        {/* Owner CTA */}
        <FadeUp delay={0.1}>
          <SpotlightCard
            theme="light"
            spotlightColor="#382548"
            intensity={0.14}
            className="mt-14 flex flex-col items-start justify-between gap-6 rounded-[24px] p-6 sm:flex-row sm:items-center sm:p-8"
          >
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#382548]">
                <ShieldCheck className="h-4 w-4 text-[#EBB036]" />
                For Owners &amp; PG Managers
              </div>
              <h3 className="text-lg font-bold tracking-tight">
                Have a vacant room or PG bed?
              </h3>
              <p className="max-w-xl text-sm text-muted-foreground">
                List in under 2 minutes, get a verified KYC badge, and receive instant dashboard
                leads from students and professionals.
              </p>
            </div>
            <div className="flex shrink-0 gap-3">
              <Link href="/owner">
                <Button size="lg" className="gap-2 bg-[#EBB036] text-white hover:bg-[#D99F2D]">
                  <Building className="h-4 w-4" />
                  List Your Property
                </Button>
              </Link>
            </div>
          </SpotlightCard>
        </FadeUp>
      </section>
    </main>
  );
}
