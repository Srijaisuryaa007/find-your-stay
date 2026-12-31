import crypto from "node:crypto";
import {
  and,
  auditLogs,
  collegesAndCompanies,
  db,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  leads,
  lte,
  ne,
  or,
  owners,
  profiles,
  properties,
  propertyImages,
  reports,
  sql,
  users,
} from "@stayfinder/db";
import type {
  Furnishing,
  GenderPref,
  PropertyStatus,
  PropertyType,
  SearchFilters,
  SharingType,
  UserRole,
} from "@stayfinder/validators";

export interface ListingRecord {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerType: "owner" | "broker" | "pg_manager";
  ownerPhone: string;
  ownerVerified: boolean;
  type: PropertyType;
  title: string;
  description: string;
  rent: number;
  deposit: number;
  genderPref: GenderPref;
  sharing: SharingType;
  furnishing: Furnishing;
  foodIncluded: boolean;
  ac: boolean;
  wifi: boolean;
  attachedBathroom: boolean;
  parking: boolean;
  studentFriendly: boolean;
  professionalFriendly: boolean;
  availableFrom: string;
  status: PropertyStatus;
  lat: number;
  lng: number;
  city: string;
  area: string;
  address: string;
  houseRules: string[];
  contactPrivacy?: "public" | "on_request" | "on_approval";
  totalBeds?: number;
  availableBeds?: number;
  contactUnlocked?: boolean;
  verified: boolean;
  viewsCount: number;
  images: string[];
  nearbyHubs: string[];
  createdAt: string;
}

export interface LeadRecord {
  id: string;
  propertyId: string;
  propertyTitle: string;
  seekerName: string;
  seekerPhone: string;
  message: string;
  visitTime: string | null;
  status:
    | "new"
    | "contacted"
    | "visit_scheduled"
    | "closed"
    | "requested"
    | "visited"
    | "approved"
    | "booked"
    | "rejected"
    | "cancelled"
    | "expired";
  visitCode?: string | null;
  visitVerifiedAt?: string | null;
  createdAt: string;
}

export interface ReportRecord {
  id: string;
  propertyId: string;
  propertyTitle: string;
  reason: string;
  details: string | null;
  status: "open" | "resolved" | "dismissed";
  createdAt: string;
}

async function hydrateListings(
  rows: Array<{
    property: typeof properties.$inferSelect;
    ownerUser: typeof users.$inferSelect | null;
    ownerMeta: typeof owners.$inferSelect | null;
  }>,
): Promise<ListingRecord[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.property.id);
  const imgRows = await db
    .select()
    .from(propertyImages)
    .where(inArray(propertyImages.propertyId, ids))
    .orderBy(propertyImages.position);

  const imagesByProp = new Map<string, string[]>();
  for (const img of imgRows) {
    const arr = imagesByProp.get(img.propertyId) ?? [];
    arr.push(img.url);
    imagesByProp.set(img.propertyId, arr);
  }

  return rows.map(({ property: p, ownerUser, ownerMeta }) => ({
    id: p.id,
    ownerId: p.ownerId,
    ownerName: ownerMeta?.businessName ?? ownerUser?.name ?? "Property Owner",
    ownerType:
      ownerMeta?.ownerType === "broker" || ownerMeta?.ownerType === "pg_manager"
        ? ownerMeta.ownerType
        : "owner",
    ownerPhone: ownerMeta?.whatsappNumber ?? ownerUser?.phone ?? "",
    ownerVerified: ownerMeta?.kycStatus === "verified",
    type: p.type,
    title: p.title,
    description: p.description,
    rent: p.rent,
    deposit: p.deposit,
    genderPref: p.genderPref,
    sharing: p.sharing,
    furnishing: p.furnishing,
    foodIncluded: p.foodIncluded,
    ac: p.ac,
    wifi: p.wifi,
    attachedBathroom: p.attachedBathroom,
    parking: p.parking,
    studentFriendly: p.studentFriendly,
    professionalFriendly: p.professionalFriendly,
    availableFrom: p.availableFrom,
    status: p.status,
    lat: p.lat,
    lng: p.lng,
    city: p.city,
    area: p.area,
    address: p.address,
    houseRules: p.houseRules ?? [],
    contactPrivacy:
      p.contactPrivacy === "on_request" || p.contactPrivacy === "on_approval"
        ? p.contactPrivacy
        : "public",
    totalBeds: p.totalBeds,
    availableBeds: p.availableBeds,
    verified: p.verified,
    viewsCount: p.viewsCount,
    images: imagesByProp.get(p.id) ?? [],
    nearbyHubs: [`${p.area}, ${p.city}`],
    createdAt: p.createdAt.toISOString(),
  }));
}

export async function searchListings(filters: Partial<SearchFilters>) {
  const conditions = [
    eq(properties.isDeleted, false),
    ne(properties.status, "blocked"),
    ne(properties.status, "draft"),
  ];

  if (filters.city) {
    conditions.push(ilike(properties.city, filters.city));
  }
  if (filters.ownerId) {
    conditions.push(eq(properties.ownerId, filters.ownerId));
  }
  if (filters.area) {
    conditions.push(ilike(properties.area, `%${filters.area}%`));
  }
  if (filters.type) {
    conditions.push(eq(properties.type, filters.type));
  }
  if (filters.genderPref && filters.genderPref !== "any") {
    conditions.push(
      or(eq(properties.genderPref, filters.genderPref), eq(properties.genderPref, "any"))!,
    );
  }
  if (filters.sharing) {
    conditions.push(eq(properties.sharing, filters.sharing));
  }
  if (filters.furnishing) {
    conditions.push(eq(properties.furnishing, filters.furnishing));
  }
  if (filters.minRent !== undefined) {
    conditions.push(gte(properties.rent, filters.minRent));
  }
  if (filters.maxRent !== undefined) {
    conditions.push(lte(properties.rent, filters.maxRent));
  }
  if (filters.foodIncluded) conditions.push(eq(properties.foodIncluded, true));
  if (filters.ac) conditions.push(eq(properties.ac, true));
  if (filters.wifi) conditions.push(eq(properties.wifi, true));
  if (filters.attachedBathroom) conditions.push(eq(properties.attachedBathroom, true));
  if (filters.parking) conditions.push(eq(properties.parking, true));
  if (filters.studentFriendly) conditions.push(eq(properties.studentFriendly, true));
  if (filters.professionalFriendly) conditions.push(eq(properties.professionalFriendly, true));

  if (filters.q?.trim()) {
    const q = `%${filters.q.trim()}%`;
    conditions.push(
      or(
        ilike(properties.title, q),
        ilike(properties.city, q),
        ilike(properties.area, q),
        ilike(properties.address, q),
      )!,
    );
  }

  if (filters.lat !== undefined && filters.lng !== undefined) {
    const radiusMeters = (filters.radiusKm ?? 5) * 1000;
    conditions.push(
      sql`ST_DWithin(${properties.geo}, ST_SetSRID(ST_MakePoint(${filters.lng}, ${filters.lat}), 4326)::geography, ${radiusMeters})`,
    );
  }

  const limit = filters.limit ?? 20;
  const whereClause = and(...conditions);

  const countRows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(properties)
    .where(whereClause);
  const total = countRows[0]?.count ?? 0;

  const queryConditions = [...conditions];
  if (filters.cursor) {
    const cursorRow = await db
      .select({ createdAt: properties.createdAt })
      .from(properties)
      .where(eq(properties.id, filters.cursor))
      .limit(1);
    if (cursorRow[0]) {
      queryConditions.push(lte(properties.createdAt, cursorRow[0].createdAt));
      queryConditions.push(ne(properties.id, filters.cursor));
    }
  }

  const rows = await db
    .select({
      property: properties,
      ownerUser: users,
      ownerMeta: owners,
    })
    .from(properties)
    .leftJoin(users, eq(properties.ownerId, users.id))
    .leftJoin(owners, eq(properties.ownerId, owners.userId))
    .where(and(...queryConditions))
    .orderBy(desc(properties.createdAt))
    .limit(limit + 1);

  const hasMore = rows.length > limit;
  const pageRows = hasMore ? rows.slice(0, limit) : rows;
  const items = await hydrateListings(pageRows);
  const nextCursor = hasMore ? items[items.length - 1]?.id ?? null : null;

  return { items, total, nextCursor };
}

export async function getListingById(id: string): Promise<ListingRecord | null> {
  const rows = await db
    .select({
      property: properties,
      ownerUser: users,
      ownerMeta: owners,
    })
    .from(properties)
    .leftJoin(users, eq(properties.ownerId, users.id))
    .leftJoin(owners, eq(properties.ownerId, owners.userId))
    .where(and(eq(properties.id, id), eq(properties.isDeleted, false)))
    .limit(1);

  if (!rows[0]) return null;

  await db
    .update(properties)
    .set({ viewsCount: sql`${properties.viewsCount} + 1` })
    .where(eq(properties.id, id));

  const hydrated = await hydrateListings(rows);
  return hydrated[0] ?? null;
}

export async function getSimilarListings(
  listing: ListingRecord,
  limit = 3,
): Promise<ListingRecord[]> {
  const rows = await db
    .select({
      property: properties,
      ownerUser: users,
      ownerMeta: owners,
    })
    .from(properties)
    .leftJoin(users, eq(properties.ownerId, users.id))
    .leftJoin(owners, eq(properties.ownerId, owners.userId))
    .where(
      and(
        eq(properties.city, listing.city),
        ne(properties.id, listing.id),
        eq(properties.status, "vacant"),
        eq(properties.isDeleted, false),
      ),
    )
    .orderBy(desc(properties.createdAt))
    .limit(limit);

  return hydrateListings(rows);
}

export async function addListing(input: {
  ownerId?: string;
  ownerPhone: string;
  ownerName: string;
  ownerType?: "owner" | "broker" | "pg_manager";
  type: PropertyType;
  title: string;
  description: string;
  rent: number;
  deposit: number;
  genderPref: GenderPref;
  sharing: SharingType;
  furnishing: Furnishing;
  foodIncluded: boolean;
  ac: boolean;
  wifi: boolean;
  attachedBathroom: boolean;
  parking: boolean;
  studentFriendly: boolean;
  professionalFriendly: boolean;
  availableFrom: string;
  lat: number;
  lng: number;
  city: string;
  area: string;
  address: string;
  houseRules?: string[];
  contactPrivacy?: "public" | "on_request" | "on_approval";
  totalBeds?: number;
  images: string[];
}): Promise<ListingRecord> {
  const cleanPhone = input.ownerPhone.startsWith("+91")
    ? input.ownerPhone
    : `+91${input.ownerPhone.replace(/^0/, "")}`;

  let ownerId = input.ownerId;
  if (!ownerId) {
    const existingUser = await db
      .select()
      .from(users)
      .where(eq(users.phone, cleanPhone))
      .limit(1);

    ownerId = existingUser[0]?.id;
    if (!ownerId) {
      const insertedUser = await db
        .insert(users)
        .values({
          phone: cleanPhone,
          name: input.ownerName,
          role: "owner",
        })
        .returning();
      ownerId = insertedUser[0]!.id;
    }
  }

  await db
    .insert(owners)
    .values({
      userId: ownerId,
      businessName: input.ownerName,
      ownerType: input.ownerType ?? "owner",
      whatsappNumber: cleanPhone,
      kycStatus: "pending",
    })
    .onConflictDoNothing({ target: owners.userId });

  const inserted = await db
    .insert(properties)
    .values({
      ownerId,
      type: input.type,
      title: input.title,
      description: input.description,
      rent: input.rent,
      deposit: input.deposit,
      genderPref: input.genderPref,
      sharing: input.sharing,
      furnishing: input.furnishing,
      foodIncluded: input.foodIncluded,
      ac: input.ac,
      wifi: input.wifi,
      attachedBathroom: input.attachedBathroom,
      parking: input.parking,
      studentFriendly: input.studentFriendly,
      professionalFriendly: input.professionalFriendly,
      availableFrom: input.availableFrom,
      status: "vacant",
      lat: input.lat,
      lng: input.lng,
      geo: { lat: input.lat, lng: input.lng },
      city: input.city,
      area: input.area,
      address: input.address,
      houseRules: input.houseRules ?? ["ID proof required at move-in"],
      contactPrivacy: input.contactPrivacy ?? "public",
      totalBeds: Math.max(1, input.totalBeds ?? 1),
      availableBeds: Math.max(1, input.totalBeds ?? 1),
      verified: false,
    })
    .returning();

  const prop = inserted[0]!;

  for (let i = 0; i < input.images.length; i += 1) {
    await db.insert(propertyImages).values({
      propertyId: prop.id,
      url: input.images[i]!,
      position: i,
    });
  }

  await db.insert(auditLogs).values({
    actorId: ownerId,
    action: "property.created",
    targetType: "property",
    targetId: prop.id,
  });

  const created = await getListingById(prop.id);
  return created!;
}

export async function updateListingStatus(
  id: string,
  patch: Partial<{
    status: PropertyStatus;
    verified: boolean;
    availableBeds: number;
    totalBeds: number;
    contactPrivacy: "public" | "on_request" | "on_approval";
    title: string;
    description: string;
    rent: number;
    deposit: number;
    houseRules: string[];
  }>,
): Promise<ListingRecord | null> {
  const existing = await db.select().from(properties).where(eq(properties.id, id)).limit(1);
  if (!existing[0]) return null;

  const effectiveTotalBeds = patch.totalBeds ?? existing[0].totalBeds;
  let nextStatus = patch.status;
  let nextBeds = patch.availableBeds;
  if (nextBeds !== undefined) {
    nextBeds = Math.max(0, Math.min(effectiveTotalBeds, nextBeds));
    if (nextBeds === 0) {
      nextStatus = "occupied";
    } else if (existing[0].status === "occupied" && nextStatus === undefined) {
      nextStatus = "vacant";
    }
  } else if (patch.totalBeds !== undefined && existing[0].availableBeds > effectiveTotalBeds) {
    nextBeds = effectiveTotalBeds;
  } else if (nextStatus === "vacant" && existing[0].availableBeds === 0) {
    nextBeds = 1;
  }

  await db
    .update(properties)
    .set({
      ...(nextStatus !== undefined ? { status: nextStatus } : {}),
      ...(nextBeds !== undefined ? { availableBeds: nextBeds } : {}),
      ...(patch.totalBeds !== undefined ? { totalBeds: patch.totalBeds } : {}),
      ...(patch.verified !== undefined ? { verified: patch.verified } : {}),
      ...(patch.contactPrivacy !== undefined ? { contactPrivacy: patch.contactPrivacy } : {}),
      ...(patch.title !== undefined ? { title: patch.title } : {}),
      ...(patch.description !== undefined ? { description: patch.description } : {}),
      ...(patch.rent !== undefined ? { rent: patch.rent } : {}),
      ...(patch.deposit !== undefined ? { deposit: patch.deposit } : {}),
      ...(patch.houseRules !== undefined ? { houseRules: patch.houseRules } : {}),
      updatedAt: new Date(),
    })
    .where(eq(properties.id, id));

  if (patch.verified) {
    await db
      .update(owners)
      .set({ kycStatus: "verified", verifiedAt: new Date() })
      .where(eq(owners.userId, existing[0].ownerId));
  }

  if (nextStatus === "occupied") {
    await db
      .update(leads)
      .set({ status: "closed" })
      .where(and(eq(leads.propertyId, id), ne(leads.status, "closed")));
  }

  await db.insert(auditLogs).values({
    action: "property.updated",
    targetType: "property",
    targetId: id,
    metadata: patch as Record<string, unknown>,
  });

  return getListingById(id);
}

export class DuplicateLeadError extends Error {
  constructor() {
    super("You already have an active visit request for this room.");
  }
}

export function maskPhoneNumber(phone: string): string {
  const digits = phone.replace(/\s+/g, "");
  if (digits.length < 4) return "Protected";
  return `+91 ••••••${digits.slice(-4)}`;
}

export async function createLead(input: {
  propertyId: string;
  seekerId?: string;
  seekerName: string;
  seekerPhone: string;
  message: string;
  visitTime?: string;
}): Promise<LeadRecord> {
  const existing = await db
    .select({ id: leads.id })
    .from(leads)
    .where(
      and(
        eq(leads.propertyId, input.propertyId),
        eq(leads.seekerPhone, input.seekerPhone),
        ne(leads.status, "closed"),
      ),
    )
    .limit(1);

  if (existing[0]) {
    throw new DuplicateLeadError();
  }

  const inserted = await db
    .insert(leads)
    .values({
      propertyId: input.propertyId,
      seekerId: input.seekerId ?? null,
      seekerName: input.seekerName,
      seekerPhone: input.seekerPhone,
      message: input.message,
      visitTime: input.visitTime ?? null,
      status: "new",
    })
    .returning();

  const prop = await db
    .select({ title: properties.title })
    .from(properties)
    .where(eq(properties.id, input.propertyId))
    .limit(1);

  const row = inserted[0]!;
  return {
    id: row.id,
    propertyId: row.propertyId,
    propertyTitle: prop[0]?.title ?? "Property",
    seekerName: row.seekerName,
    seekerPhone: row.seekerPhone,
    message: row.message,
    visitTime: row.visitTime,
    status: row.status,
    visitCode: row.visitCode,
    visitVerifiedAt: row.visitVerifiedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function getLeads(
  seekerPhone?: string,
  seekerId?: string,
  ownerId?: string,
): Promise<LeadRecord[]> {
  const seekerClause =
    seekerId && seekerPhone
      ? or(eq(leads.seekerId, seekerId), eq(leads.seekerPhone, seekerPhone))
      : seekerId
        ? eq(leads.seekerId, seekerId)
        : seekerPhone
          ? eq(leads.seekerPhone, seekerPhone)
          : undefined;

  const ownerClause = ownerId ? eq(properties.ownerId, ownerId) : undefined;
  const filterClause =
    seekerClause && ownerClause
      ? and(seekerClause, ownerClause)
      : seekerClause ?? ownerClause;

  const rows = await db
    .select({
      lead: leads,
      propertyTitle: properties.title,
    })
    .from(leads)
    .innerJoin(properties, eq(leads.propertyId, properties.id))
    .where(filterClause)
    .orderBy(desc(leads.createdAt))
    .limit(50);

  return rows.map(({ lead, propertyTitle }) => ({
    id: lead.id,
    propertyId: lead.propertyId,
    propertyTitle,
    seekerName: lead.seekerName,
    seekerPhone: lead.seekerPhone,
    message: lead.message,
    visitTime: lead.visitTime,
    status: lead.status,
    visitCode: lead.visitCode,
    visitVerifiedAt: lead.visitVerifiedAt?.toISOString() ?? null,
    createdAt: lead.createdAt.toISOString(),
  }));
}

export async function updateLeadStatus(
  id: string,
  status: LeadRecord["status"],
): Promise<LeadRecord | null> {
  const existing = await db.select().from(leads).where(eq(leads.id, id)).limit(1);
  if (!existing[0]) return null;

  const visitCode =
    status === "visit_scheduled"
      ? existing[0].visitCode ?? String(crypto.randomInt(1000, 10000))
      : existing[0].visitCode;

  const updated = await db
    .update(leads)
    .set({ status, visitCode })
    .where(eq(leads.id, id))
    .returning();

  const row = updated[0];
  if (!row) return null;

  const prop = await db
    .select({ title: properties.title })
    .from(properties)
    .where(eq(properties.id, row.propertyId))
    .limit(1);

  return {
    id: row.id,
    propertyId: row.propertyId,
    propertyTitle: prop[0]?.title ?? "Property",
    seekerName: row.seekerName,
    seekerPhone: row.seekerPhone,
    message: row.message,
    visitTime: row.visitTime,
    status: row.status,
    visitCode: row.visitCode,
    visitVerifiedAt: row.visitVerifiedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function verifyLeadVisitCode(
  id: string,
  code?: string,
): Promise<{ ok: true; lead: LeadRecord } | { ok: false; error: string }> {
  const existing = await db.select().from(leads).where(eq(leads.id, id)).limit(1);
  const row = existing[0];
  if (!row) return { ok: false, error: "Lead not found" };
  if (code && row.visitCode && row.visitCode !== code.trim()) {
    return { ok: false, error: "Invalid visit code" };
  }

  const updated = await db
    .update(leads)
    .set({ visitVerifiedAt: new Date(), status: "visit_scheduled" })
    .where(eq(leads.id, id))
    .returning();

  const saved = updated[0]!;
  const prop = await db
    .select({ title: properties.title })
    .from(properties)
    .where(eq(properties.id, saved.propertyId))
    .limit(1);

  return {
    ok: true,
    lead: {
      id: saved.id,
      propertyId: saved.propertyId,
      propertyTitle: prop[0]?.title ?? "Property",
      seekerName: saved.seekerName,
      seekerPhone: saved.seekerPhone,
      message: saved.message,
      visitTime: saved.visitTime,
      status: saved.status,
      visitCode: saved.visitCode,
      visitVerifiedAt: saved.visitVerifiedAt?.toISOString() ?? null,
      createdAt: saved.createdAt.toISOString(),
    },
  };
}

export async function getMarketDemand(city?: string): Promise<{
  activeSeekers: number;
  avgBudgetMax: number | null;
  city: string | null;
}> {
  const rows = await db
    .select({
      budgetMax: profiles.budgetMax,
      preferredCity: profiles.preferredCity,
    })
    .from(profiles)
    .innerJoin(users, eq(profiles.userId, users.id))
    .where(
      city
        ? and(eq(users.role, "seeker"), ilike(profiles.preferredCity, `%${city}%`))
        : eq(users.role, "seeker"),
    );

  const budgets = rows
    .map((r) => r.budgetMax)
    .filter((b): b is number => typeof b === "number" && b > 0);
  const avgBudgetMax =
    budgets.length > 0
      ? Math.round(budgets.reduce((sum, b) => sum + b, 0) / budgets.length)
      : null;

  return {
    activeSeekers: rows.length,
    avgBudgetMax,
    city: city ?? null,
  };
}

export async function createReport(input: {
  propertyId: string;
  reason: string;
  details?: string;
}): Promise<ReportRecord> {
  const inserted = await db
    .insert(reports)
    .values({
      propertyId: input.propertyId,
      reason: input.reason,
      details: input.details ?? null,
      status: "open",
    })
    .returning();

  const prop = await db
    .select({ title: properties.title })
    .from(properties)
    .where(eq(properties.id, input.propertyId))
    .limit(1);

  const row = inserted[0]!;
  return {
    id: row.id,
    propertyId: row.propertyId,
    propertyTitle: prop[0]?.title ?? "Property",
    reason: row.reason,
    details: row.details,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function getReports(): Promise<ReportRecord[]> {
  const rows = await db
    .select({
      report: reports,
      propertyTitle: properties.title,
    })
    .from(reports)
    .innerJoin(properties, eq(reports.propertyId, properties.id))
    .orderBy(desc(reports.createdAt))
    .limit(50);

  return rows.map(({ report, propertyTitle }) => ({
    id: report.id,
    propertyId: report.propertyId,
    propertyTitle,
    reason: report.reason,
    details: report.details,
    status: report.status,
    createdAt: report.createdAt.toISOString(),
  }));
}

export async function upsertUserByPhone(input: {
  phone: string;
  role: UserRole;
  name?: string;
}) {
  const cleanPhone = input.phone.startsWith("+91")
    ? input.phone
    : `+91${input.phone.replace(/^0/, "")}`;

  const existing = await db
    .select()
    .from(users)
    .where(eq(users.phone, cleanPhone))
    .limit(1);

  if (existing[0]) {
    return existing[0];
  }

  const created = await db
    .insert(users)
    .values({
      phone: cleanPhone,
      role: input.role,
      name:
        input.name ??
        (input.role === "owner" ? "Property Owner" : input.role === "admin" ? "Moderator" : "Citizen Seeker"),
    })
    .returning();

  return created[0]!;
}

export async function upsertUserByGoogle(input: {
  email: string;
  role: UserRole;
  name?: string;
  image?: string;
}) {
  const cleanEmail = input.email.trim().toLowerCase();
  const existing = await db
    .select()
    .from(users)
    .where(eq(users.email, cleanEmail))
    .limit(1);

  if (existing[0]) {
    // Preserve the account's permanent saved role (owner vs seeker) on sign-in
    if (input.image && !existing[0].image) {
      const updated = await db
        .update(users)
        .set({
          ...(input.name && !existing[0].name ? { name: input.name } : {}),
          image: input.image,
          updatedAt: new Date(),
        })
        .where(eq(users.id, existing[0].id))
        .returning();
      return updated[0] ?? existing[0];
    }
    return existing[0];
  }

  const created = await db
    .insert(users)
    .values({
      email: cleanEmail,
      role: input.role,
      name:
        input.name ??
        (input.role === "owner" ? "Room Publisher" : "Stay Finder"),
      image: input.image ?? null,
    })
    .returning();

  return created[0]!;
}

export async function getAutocompleteSuggestions(query: string) {
  const q = query.trim();
  const propAreas = await db
    .selectDistinct({ city: properties.city, area: properties.area })
    .from(properties)
    .where(q ? or(ilike(properties.city, `%${q}%`), ilike(properties.area, `%${q}%`)) : undefined)
    .limit(6);

  const hubs = await db
    .select()
    .from(collegesAndCompanies)
    .where(q ? ilike(collegesAndCompanies.name, `%${q}%`) : undefined)
    .limit(4);

  return [
    ...hubs.map((h) => ({
      label: h.name,
      sublabel: `${h.kind.replace("_", " ")} • ${h.city}`,
      kind: "hub" as const,
      value: h.name,
      city: h.city,
    })),
    ...propAreas.map((a) => ({
      label: `${a.area}, ${a.city}`,
      sublabel: "Area",
      kind: "area" as const,
      value: a.area,
      city: a.city,
    })),
  ];
}
