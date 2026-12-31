import {
  boolean,
  customType,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

// PostGIS geography(Point, 4326) custom column type
export const geographyPoint = customType<{
  data: { lat: number; lng: number } | string;
  driverData: string;
}>({
  dataType() {
    return "geography";
  },
  toDriver(value) {
    if (typeof value === "string") return value;
    return `SRID=4326;POINT(${value.lng} ${value.lat})`;
  },
});

export const userRoleEnum = pgEnum("user_role", ["seeker", "owner", "admin"]);
export const kycStatusEnum = pgEnum("kyc_status", ["pending", "verified", "rejected"]);
export const propertyTypeEnum = pgEnum("property_type", [
  "pg",
  "single_room",
  "one_rk",
  "one_bhk",
  "two_bhk_shared",
  "hostel",
]);
export const genderPrefEnum = pgEnum("gender_pref", ["boys", "girls", "any"]);
export const sharingTypeEnum = pgEnum("sharing_type", ["single", "double", "triple", "private"]);
export const furnishingEnum = pgEnum("furnishing", [
  "unfurnished",
  "semi_furnished",
  "fully_furnished",
]);
export const propertyStatusEnum = pgEnum("property_status", [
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
export const leadStatusEnum = pgEnum("lead_status", [
  "new",
  "contacted",
  "visit_scheduled",
  "closed",
  "requested",
  "visited",
  "approved",
  "booked",
  "rejected",
  "cancelled",
  "expired",
]);
export const reportStatusEnum = pgEnum("report_status", ["open", "resolved", "dismissed"]);

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  phone: text("phone").unique(),
  email: text("email").unique(),
  passwordHash: text("password_hash"),
  name: text("name"),
  image: text("image"),
  role: userRoleEnum("role").notNull().default("seeker"),
  roles: jsonb("roles").$type<string[]>().notNull().default(["seeker"]),
  isDeleted: boolean("is_deleted").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const profiles = pgTable("profiles", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  occupation: text("occupation"), // student | working_professional
  collegeOrCompany: text("college_or_company"),
  preferredCity: text("preferred_city"),
  budgetMax: integer("budget_max"),
  genderPref: text("gender_pref"), // boys | girls | any
  moveInDate: text("move_in_date"),
  dpdpConsentAt: timestamp("dpdp_consent_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const owners = pgTable("owners", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  businessName: text("business_name"),
  ownerType: text("owner_type").notNull().default("owner"), // owner | broker | pg_manager
  whatsappNumber: text("whatsapp_number"),
  kycStatus: kycStatusEnum("kyc_status").notNull().default("pending"),
  kycDocRef: text("kyc_doc_ref"),
  propertyProofRef: text("property_proof_ref"),
  rejectionReason: text("rejection_reason"),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const properties = pgTable(
  "properties",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: propertyTypeEnum("type").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    rent: integer("rent").notNull(),
    deposit: integer("deposit").notNull(),
    genderPref: genderPrefEnum("gender_pref").notNull().default("any"),
    sharing: sharingTypeEnum("sharing").notNull().default("single"),
    furnishing: furnishingEnum("furnishing").notNull().default("semi_furnished"),
    foodIncluded: boolean("food_included").notNull().default(false),
    ac: boolean("ac").notNull().default(false),
    wifi: boolean("wifi").notNull().default(true),
    attachedBathroom: boolean("attached_bathroom").notNull().default(false),
    parking: boolean("parking").notNull().default(false),
    studentFriendly: boolean("student_friendly").notNull().default(true),
    professionalFriendly: boolean("professional_friendly").notNull().default(true),
    availableFrom: date("available_from").notNull(),
    status: propertyStatusEnum("status").notNull().default("vacant"),
    geo: geographyPoint("geo"),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
    city: text("city").notNull(),
    area: text("area").notNull(),
    address: text("address").notNull(),
    houseRules: jsonb("house_rules").$type<string[]>().notNull().default([]),
    contactPrivacy: text("contact_privacy").notNull().default("public"),
    totalBeds: integer("total_beds").notNull().default(1),
    availableBeds: integer("available_beds").notNull().default(1),
    lastConfirmedAt: timestamp("last_confirmed_at", { withTimezone: true }).defaultNow(),
    autoPausedReason: text("auto_paused_reason"),
    photoHashes: jsonb("photo_hashes").$type<string[]>().notNull().default([]),
    verified: boolean("verified").notNull().default(false),
    viewsCount: integer("views_count").notNull().default(0),
    isDeleted: boolean("is_deleted").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("properties_city_type_rent_avail_idx").on(
      table.city,
      table.type,
      table.rent,
      table.availableFrom,
    ),
    index("properties_status_created_idx").on(table.status, table.createdAt),
  ],
);

export const propertyImages = pgTable("property_images", {
  id: uuid("id").defaultRandom().primaryKey(),
  propertyId: uuid("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  blurDataUrl: text("blur_data_url"),
  position: integer("position").notNull().default(0),
});

export const amenities = pgTable("amenities", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  label: text("label").notNull(),
  icon: text("icon").notNull(),
});

export const propertyAmenities = pgTable(
  "property_amenities",
  {
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    amenityId: uuid("amenity_id")
      .notNull()
      .references(() => amenities.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.propertyId, table.amenityId] })],
);

export const savedListings = pgTable(
  "saved_listings",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.propertyId] })],
);

export const leads = pgTable(
  "leads",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    seekerId: uuid("seeker_id").references(() => users.id, { onDelete: "set null" }),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    seekerName: text("seeker_name").notNull(),
    seekerPhone: text("seeker_phone").notNull(),
    message: text("message").notNull(),
    visitTime: text("visit_time"),
    status: leadStatusEnum("status").notNull().default("new"),
    visitCode: text("visit_code"),
    visitVerifiedAt: timestamp("visit_verified_at", { withTimezone: true }),
    proposedSlot: text("proposed_slot"),
    seekerConfirmedVisitAt: timestamp("seeker_confirmed_visit_at", { withTimezone: true }),
    ownerConfirmedVisitAt: timestamp("owner_confirmed_visit_at", { withTimezone: true }),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    holdExpiresAt: timestamp("hold_expires_at", { withTimezone: true }),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    lastMessageAt: timestamp("last_message_at", { withTimezone: true }).defaultNow(),
    hasOpenDispute: boolean("has_open_dispute").notNull().default(false),
    blockedByUserId: uuid("blocked_by_user_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("leads_property_created_idx").on(table.propertyId, table.createdAt)],
);

export const reports = pgTable("reports", {
  id: uuid("id").defaultRandom().primaryKey(),
  reporterId: uuid("reporter_id").references(() => users.id, { onDelete: "set null" }),
  propertyId: uuid("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  reason: text("reason").notNull(),
  details: text("details"),
  status: reportStatusEnum("status").notNull().default("open"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const reviews = pgTable("reviews", {
  id: uuid("id").defaultRandom().primaryKey(),
  propertyId: uuid("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  authorId: uuid("author_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  rating: integer("rating").notNull(),
  comment: text("comment").notNull(),
  verifiedSource: text("verified_source").notNull().default("visit"), // visit | stay
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const collegesAndCompanies = pgTable("colleges_and_companies", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  kind: text("kind").notNull(), // college | company | tech_park
  city: text("city").notNull(),
  area: text("area").notNull(),
  geo: geographyPoint("geo"),
  lat: doublePrecision("lat").notNull(),
  lng: doublePrecision("lng").notNull(),
});

export const savedSearches = pgTable("saved_searches", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  city: text("city"),
  type: text("type"),
  maxRent: integer("max_rent"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const bookings = pgTable("bookings", {
  id: uuid("id").defaultRandom().primaryKey(),
  propertyId: uuid("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  leadId: uuid("lead_id").references(() => leads.id, { onDelete: "set null" }),
  seekerId: uuid("seeker_id").references(() => users.id, { onDelete: "set null" }),
  seekerName: text("seeker_name").notNull(),
  seekerPhone: text("seeker_phone").notNull(),
  paymentMethod: text("payment_method").notNull(),
  paymentRef: text("payment_ref").notNull(),
  idempotencyKey: text("idempotency_key").unique(),
  gatewayOrderId: text("gateway_order_id").unique(),
  gatewayPaymentId: text("gateway_payment_id"),
  rentAmount: integer("rent_amount").notNull(),
  depositAmount: integer("deposit_amount").notNull(),
  platformFee: integer("platform_fee").notNull(),
  taxAmount: integer("tax_amount").notNull(),
  totalAmount: integer("total_amount").notNull(),
  refundPolicyVersion: text("refund_policy_version").notNull().default("2026-12-v1"),
  refundAmount: integer("refund_amount").notNull().default(0),
  refundRef: text("refund_ref"),
  refundReason: text("refund_reason"),
  refundedAt: timestamp("refunded_at", { withTimezone: true }),
  webhookProcessedAt: timestamp("webhook_processed_at", { withTimezone: true }),
  status: text("status").notNull().default("paid"), // pending_payment | paid | failed | refund_pending | refunded
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const leadMessages = pgTable("lead_messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  leadId: uuid("lead_id")
    .notNull()
    .references(() => leads.id, { onDelete: "cascade" }),
  senderId: uuid("sender_id").references(() => users.id, { onDelete: "set null" }),
  senderRole: text("sender_role").notNull(),
  senderName: text("sender_name").notNull(),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  targetType: text("target_type").notNull(),
  targetId: text("target_id").notNull(),
  metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const complaintTickets = pgTable("complaint_tickets", {
  id: uuid("id").defaultRandom().primaryKey(),
  propertyId: uuid("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  category: text("category").notNull().default("other"), // water | wifi | food | electricity | cleanliness | other
  title: text("title").notNull(),
  description: text("description").notNull(),
  status: text("status").notNull().default("open"), // open | in_progress | resolved
  ownerNote: text("owner_note"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const propertyNotices = pgTable("property_notices", {
  id: uuid("id").defaultRandom().primaryKey(),
  propertyId: uuid("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  ownerId: uuid("owner_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  kind: text("kind").notNull().default("notice"), // notice | food_menu
  title: text("title").notNull(),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const moveOutChecklists = pgTable("move_out_checklists", {
  id: uuid("id").defaultRandom().primaryKey(),
  bookingId: uuid("booking_id").references(() => bookings.id, { onDelete: "set null" }),
  propertyId: uuid("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  moveInPhotos: jsonb("move_in_photos").$type<string[]>().notNull().default([]),
  agreementRef: text("agreement_ref"),
  noticeDays: integer("notice_days").notNull().default(30),
  deductions: jsonb("deductions").$type<Array<{ label: string; amount: number }>>().notNull().default([]),
  disputeOpen: boolean("dispute_open").notNull().default(false),
  disputeReason: text("dispute_reason"),
  status: text("status").notNull().default("active"), // active | notice_given | settled | disputed
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
