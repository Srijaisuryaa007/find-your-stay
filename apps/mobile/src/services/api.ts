import Constants from "expo-constants";
import { Platform } from "react-native";
import type { SeedListingRecord } from "@stayfinder/db/seed-catalog";
import type { UserRole } from "@stayfinder/validators";
import { useAppStore, type MobileFilters, type MobileUser } from "@/stores/app-store";

function authHeaders(extra?: Record<string, string>): Record<string, string> {
  const token = useAppStore.getState().authToken;
  return {
    ...(extra ?? {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

const PRODUCTION_API_URL = "https://find-your-stay.amplify.app";

function getApiBaseUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (envUrl) return envUrl.replace(/\/+$/, "");

  return PRODUCTION_API_URL;
}

export const API_BASE_URL = getApiBaseUrl();

async function fetchWithTimeout(
  url: string,
  init?: RequestInit,
  timeoutMs = 25000,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export interface MobileListing extends SeedListingRecord {
  contactPrivacy?: "public" | "on_request" | "on_approval";
  totalBeds?: number;
  availableBeds?: number;
  contactUnlocked?: boolean;
}

export interface MobileLead {
  id: string;
  propertyId: string;
  propertyTitle: string;
  seekerName: string;
  seekerPhone: string;
  message: string;
  visitTime?: string | null;
  status: string;
  visitCode?: string | null;
  visitVerifiedAt?: string | null;
  createdAt: string;
}

export interface MobileReview {
  id: string;
  rating: number;
  comment: string;
  authorName: string;
  createdAt: string;
}

export interface MobileSavedSearch {
  id: string;
  city: string | null;
  type: string | null;
  maxRent: number | null;
  matchCount: number;
  latestMatch: { id: string; title: string; rent: number } | null;
  createdAt: string;
}

export interface MobileKyc {
  userId: string;
  businessName: string | null;
  ownerType: string;
  kycStatus: "pending" | "verified" | "rejected";
  kycDocRef: string | null;
}

export async function fetchListingsApi(
  filters: Partial<MobileFilters> & { ownerId?: string },
): Promise<{
  items: MobileListing[];
  total: number;
}> {
  const params = new URLSearchParams();
  if (filters.ownerId) params.set("ownerId", filters.ownerId);
  if (filters.q) params.set("q", filters.q);
  if (filters.city) params.set("city", filters.city);
  if (filters.type) params.set("type", filters.type);
  if (filters.genderPref) params.set("genderPref", filters.genderPref);
  if (filters.sharing) params.set("sharing", filters.sharing);
  if (filters.furnishing) params.set("furnishing", filters.furnishing);
  if (filters.maxRent) params.set("maxRent", String(filters.maxRent));
  if (filters.foodIncluded) params.set("foodIncluded", "true");
  if (filters.ac) params.set("ac", "true");
  if (filters.wifi) params.set("wifi", "true");
  if (filters.attachedBathroom) params.set("attachedBathroom", "true");
  if (filters.parking) params.set("parking", "true");
  params.set("limit", "40");

  if (filters.ownerId) params.set("_t", String(Date.now()));
  const res = await fetchWithTimeout(
    `${API_BASE_URL}/api/listings?${params.toString()}`,
    filters.ownerId ? { cache: "no-store" } : undefined,
  );
  if (!res.ok) {
    throw new Error(`Failed to load listings (${res.status})`);
  }
  return (await res.json()) as { items: MobileListing[]; total: number };
}

export async function fetchListingByIdApi(id: string): Promise<MobileListing | null> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/api/listings/${id}`, {
    headers: authHeaders(),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { listing: MobileListing };
  return data.listing;
}

export async function uploadPhotoApi(localUri: string): Promise<string> {
  const filename = localUri.split("/").pop() ?? `room-${Date.now()}.jpg`;
  const ext = filename.split(".").pop()?.toLowerCase();
  const mimeType =
    ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";

  if (Platform.OS === "web") {
    const fileRes = await fetch(localUri);
    const blob = await fileRes.blob();
    const form = new FormData();
    form.append("file", blob, filename);
    const res = await fetch(`${API_BASE_URL}/api/uploads/local`, {
      method: "POST",
      headers: authHeaders(),
      body: form,
    });
    if (!res.ok) {
      throw new Error("Photo upload failed");
    }
    const data = (await res.json()) as { url: string };
    return data.url;
  }

  // Native React Native fetch (expo/fetch) rejects { uri, name, type } FormData parts;
  // XMLHttpRequest uses React Native's native multipart uploader which supports file:// and content:// URIs.
  return await new Promise<string>((resolve, reject) => {
    const form = new FormData();
    form.append("file", {
      uri: localUri,
      name: filename,
      type: mimeType,
    } as unknown as Blob);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_BASE_URL}/api/uploads/local`);
    const token = useAppStore.getState().authToken;
    if (token) {
      xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    }
    xhr.timeout = 20000;

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText) as { url?: string };
          if (data.url) {
            resolve(data.url);
          } else {
            reject(new Error("Upload succeeded without image URL"));
          }
        } catch {
          reject(new Error("Invalid upload response"));
        }
      } else {
        reject(new Error(`Photo upload failed (${xhr.status})`));
      }
    };

    xhr.onerror = () => reject(new Error("Network error while uploading photo"));
    xhr.ontimeout = () => reject(new Error("Photo upload timed out"));
    xhr.send(form);
  });
}

export async function createListingApi(input: {
  ownerPhone: string;
  ownerName: string;
  title: string;
  description: string;
  type: SeedListingRecord["type"];
  rent: number;
  deposit: number;
  city: string;
  area: string;
  address: string;
  foodIncluded: boolean;
  ac: boolean;
  wifi: boolean;
  attachedBathroom: boolean;
  parking: boolean;
  genderPref?: SeedListingRecord["genderPref"];
  sharing?: SeedListingRecord["sharing"];
  furnishing?: SeedListingRecord["furnishing"];
  houseRules?: string[];
  contactPrivacy?: "public" | "on_request" | "on_approval";
  totalBeds?: number;
  imageUri?: string;
}): Promise<MobileListing> {
  let finalImageUrl =
    "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=900&q=80";

  if (input.imageUri) {
    finalImageUrl = await uploadPhotoApi(input.imageUri);
  }

  const res = await fetch(`${API_BASE_URL}/api/listings`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      ...input,
      genderPref: input.genderPref ?? "any",
      sharing: input.sharing ?? "double",
      furnishing: input.furnishing ?? "fully_furnished",
      houseRules: input.houseRules,
      studentFriendly: true,
      professionalFriendly: true,
      availableFrom: new Date().toISOString().slice(0, 10),
      images: [finalImageUrl],
    }),
  });

  if (!res.ok) {
    const err = (await res.json()) as { error?: string };
    throw new Error(err.error ?? "Failed to publish listing");
  }
  const data = (await res.json()) as { listing: SeedListingRecord };
  return data.listing;
}

export async function patchListingApi(
  id: string,
  patch: Partial<
    Pick<
      MobileListing,
      | "status"
      | "verified"
      | "availableBeds"
      | "totalBeds"
      | "contactPrivacy"
      | "title"
      | "description"
      | "rent"
      | "deposit"
      | "houseRules"
    >
  >,
): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/api/listings/${id}`, {
    method: "PATCH",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(patch),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? "Failed to update listing");
  }
}

export async function deleteListingApi(id: string): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/api/listings/${id}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? "Failed to delete listing");
  }
}

export async function submitLeadApi(payload: {
  propertyId: string;
  propertyTitle: string;
  seekerName: string;
  phone: string;
  visitTime?: string;
  message: string;
}): Promise<{ ok: boolean }> {
  const res = await fetch(`${API_BASE_URL}/api/leads`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = (await res.json()) as { error?: string };
    throw new Error(err.error ?? "Failed to send visit request");
  }
  return { ok: true };
}

export async function fetchLeadsApi(seekerPhone?: string): Promise<MobileLead[]> {
  const qs = seekerPhone ? `?seekerPhone=${encodeURIComponent(seekerPhone)}` : "";
  const res = await fetchWithTimeout(`${API_BASE_URL}/api/leads${qs}`, {
    headers: authHeaders(),
  });
  if (!res.ok) return [];
  const data = (await res.json()) as { leads: MobileLead[] };
  return data.leads;
}

export async function patchLeadApi(
  id: string,
  status:
    | "new"
    | "contacted"
    | "requested"
    | "visit_scheduled"
    | "visited"
    | "approved"
    | "booked"
    | "rejected"
    | "cancelled"
    | "expired"
    | "closed",
): Promise<MobileLead> {
  const res = await fetch(`${API_BASE_URL}/api/leads/${id}`, {
    method: "PATCH",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ status }),
  });
  if (!res.ok) {
    throw new Error("Failed to update lead status");
  }
  const data = (await res.json()) as { lead: MobileLead };
  return data.lead;
}

export async function verifyVisitCodeApi(id: string, code?: string): Promise<MobileLead> {
  const res = await fetch(`${API_BASE_URL}/api/leads/${id}`, {
    method: "PATCH",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ action: "verify_visit", ...(code ? { code } : {}) }),
  });
  const data = (await res.json()) as { lead?: MobileLead; error?: string };
  if (!res.ok || !data.lead) {
    throw new Error(data.error ?? "Invalid visit code");
  }
  return data.lead;
}

export async function fetchReviewsApi(propertyId: string): Promise<MobileReview[]> {
  const res = await fetchWithTimeout(
    `${API_BASE_URL}/api/reviews?propertyId=${encodeURIComponent(propertyId)}`,
  );
  if (!res.ok) return [];
  const data = (await res.json()) as { reviews: MobileReview[] };
  return data.reviews ?? [];
}

export async function submitReviewApi(input: {
  propertyId: string;
  rating: number;
  comment: string;
}): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/api/reviews`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const err = (await res.json()) as { error?: string };
    throw new Error(err.error ?? "Could not submit review");
  }
}

export async function fetchSavedSearchesApi(): Promise<MobileSavedSearch[]> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/api/saved-searches`, {
    headers: authHeaders(),
  });
  if (!res.ok) return [];
  const data = (await res.json()) as { searches: MobileSavedSearch[] };
  return data.searches ?? [];
}

export async function createSavedSearchApi(input: {
  city?: string;
  type?: string;
  maxRent?: number;
}): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/api/saved-searches`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const err = (await res.json()) as { error?: string };
    throw new Error(err.error ?? "Failed to save search alert");
  }
}

export async function deleteSavedSearchApi(id: string): Promise<void> {
  await fetch(`${API_BASE_URL}/api/saved-searches?id=${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
}

export async function fetchKycApi(): Promise<MobileKyc | null> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/api/kyc`, {
    headers: authHeaders(),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { kyc: MobileKyc | null };
  return data.kyc;
}

export async function submitKycApi(input: {
  businessName: string;
  ownerType: "owner" | "broker" | "pg_manager";
  kycDocRef: string;
}): Promise<MobileKyc | null> {
  const res = await fetch(`${API_BASE_URL}/api/kyc`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(input),
  });
  const data = (await res.json()) as { kyc?: MobileKyc; error?: string };
  if (!res.ok) {
    throw new Error(data.error ?? "KYC submission failed");
  }
  return data.kyc ?? null;
}

export async function submitReportApi(input: {
  propertyId: string;
  reason: string;
  details?: string;
}): Promise<{ autoHidden?: boolean }> {
  const res = await fetch(`${API_BASE_URL}/api/reports`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const err = (await res.json()) as { error?: string };
    throw new Error(err.error ?? "Failed to submit report");
  }
  return (await res.json()) as { autoHidden?: boolean };
}

export interface MobileBookingReceipt {
  id: string;
  propertyId: string;
  propertyTitle: string;
  propertyCity: string;
  propertyArea: string;
  seekerName: string;
  seekerPhone: string;
  paymentMethod: "UPI" | "Card" | "NetBanking" | string;
  paymentRef: string;
  rentAmount: number;
  depositAmount: number;
  platformFee: number;
  taxAmount: number;
  totalAmount: number;
  status: string;
  createdAt: string;
}

export async function createBookingApi(input: {
  propertyId: string;
  seekerName: string;
  seekerPhone: string;
  paymentMethod: "UPI" | "Card" | "NetBanking";
  includeDeposit: boolean;
}): Promise<MobileBookingReceipt> {
  const res = await fetch(`${API_BASE_URL}/api/bookings`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(input),
  });
  const data = (await res.json()) as {
    booking?: MobileBookingReceipt;
    error?: string;
  };
  if (!res.ok || !data.booking) {
    throw new Error(data.error ?? "Booking failed");
  }
  return data.booking;
}

export interface MobileTicketMessage {
  id: string;
  leadId: string;
  senderRole: "seeker" | "owner" | "system" | string;
  senderName: string;
  body: string;
  createdAt: string;
}

export async function fetchLeadMessagesApi(leadId: string): Promise<{
  leadStatus: string;
  messages: MobileTicketMessage[];
}> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/api/leads/${leadId}/messages`, {
    headers: authHeaders(),
  });
  if (!res.ok) {
    return { leadStatus: "new", messages: [] };
  }
  return (await res.json()) as {
    leadStatus: string;
    messages: MobileTicketMessage[];
  };
}

export async function sendLeadMessageApi(
  leadId: string,
  body: string,
): Promise<MobileTicketMessage> {
  const res = await fetch(`${API_BASE_URL}/api/leads/${leadId}/messages`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ body }),
  });
  const data = (await res.json()) as { message?: MobileTicketMessage; error?: string };
  if (!res.ok || !data.message) {
    throw new Error(data.error ?? "Failed to send message");
  }
  return data.message;
}

export async function fetchMarketDemandApi(city?: string): Promise<{
  activeSeekers: number;
  avgBudgetMax: number | null;
  city: string | null;
}> {
  const qs = city ? `?city=${encodeURIComponent(city)}` : "";
  const res = await fetchWithTimeout(`${API_BASE_URL}/api/demand${qs}`);
  if (!res.ok) return { activeSeekers: 0, avgBudgetMax: null, city: city ?? null };
  return (await res.json()) as {
    activeSeekers: number;
    avgBudgetMax: number | null;
    city: string | null;
  };
}

export async function requestOtpApi(phone: string): Promise<{ devCode?: string }> {
  const res = await fetch(`${API_BASE_URL}/api/auth/otp/request`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone }),
  });
  const data = (await res.json()) as { devCode?: string; error?: string };
  if (!res.ok) {
    throw new Error(data.error ?? "Failed to send OTP");
  }
  return data;
}

export async function verifyOtpApi(input: {
  phone: string;
  code: string;
  role: UserRole;
  mode?: "signin" | "signup";
  name?: string;
}): Promise<{ user: MobileUser; token: string }> {
  const res = await fetch(`${API_BASE_URL}/api/auth/otp/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = (await res.json()) as {
    user?: MobileUser;
    token?: string;
    error?: string;
  };
  if (!res.ok || !data.user || !data.token) {
    throw new Error(data.error ?? "OTP verification failed");
  }
  return { user: data.user, token: data.token };
}

function toBase64Url(input: string): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let out = "";
  for (let i = 0; i < input.length; i += 3) {
    const a = input.charCodeAt(i);
    const b = i + 1 < input.length ? input.charCodeAt(i + 1) : 0;
    const c = i + 2 < input.length ? input.charCodeAt(i + 2) : 0;
    const triplet = (a << 16) | (b << 8) | c;
    out += chars[(triplet >> 18) & 63];
    out += chars[(triplet >> 12) & 63];
    out += i + 1 < input.length ? chars[(triplet >> 6) & 63] : "";
    out += i + 2 < input.length ? chars[triplet & 63] : "";
  }
  return out.replace(/\+/g, "-").replace(/\//g, "_");
}

export async function getGoogleAuthUrlApi(redirectTo: string): Promise<string> {
  const redirectToB64 = toBase64Url(redirectTo);
  const res = await fetchWithTimeout(
    `${API_BASE_URL}/api/auth/google?redirectToB64=${redirectToB64}`,
  );
  const raw = await res.text();
  let data: { url?: string; error?: string } = {};
  try {
    data = JSON.parse(raw) as { url?: string; error?: string };
  } catch {
    throw new Error(`Google sign-in server returned unexpected response (HTTP ${res.status})`);
  }
  if (!res.ok || !data.url) {
    throw new Error(data.error ?? "Google sign-in is not configured");
  }
  return data.url;
}

export async function verifyGoogleAuthApi(input: {
  accessToken: string;
  role: UserRole;
  mode?: "signin" | "signup";
}): Promise<{ user: MobileUser; token: string }> {
  const res = await fetch(`${API_BASE_URL}/api/auth/google`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = (await res.json()) as {
    user?: MobileUser;
    token?: string;
    error?: string;
  };
  if (!res.ok || !data.user || !data.token) {
    throw new Error(data.error ?? "Google verification failed");
  }
  return { user: data.user, token: data.token };
}

export async function passwordAuthApi(input: {
  mode: "signin" | "signup";
  identifier: string;
  password: string;
  role: UserRole;
  name?: string;
}): Promise<{ user: MobileUser; token: string }> {
  const res = await fetch(`${API_BASE_URL}/api/auth/password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = (await res.json()) as {
    user?: MobileUser;
    token?: string;
    error?: string;
  };
  if (!res.ok || !data.user || !data.token) {
    throw new Error(data.error ?? "Authentication failed");
  }
  return { user: data.user, token: data.token };
}

export async function verifyGoogleNativeApi(input: {
  idToken: string;
  role: UserRole;
  mode?: "signin" | "signup";
}): Promise<{ user: MobileUser; token: string }> {
  const res = await fetch(`${API_BASE_URL}/api/auth/google`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = (await res.json()) as {
    user?: MobileUser;
    token?: string;
    error?: string;
  };
  if (!res.ok || !data.user || !data.token) {
    throw new Error(data.error ?? "Google sign-in verification failed");
  }
  return { user: data.user, token: data.token };
}

export async function fetchProfileApi(userId: string): Promise<{
  occupation?: "student" | "working_professional" | "other" | null;
  collegeOrCompany?: string | null;
  preferredCity?: string | null;
  budgetMax?: number | null;
} | null> {
  const res = await fetch(`${API_BASE_URL}/api/profile?userId=${encodeURIComponent(userId)}`, {
    headers: authHeaders(),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    profile: {
      occupation?: "student" | "working_professional" | "other" | null;
      collegeOrCompany?: string | null;
      preferredCity?: string | null;
      budgetMax?: number | null;
    } | null;
  };
  return data.profile;
}

export interface RecommendedListing extends SeedListingRecord {
  matchScore: number;
  distanceKm: number | null;
  matchReasons: string[];
}

export async function fetchRecommendationsApi(input: {
  budgetMax?: number | null;
  lat?: number | null;
  lng?: number | null;
  preferredCity?: string | null;
  occupation?: "student" | "working_professional" | "other" | null;
  foodIncluded?: boolean;
  ac?: boolean;
  wifi?: boolean;
  attachedBathroom?: boolean;
  parking?: boolean;
}): Promise<RecommendedListing[]> {
  const params = new URLSearchParams();
  if (input.budgetMax) params.set("budgetMax", String(input.budgetMax));
  if (input.lat !== undefined && input.lat !== null) params.set("lat", String(input.lat));
  if (input.lng !== undefined && input.lng !== null) params.set("lng", String(input.lng));
  if (input.preferredCity) params.set("preferredCity", input.preferredCity);
  if (input.occupation) params.set("occupation", input.occupation);
  if (input.foodIncluded) params.set("foodIncluded", "true");
  if (input.ac) params.set("ac", "true");
  if (input.wifi) params.set("wifi", "true");
  if (input.attachedBathroom) params.set("attachedBathroom", "true");
  if (input.parking) params.set("parking", "true");
  params.set("limit", "6");

  const res = await fetchWithTimeout(`${API_BASE_URL}/api/recommendations?${params.toString()}`);
  if (!res.ok) return [];
  const data = (await res.json()) as { recommendations: RecommendedListing[] };
  return data.recommendations ?? [];
}

export async function updateProfileApi(input: {
  userId: string;
  name?: string;
  occupation?: "student" | "working_professional" | "other";
  collegeOrCompany?: string;
  preferredCity?: string;
  budgetMax?: number;
  genderPref?: "boys" | "girls" | "any";
  moveInDate?: string;
}): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/api/profile`, {
    method: "PATCH",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    throw new Error("Failed to save profile");
  }
}

export async function switchRoleApi(
  role: "seeker" | "owner",
): Promise<{ user: MobileUser; token: string }> {
  const res = await fetch(`${API_BASE_URL}/api/auth/switch-role`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ role }),
  });
  const data = (await res.json()) as {
    user?: MobileUser;
    token?: string;
    error?: string;
  };
  if (!res.ok || !data.user || !data.token) {
    throw new Error(data.error ?? "Failed to switch role");
  }
  return { user: data.user, token: data.token };
}

export async function deleteAccountApi(): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/api/account/delete`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error ?? "Failed to delete account");
  }
}

export async function recordConsentApi(policyVersion = "2026-12-v1"): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/api/consent`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      policyVersion,
      acceptedTerms: true,
      acceptedPrivacy: true,
    }),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error ?? "Failed to record consent");
  }
}

export interface CommuteEstimate {
  hubName: string;
  hubKind: string;
  distanceKm: number;
  walkMin: number;
  bikeMin: number;
  cabMin: number;
}

export async function confirmAvailabilityApi(id: string): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/api/listings/${id}/confirm-availability`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error ?? "Could not confirm availability");
  }
}

export async function fetchCommuteApi(id: string, hub?: string): Promise<CommuteEstimate[]> {
  const qs = hub ? `?hub=${encodeURIComponent(hub)}` : "";
  const res = await fetchWithTimeout(`${API_BASE_URL}/api/listings/${id}/commute${qs}`);
  if (!res.ok) return [];
  const data = (await res.json()) as { estimates?: CommuteEstimate[] };
  return data.estimates ?? [];
}

export async function registerPushTokenApi(
  token: string,
  platform: "android" | "ios" | "web" | "unknown",
): Promise<void> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/api/push/register`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ token, platform }),
  });
  if (!res.ok) {
    throw new Error("Could not register push token");
  }
}
