import { z } from "zod";

export const UserRoleSchema = z.enum(["seeker", "owner", "admin"]);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const PropertyTypeSchema = z.enum([
  "pg",
  "single_room",
  "one_rk",
  "one_bhk",
  "two_bhk_shared",
  "hostel",
]);
export type PropertyType = z.infer<typeof PropertyTypeSchema>;

export const GenderPrefSchema = z.enum(["boys", "girls", "any"]);
export type GenderPref = z.infer<typeof GenderPrefSchema>;

export const SharingTypeSchema = z.enum(["single", "double", "triple", "private"]);
export type SharingType = z.infer<typeof SharingTypeSchema>;

export const FurnishingSchema = z.enum(["unfurnished", "semi_furnished", "fully_furnished"]);
export type Furnishing = z.infer<typeof FurnishingSchema>;

export const PropertyStatusSchema = z.enum([
  "vacant",
  "occupied",
  "draft",
  "blocked",
  "pending_review",
  "live",
  "paused",
  "full",
  "rejected",
]);
export type PropertyStatus = z.infer<typeof PropertyStatusSchema>;

export const SearchFiltersSchema = z.object({
  q: z.string().trim().max(120).optional(),
  city: z.string().trim().max(60).optional(),
  area: z.string().trim().max(80).optional(),
  type: PropertyTypeSchema.optional(),
  genderPref: GenderPrefSchema.optional(),
  sharing: SharingTypeSchema.optional(),
  furnishing: FurnishingSchema.optional(),
  minRent: z.coerce.number().int().min(0).max(200000).optional(),
  maxRent: z.coerce.number().int().min(0).max(200000).optional(),
  foodIncluded: z.coerce.boolean().optional(),
  ac: z.coerce.boolean().optional(),
  wifi: z.coerce.boolean().optional(),
  attachedBathroom: z.coerce.boolean().optional(),
  parking: z.coerce.boolean().optional(),
  studentFriendly: z.coerce.boolean().optional(),
  professionalFriendly: z.coerce.boolean().optional(),
  availableFrom: z.string().optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  radiusKm: z.coerce.number().min(0.5).max(50).default(5),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  ownerId: z.string().uuid().optional(),
});

export type SearchFilters = z.infer<typeof SearchFiltersSchema>;

export const CreateLeadSchema = z.object({
  propertyId: z.string().uuid(),
  message: z.string().trim().min(5).max(500),
  visitTime: z.string().trim().max(100).optional(),
  phone: z
    .string()
    .trim()
    .regex(/^(\+91|0)?[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
});

export type CreateLeadDto = z.infer<typeof CreateLeadSchema>;
