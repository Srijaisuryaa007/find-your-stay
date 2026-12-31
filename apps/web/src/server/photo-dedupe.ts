import crypto from "node:crypto";
import { db, eq, ne, properties } from "@stayfinder/db";

export function hashImageReferences(images: string[]): string[] {
  return images.map((raw) => {
    const normalized = raw.trim().split("?")[0]?.toLowerCase() ?? raw.trim().toLowerCase();
    return crypto.createHash("sha256").update(normalized).digest("hex").slice(0, 16);
  });
}

/**
 * Checks whether any image hash is already used by another active listing.
 */
export async function findDuplicatePhotoListing(
  hashes: string[],
  excludeListingId?: string,
): Promise<{ duplicateListingId: string; title: string } | null> {
  if (hashes.length === 0) return null;
  const rows = await db
    .select({ id: properties.id, title: properties.title, photoHashes: properties.photoHashes })
    .from(properties)
    .where(
      excludeListingId
        ? ne(properties.id, excludeListingId)
        : eq(properties.isDeleted, false),
    )
    .limit(200);

  const hashSet = new Set(hashes);
  for (const row of rows) {
    if (excludeListingId && row.id === excludeListingId) continue;
    const existing = Array.isArray(row.photoHashes) ? row.photoHashes : [];
    if (existing.some((h) => hashSet.has(h))) {
      return { duplicateListingId: row.id, title: row.title };
    }
  }
  return null;
}
