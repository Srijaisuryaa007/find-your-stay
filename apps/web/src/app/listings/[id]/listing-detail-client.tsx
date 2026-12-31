"use client";

import React, { useState } from "react";
import Image from "next/image";
import useEmblaCarousel from "embla-carousel-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  Bath,
  Calendar,
  Car,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  Heart,
  MapPin,
  MessageCircle,
  Phone,
  Scale,
  ShieldCheck,
  Utensils,
  Wifi,
  Wind,
} from "lucide-react";
import type { SeedListingRecord } from "@stayfinder/db";
import { CreateLeadSchema } from "@stayfinder/validators";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { ListingCard } from "@/components/listings/listing-card";
import { useCompareStore } from "@/stores/compare-store";
import { useSavedStore } from "@/stores/saved-store";

const VisitFormSchema = CreateLeadSchema.omit({ propertyId: true }).extend({
  seekerName: z.string().trim().min(2, "Enter your name"),
});
type VisitFormValues = z.infer<typeof VisitFormSchema>;

export function ListingDetailClient({
  listing,
  similar,
}: {
  listing: SeedListingRecord;
  similar: SeedListingRecord[];
}) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true });
  const [phoneRevealed, setPhoneRevealed] = useState(false);
  const [visitOpen, setVisitOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("Outdated rent / already occupied");
  const [reportDetails, setReportDetails] = useState("");

  const savedIds = useSavedStore((s) => s.ids);
  const toggleSaved = useSavedStore((s) => s.toggle);
  const compareIds = useCompareStore((s) => s.ids);
  const toggleCompare = useCompareStore((s) => s.toggle);

  const isSaved = savedIds.includes(listing.id);
  const isCompared = compareIds.includes(listing.id);

  const form = useForm<VisitFormValues>({
    resolver: zodResolver(VisitFormSchema),
    defaultValues: {
      seekerName: "",
      phone: "",
      visitTime: "This weekend, 11:00 AM",
      message: `Hi, I am interested in ${listing.title}. Is it still vacant?`,
    },
  });

  async function onSubmitVisit(values: VisitFormValues) {
    const res = await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...values, propertyId: listing.id }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      toast.error(data.error ?? "Failed to send request");
      return;
    }
    toast.success("Visit request sent to owner!");
    setVisitOpen(false);
    form.reset();
  }

  async function onSubmitReport(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        propertyId: listing.id,
        reason: reportReason,
        details: reportDetails,
      }),
    });
    if (!res.ok) {
      toast.error("Failed to submit report");
      return;
    }
    toast.success("Report submitted to moderation team");
    setReportOpen(false);
    setReportDetails("");
  }

  const maskedPhone = `${listing.ownerPhone.slice(0, 6)}••••${listing.ownerPhone.slice(-2)}`;
  const whatsappUrl = `https://wa.me/${listing.ownerPhone.replace(/\+/g, "")}?text=${encodeURIComponent(
    `Hi ${listing.ownerName}, I found "${listing.title}" on StayFinder and would like to schedule a visit.`,
  )}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 pb-24 sm:px-6 sm:pb-12">
      {/* Photo Gallery Carousel */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-muted">
        <div ref={emblaRef} className="overflow-hidden">
          <div className="flex">
            {listing.images.map((src, idx) => (
              <div key={idx} className="relative aspect-[16/9] min-w-0 flex-[0_0_100%] sm:aspect-[21/9]">
                <Image
                  src={src}
                  alt={`${listing.title} photo ${idx + 1}`}
                  fill
                  priority={idx === 0}
                  sizes="(max-width: 768px) 100vw, 1152px"
                  className="object-cover"
                />
              </div>
            ))}
          </div>
        </div>
        <button
          type="button"
          aria-label="Previous photo"
          onClick={() => emblaApi?.scrollPrev()}
          className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-card/85 p-2 shadow-sm backdrop-blur-xs hover:bg-card cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Next photo"
          onClick={() => emblaApi?.scrollNext()}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-card/85 p-2 shadow-sm backdrop-blur-xs hover:bg-card cursor-pointer"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Main Layout */}
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          {/* Header */}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {listing.status === "vacant" ? (
                <Badge variant="emerald">Vacant now</Badge>
              ) : (
                <Badge variant="amber">Occupied</Badge>
              )}
              {listing.verified ? (
                <Badge variant="emerald">
                  <CheckCircle2 className="h-3 w-3" /> Verified Owner
                </Badge>
              ) : null}
              <Badge variant="outline" className="capitalize">
                {listing.genderPref === "any" ? "Co-living" : `${listing.genderPref} only`} •{" "}
                {listing.sharing}
              </Badge>
            </div>

            <h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
              {listing.title}
            </h1>
            <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4 text-primary" />
              {listing.address}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => toggleSaved(listing.id)}
                className="gap-1.5"
              >
                <Heart className={`h-4 w-4 ${isSaved ? "fill-red-500 text-red-500" : ""}`} />
                {isSaved ? "Saved" : "Save"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => toggleCompare(listing.id)}
                className="gap-1.5"
              >
                <Scale className="h-4 w-4" />
                {isCompared ? "In Compare" : "Compare"}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setReportOpen(true)}
                className="gap-1.5 text-muted-foreground"
              >
                <Flag className="h-4 w-4" />
                Report
              </Button>
            </div>
          </div>

          {/* Description */}
          <Card>
            <CardHeader>
              <CardTitle>About this property</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-muted-foreground">
              <p className="leading-relaxed text-foreground">{listing.description}</p>
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-secondary/60 p-4 sm:grid-cols-4">
                <div>
                  <p className="text-xs text-muted-foreground">Furnishing</p>
                  <p className="font-medium capitalize text-foreground">
                    {listing.furnishing.replace("_", " ")}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Available From</p>
                  <p className="flex items-center gap-1 font-medium text-foreground">
                    <Calendar className="h-3.5 w-3.5 text-primary" />
                    {listing.availableFrom}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Students</p>
                  <p className="font-medium text-foreground">
                    {listing.studentFriendly ? "Welcome" : "No"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Professionals</p>
                  <p className="font-medium text-foreground">
                    {listing.professionalFriendly ? "Welcome" : "No"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Amenities */}
          <Card>
            <CardHeader>
              <CardTitle>Amenities</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 text-sm">
                {[
                  { label: "High-Speed WiFi", active: listing.wifi, icon: Wifi },
                  { label: "Air Conditioning", active: listing.ac, icon: Wind },
                  { label: "Food Included", active: listing.foodIncluded, icon: Utensils },
                  { label: "Attached Bathroom", active: listing.attachedBathroom, icon: Bath },
                  { label: "Parking", active: listing.parking, icon: Car },
                ].map((a) => {
                  const Icon = a.icon;
                  return (
                    <div
                      key={a.label}
                      className={`flex items-center gap-2 rounded-xl border p-3 ${
                        a.active
                          ? "border-border bg-background text-foreground"
                          : "border-dashed border-border/60 text-muted-foreground/60 line-through"
                      }`}
                    >
                      <Icon className="h-4 w-4 text-primary" />
                      <span>{a.label}</span>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* House Rules & Nearby */}
          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>House Rules</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc space-y-1.5 pl-4 text-sm text-muted-foreground">
                  {listing.houseRules.map((rule) => (
                    <li key={rule}>{rule}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Nearby Landmarks</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  {listing.nearbyHubs.map((hub) => (
                    <li key={hub} className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-primary" />
                      <span>{hub}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Sticky Desktop Contact Card */}
        <aside className="hidden lg:block">
          <Card className="sticky top-20">
            <CardContent className="space-y-4 p-6">
              <div>
                <p className="text-2xl font-semibold">
                  ₹{listing.rent.toLocaleString("en-IN")}
                  <span className="text-sm font-normal text-muted-foreground"> / month</span>
                </p>
                <p className="text-sm text-muted-foreground">
                  Security deposit: ₹{listing.deposit.toLocaleString("en-IN")}
                </p>
              </div>

              <div className="rounded-xl bg-secondary p-3.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-medium">{listing.ownerName}</span>
                  {listing.ownerVerified ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                      <ShieldCheck className="h-3.5 w-3.5" /> KYC Verified
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-xs capitalize text-muted-foreground">
                  {listing.ownerType.replace("_", " ")} •{" "}
                  {phoneRevealed ? listing.ownerPhone : maskedPhone}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <Button
                  variant="outline"
                  onClick={() => {
                    setPhoneRevealed(true);
                    toast.success(`Owner phone: ${listing.ownerPhone}`);
                  }}
                  className="gap-1.5"
                >
                  <Phone className="h-4 w-4" />
                  {phoneRevealed ? "Call" : "Show Number"}
                </Button>
                <a href={whatsappUrl} target="_blank" rel="noreferrer">
                  <Button variant="outline" className="w-full gap-1.5">
                    <MessageCircle className="h-4 w-4 text-emerald-600" />
                    WhatsApp
                  </Button>
                </a>
              </div>

              <Button className="w-full" size="lg" onClick={() => setVisitOpen(true)}>
                Request Visit
              </Button>
            </CardContent>
          </Card>
        </aside>
      </div>

      {/* Similar Listings */}
      {similar.length > 0 ? (
        <section className="mt-14 border-t border-border pt-10">
          <h2 className="text-xl font-semibold tracking-tight">Similar rooms in {listing.city}</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((item) => (
              <ListingCard key={item.id} listing={item} />
            ))}
          </div>
        </section>
      ) : null}

      {/* Mobile Sticky Bottom Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-between gap-2 border-t border-border bg-card/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <div>
          <p className="text-base font-semibold">₹{listing.rent.toLocaleString("en-IN")}/mo</p>
          <p className="text-[11px] text-muted-foreground">
            Deposit ₹{listing.deposit.toLocaleString("en-IN")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a href={`tel:${listing.ownerPhone}`}>
            <Button variant="outline" size="sm" className="gap-1">
              <Phone className="h-3.5 w-3.5" /> Call
            </Button>
          </a>
          <a href={whatsappUrl} target="_blank" rel="noreferrer">
            <Button variant="outline" size="sm" className="gap-1">
              <MessageCircle className="h-3.5 w-3.5 text-emerald-600" /> WhatsApp
            </Button>
          </a>
          <Button size="sm" onClick={() => setVisitOpen(true)}>
            Visit
          </Button>
        </div>
      </div>

      {/* Request Visit Modal */}
      <Modal
        open={visitOpen}
        onOpenChange={setVisitOpen}
        title="Request a Property Visit"
        description={`Send your visit preference directly to ${listing.ownerName}.`}
      >
        <form onSubmit={form.handleSubmit(onSubmitVisit)} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium">Your Name</label>
            <Input {...form.register("seekerName")} placeholder="Ananya Sharma" />
            {form.formState.errors.seekerName ? (
              <p className="mt-1 text-xs text-destructive">
                {form.formState.errors.seekerName.message}
              </p>
            ) : null}
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Mobile Number (+91)</label>
            <Input {...form.register("phone")} placeholder="9876543210" />
            {form.formState.errors.phone ? (
              <p className="mt-1 text-xs text-destructive">
                {form.formState.errors.phone.message}
              </p>
            ) : null}
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Preferred Visit Time</label>
            <Input {...form.register("visitTime")} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Message</label>
            <Textarea {...form.register("message")} />
          </div>
          <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? "Sending..." : "Send Visit Request"}
          </Button>
        </form>
      </Modal>

      {/* Report Listing Modal */}
      <Modal open={reportOpen} onOpenChange={setReportOpen} title="Report Listing">
        <form onSubmit={onSubmitReport} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium">Reason</label>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm"
            >
              <option>Outdated rent / already occupied</option>
              <option>Misleading photos or amenities</option>
              <option>Suspected spam or broker fraud</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Additional details</label>
            <Textarea
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder="Optional context for our moderation team..."
            />
          </div>
          <Button type="submit" variant="destructive" className="w-full">
            Submit Report
          </Button>
        </form>
      </Modal>
    </div>
  );
}
