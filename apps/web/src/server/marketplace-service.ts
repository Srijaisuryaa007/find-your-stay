import {
  and,
  db,
  desc,
  eq,
  ilike,
  leads,
  lte,
  ne,
  or,
  owners,
  properties,
  reports,
  reviews,
  savedSearches,
  users,
} from "@stayfinder/db";
import type { SessionUser } from "@/server/auth-session";

export async function isContactUnlockedForUser(
  propertyId: string,
  ownerId: string,
  contactPrivacy: "public" | "on_request" | "on_approval",
  session: SessionUser | null,
): Promise<boolean> {
  if (session?.id === ownerId || session?.role === "admin") return true;
  if (session?.role === "owner") return false;
  if (contactPrivacy === "public") return true;
  if (!session) return false;

  const seekerMatch = session.phone
    ? or(eq(leads.seekerId, session.id), eq(leads.seekerPhone, session.phone))!
    : eq(leads.seekerId, session.id);

  const conds = [
    eq(leads.propertyId, propertyId),
    seekerMatch,
    ne(leads.status, "closed"),
  ];
  if (contactPrivacy === "on_approval") {
    conds.push(eq(leads.status, "approved"));
  }

  const matched = await db
    .select({ id: leads.id })
    .from(leads)
    .where(and(...conds))
    .limit(1);

  return Boolean(matched[0]);
}

export async function getReviewsForProperty(propertyId: string) {
  const rows = await db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      comment: reviews.comment,
      createdAt: reviews.createdAt,
      authorName: users.name,
    })
    .from(reviews)
    .innerJoin(users, eq(reviews.authorId, users.id))
    .where(eq(reviews.propertyId, propertyId))
    .orderBy(desc(reviews.createdAt))
    .limit(20);

  return rows.map((r) => ({
    id: r.id,
    rating: r.rating,
    comment: r.comment,
    authorName: r.authorName ?? "Verified Visitor",
    createdAt: r.createdAt.toISOString(),
  }));
}

export async function addVerifiedReview(input: {
  propertyId: string;
  authorId: string;
  authorPhone: string;
  rating: number;
  comment: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const verifiedVisit = await db
    .select({ id: leads.id, visitVerifiedAt: leads.visitVerifiedAt })
    .from(leads)
    .where(
      and(
        eq(leads.propertyId, input.propertyId),
        eq(leads.seekerPhone, input.authorPhone),
      ),
    )
    .limit(1);

  if (!verifiedVisit[0]?.visitVerifiedAt) {
    return {
      ok: false,
      error: "Only seekers with a doorstep-verified visit can post a review.",
    };
  }

  await db.insert(reviews).values({
    propertyId: input.propertyId,
    authorId: input.authorId,
    rating: input.rating,
    comment: input.comment,
  });

  return { ok: true };
}

export async function listSavedSearchesWithMatches(userId: string) {
  const rows = await db
    .select()
    .from(savedSearches)
    .where(eq(savedSearches.userId, userId))
    .orderBy(desc(savedSearches.createdAt))
    .limit(10);

  const results = [];
  for (const s of rows) {
    const conds = [eq(properties.isDeleted, false), eq(properties.status, "vacant")];
    if (s.city) conds.push(ilike(properties.city, `%${s.city}%`));
    if (s.type) conds.push(eq(properties.type, s.type as typeof properties.$inferSelect.type));
    if (s.maxRent) conds.push(lte(properties.rent, s.maxRent));

    const matches = await db
      .select({ id: properties.id, title: properties.title, rent: properties.rent })
      .from(properties)
      .where(and(...conds))
      .orderBy(desc(properties.createdAt))
      .limit(5);

    results.push({
      id: s.id,
      city: s.city,
      type: s.type,
      maxRent: s.maxRent,
      matchCount: matches.length,
      latestMatch: matches[0] ?? null,
      createdAt: s.createdAt.toISOString(),
    });
  }

  return results;
}

export async function createSavedSearch(input: {
  userId: string;
  city?: string;
  type?: string;
  maxRent?: number;
}) {
  const inserted = await db
    .insert(savedSearches)
    .values({
      userId: input.userId,
      city: input.city?.trim() || null,
      type: input.type?.trim() || null,
      maxRent: input.maxRent ?? null,
    })
    .returning();
  return inserted[0]!;
}

export async function deleteSavedSearch(userId: string, id: string) {
  await db
    .delete(savedSearches)
    .where(and(eq(savedSearches.id, id), eq(savedSearches.userId, userId)));
}

export async function getOwnerKyc(userId: string) {
  const rows = await db
    .select()
    .from(owners)
    .where(eq(owners.userId, userId))
    .limit(1);
  return rows[0] ?? null;
}

export async function submitOwnerKyc(input: {
  userId: string;
  businessName: string;
  ownerType: "owner" | "broker" | "pg_manager";
  kycDocRef: string;
  propertyProofRef?: string;
}) {
  await db
    .insert(owners)
    .values({
      userId: input.userId,
      businessName: input.businessName,
      ownerType: input.ownerType,
      kycDocRef: input.kycDocRef,
      propertyProofRef: input.propertyProofRef ?? null,
      rejectionReason: null,
      kycStatus: "pending",
    })
    .onConflictDoUpdate({
      target: owners.userId,
      set: {
        businessName: input.businessName,
        ownerType: input.ownerType,
        kycDocRef: input.kycDocRef,
        ...(input.propertyProofRef !== undefined
          ? { propertyProofRef: input.propertyProofRef }
          : {}),
        rejectionReason: null,
        kycStatus: "pending",
      },
    });
  return getOwnerKyc(input.userId);
}

export async function createReportAndAutoModerate(input: {
  reporterId: string;
  propertyId: string;
  reason: string;
  details?: string;
}) {
  await db.insert(reports).values({
    reporterId: input.reporterId,
    propertyId: input.propertyId,
    reason: input.reason,
    details: input.details ?? null,
    status: "open",
  });

  const openReports = await db
    .select({ id: reports.id })
    .from(reports)
    .where(and(eq(reports.propertyId, input.propertyId), eq(reports.status, "open")));

  let autoHidden = false;
  if (openReports.length >= 3) {
    await db
      .update(properties)
      .set({ status: "draft", verified: false, updatedAt: new Date() })
      .where(and(eq(properties.id, input.propertyId), ne(properties.status, "blocked")));
    autoHidden = true;
  }

  return { openReportsCount: openReports.length, autoHidden };
}
