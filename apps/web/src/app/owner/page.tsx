"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { CheckCircle2, Eye, Inbox, Plus, Upload } from "lucide-react";
import type { SeedListingRecord } from "@stayfinder/db";
import {
  FurnishingSchema,
  GenderPrefSchema,
  PropertyTypeSchema,
  SharingTypeSchema,
} from "@stayfinder/validators";
import type { LeadRecord } from "@/server/listings-service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";

const CreateFormSchema = z.object({
  title: z.string().trim().min(6, "Title must be at least 6 characters"),
  description: z.string().trim().min(20, "Description must be at least 20 characters"),
  type: PropertyTypeSchema,
  rent: z.coerce.number().int().min(1000),
  deposit: z.coerce.number().int().min(0),
  genderPref: GenderPrefSchema,
  sharing: SharingTypeSchema,
  furnishing: FurnishingSchema,
  city: z.string().trim().min(2),
  area: z.string().trim().min(2),
  address: z.string().trim().min(5),
  foodIncluded: z.boolean(),
  ac: z.boolean(),
  wifi: z.boolean(),
  attachedBathroom: z.boolean(),
  parking: z.boolean(),
});

type CreateFormValues = z.infer<typeof CreateFormSchema>;

export default function OwnerDashboardPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"listings" | "leads">("listings");
  const [wizardOpen, setWizardOpen] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [uploadedUrl, setUploadedUrl] = useState(
    "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=900&q=80",
  );
  const [uploading, setUploading] = useState(false);

  const { data: listingsData } = useQuery<{ items: SeedListingRecord[] }>({
    queryKey: ["owner-listings"],
    queryFn: async () => {
      const res = await fetch("/api/listings?limit=12");
      return res.json();
    },
  });

  const { data: leadsData } = useQuery<{ leads: LeadRecord[] }>({
    queryKey: ["owner-leads"],
    queryFn: async () => {
      const res = await fetch("/api/leads");
      return res.json();
    },
  });

  const form = useForm<CreateFormValues>({
    resolver: zodResolver(CreateFormSchema),
    defaultValues: {
      title: "",
      description: "",
      type: "pg",
      rent: 9500,
      deposit: 10000,
      genderPref: "any",
      sharing: "double",
      furnishing: "fully_furnished",
      city: "Chennai",
      area: "Velachery",
      address: "",
      foodIncluded: true,
      ac: true,
      wifi: true,
      attachedBathroom: true,
      parking: true,
    },
  });

  async function handleToggleVacancy(item: SeedListingRecord) {
    const nextStatus = item.status === "vacant" ? "occupied" : "vacant";
    const res = await fetch(`/api/listings/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (!res.ok) {
      toast.error("Failed to update status");
      return;
    }
    toast.success(`Marked as ${nextStatus}`);
    await queryClient.invalidateQueries({ queryKey: ["owner-listings"] });
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await fetch("/api/uploads/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: file.name, contentType: file.type || "image/jpeg" }),
      });
      const data = (await res.json()) as { uploadUrl: string | null; publicUrl: string };
      if (data.uploadUrl) {
        await fetch(data.uploadUrl, {
          method: "PUT",
          headers: { "Content-Type": file.type || "image/jpeg" },
          body: file,
        });
      }
      setUploadedUrl(data.publicUrl);
      toast.success("Photo attached");
    } finally {
      setUploading(false);
    }
  }

  async function onSubmit(values: CreateFormValues) {
    const res = await fetch("/api/listings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...values,
        availableFrom: new Date().toISOString().slice(0, 10),
        images: [uploadedUrl],
      }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      toast.error(data.error ?? "Failed to publish listing");
      return;
    }
    toast.success("Property published and queued for search indexing!");
    setWizardOpen(false);
    setStep(1);
    form.reset();
    await queryClient.invalidateQueries({ queryKey: ["owner-listings"] });
  }

  const listings = listingsData?.items ?? [];
  const leads = leadsData?.leads ?? [];

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Owner Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage vacancies, publish rooms, and respond to student &amp; professional leads.
          </p>
        </div>
        <Button onClick={() => setWizardOpen(true)} className="gap-1.5">
          <Plus className="h-4 w-4" />
          Add Listing
        </Button>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex gap-2 border-b border-border pb-3">
        <Button
          variant={tab === "listings" ? "default" : "ghost"}
          size="sm"
          onClick={() => setTab("listings")}
        >
          My Properties ({listings.length})
        </Button>
        <Button
          variant={tab === "leads" ? "default" : "ghost"}
          size="sm"
          onClick={() => setTab("leads")}
          className="gap-1.5"
        >
          <Inbox className="h-4 w-4" />
          Leads Inbox ({leads.length})
        </Button>
      </div>

      {tab === "listings" ? (
        <div className="mt-6 grid gap-4">
          {listings.map((item) => (
            <Card key={item.id}>
              <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={item.status === "vacant" ? "emerald" : "amber"}>
                      {item.status}
                    </Badge>
                    {item.verified ? (
                      <Badge variant="outline" className="gap-1">
                        <CheckCircle2 className="h-3 w-3 text-primary" /> Verified
                      </Badge>
                    ) : null}
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <Eye className="h-3.5 w-3.5" /> {item.viewsCount} views
                    </span>
                  </div>
                  <h3 className="text-base font-semibold">{item.title}</h3>
                  <p className="text-xs text-muted-foreground">
                    {item.area}, {item.city} • ₹{item.rent.toLocaleString("en-IN")}/mo
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleToggleVacancy(item)}
                  >
                    {item.status === "vacant" ? "Mark Occupied" : "Mark Vacant"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="mt-6 grid gap-4">
          {leads.map((lead) => (
            <Card key={lead.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle>{lead.seekerName}</CardTitle>
                  <Badge variant="emerald">{lead.status}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  For: {lead.propertyTitle} • {lead.seekerPhone}
                </p>
              </CardHeader>
              <CardContent className="text-sm">
                <p>{lead.message}</p>
                {lead.visitTime ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Requested visit: {lead.visitTime}
                  </p>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Multi-step Listing Wizard */}
      <Modal
        open={wizardOpen}
        onOpenChange={setWizardOpen}
        title={`List a Property — Step ${step} of 3`}
      >
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {step === 1 ? (
            <>
              <div>
                <label className="mb-1 block text-xs font-medium">Property Type</label>
                <select
                  {...form.register("type")}
                  className="h-10 w-full rounded-xl border border-input bg-card px-3 text-sm"
                >
                  <option value="pg">PG / Co-living</option>
                  <option value="single_room">Single Room</option>
                  <option value="one_rk">1RK (Room + Kitchen)</option>
                  <option value="one_bhk">1BHK</option>
                  <option value="two_bhk_shared">2BHK Shared</option>
                  <option value="hostel">Hostel</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Listing Title</label>
                <Input
                  {...form.register("title")}
                  placeholder="GreenNest Coliving PG near IIT Madras"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Description</label>
                <Textarea
                  {...form.register("description")}
                  placeholder="Describe room ventilation, WiFi speed, food timings, and nearby transit..."
                />
              </div>
              <Button type="button" className="w-full" onClick={() => setStep(2)}>
                Next: Rent &amp; Location
              </Button>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium">Monthly Rent (₹)</label>
                  <Input type="number" {...form.register("rent")} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Deposit (₹)</label>
                  <Input type="number" {...form.register("deposit")} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium">City</label>
                  <Input {...form.register("city")} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Area</label>
                  <Input {...form.register("area")} />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Full Address</label>
                <Input {...form.register("address")} placeholder="14, Gandhi Road, Velachery" />
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="outline" className="w-1/2" onClick={() => setStep(1)}>
                  Back
                </Button>
                <Button type="button" className="w-1/2" onClick={() => setStep(3)}>
                  Next: Amenities &amp; Photos
                </Button>
              </div>
            </>
          ) : null}

          {step === 3 ? (
            <>
              <div className="grid grid-cols-2 gap-2 text-sm">
                {(
                  [
                    ["foodIncluded", "Food Included"],
                    ["ac", "AC"],
                    ["wifi", "WiFi"],
                    ["attachedBathroom", "Attached Bath"],
                    ["parking", "Parking"],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      {...form.register(key)}
                      className="h-4 w-4 accent-emerald-600"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium">Upload Room Photo</label>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-border p-4 text-xs text-muted-foreground hover:bg-secondary">
                  <Upload className="h-4 w-4" />
                  <span>{uploading ? "Uploading to S3/R2..." : "Choose image file"}</span>
                  <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                </label>
              </div>

              <div className="flex gap-2">
                <Button type="button" variant="outline" className="w-1/2" onClick={() => setStep(2)}>
                  Back
                </Button>
                <Button type="submit" className="w-1/2" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? "Publishing..." : "Publish Listing"}
                </Button>
              </div>
            </>
          ) : null}
        </form>
      </Modal>
    </main>
  );
}
