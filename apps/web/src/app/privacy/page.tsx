export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="rounded-[28px] bg-[#382548] p-8 text-white shadow-lg">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#E9D5FF]">
          Legal &amp; Compliance
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">
          Privacy Policy &amp; Housing Rules
        </h1>
        <p className="mt-2 text-sm text-[#E9D5FF]/90">
          How StayFinder protects tenant and owner data and enforces transparent room listings.
        </p>
      </div>

      <div className="mt-8 space-y-4">
        <section className="rounded-[22px] border border-border bg-card p-6">
          <h2 className="text-base font-bold">1. Information We Collect</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            We store your phone number, name, role, and optional room preferences (city, budget,
            occupation) in PostgreSQL. Property owners provide room details, pricing, address,
            rules, and photos.
          </p>
        </section>

        <section className="rounded-[22px] border border-border bg-card p-6">
          <h2 className="text-base font-bold">2. Location &amp; GPS Data</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            GPS coordinates are read only when you explicitly request nearby room matching. We do
            not track background location.
          </p>
        </section>

        <section className="rounded-[22px] border border-border bg-card p-6">
          <h2 className="text-base font-bold">3. Listing Rules &amp; Regulations</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Every listing must accurately state monthly rent, security deposit, and house rules
            (notice period, visitor policy, curfew, and ID proof requirements). Misleading or
            spam listings are removed by moderation.
          </p>
        </section>
      </div>
    </main>
  );
}
