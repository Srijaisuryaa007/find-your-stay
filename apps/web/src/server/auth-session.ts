import crypto from "node:crypto";
import type { UserRole } from "@stayfinder/validators";

const OTP_TTL_MS = 5 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;
const SESSION_TTL_SEC = 30 * 24 * 60 * 60;

interface OtpEntry {
  hash: string;
  expiresAt: number;
  attempts: number;
}

export interface SessionUser {
  id: string;
  phone: string;
  email?: string | null;
  role: UserRole;
}

const globalForAuth = globalThis as unknown as {
  otpStore: Map<string, OtpEntry> | undefined;
  devSecret: string | undefined;
};

const otpStore = globalForAuth.otpStore ?? new Map<string, OtpEntry>();
if (process.env.NODE_ENV !== "production") {
  globalForAuth.otpStore = otpStore;
}

const VALID_ROLES = new Set<UserRole>(["seeker", "owner", "admin"]);

function getSecret(): string {
  const configured = process.env.AUTH_SECRET?.trim();
  if (configured && configured.length >= 24) {
    return configured;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET must be set to a strong value (24+ chars) in production.");
  }
  if (!globalForAuth.devSecret) {
    globalForAuth.devSecret = crypto.randomBytes(32).toString("hex");
  }
  return globalForAuth.devSecret;
}

export function normalizeIndianPhone(raw: string): string {
  const trimmed = raw.trim().replace(/\s+/g, "");
  if (trimmed.startsWith("+91")) return trimmed;
  return `+91${trimmed.replace(/^0/, "")}`;
}

function hashOtp(phone: string, code: string): string {
  return crypto
    .createHmac("sha256", getSecret())
    .update(`otp:${phone}:${code}`)
    .digest("hex");
}

export function issueOtp(rawPhone: string): { code: string; expiresInSeconds: number } {
  const phone = normalizeIndianPhone(rawPhone);
  const code = String(crypto.randomInt(100000, 1000000));
  otpStore.set(phone, {
    hash: hashOtp(phone, code),
    expiresAt: Date.now() + OTP_TTL_MS,
    attempts: 0,
  });
  return { code, expiresInSeconds: Math.floor(OTP_TTL_MS / 1000) };
}

export function verifyOtpCode(
  rawPhone: string,
  code: string,
): { ok: true } | { ok: false; error: string } {
  const phone = normalizeIndianPhone(rawPhone);
  const entry = otpStore.get(phone);
  if (!entry) {
    return { ok: false, error: "OTP expired or not requested. Please request a new code." };
  }
  if (Date.now() > entry.expiresAt) {
    otpStore.delete(phone);
    return { ok: false, error: "OTP expired. Please request a new code." };
  }
  if (entry.attempts >= MAX_OTP_ATTEMPTS) {
    otpStore.delete(phone);
    return { ok: false, error: "Too many invalid attempts. Request a new code." };
  }

  const expected = Buffer.from(entry.hash, "hex");
  const actual = Buffer.from(hashOtp(phone, code), "hex");
  const match =
    expected.length === actual.length && crypto.timingSafeEqual(expected, actual);

  if (!match) {
    entry.attempts += 1;
    otpStore.set(phone, entry);
    return { ok: false, error: "Invalid verification code." };
  }

  otpStore.delete(phone);
  return { ok: true };
}

function toBase64Url(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromBase64Url(input: string): string {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  return Buffer.from(padded, "base64").toString("utf8");
}

export function signSessionToken(user: SessionUser): string {
  const now = Math.floor(Date.now() / 1000);
  const payload = toBase64Url(
    JSON.stringify({
      sub: user.id,
      phone: user.phone,
      email: user.email ?? null,
      role: user.role,
      iat: now,
      exp: now + SESSION_TTL_SEC,
    }),
  );
  const sig = toBase64Url(
    crypto.createHmac("sha256", getSecret()).update(payload).digest(),
  );
  return `${payload}.${sig}`;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}

export function verifySessionToken(req: Request): SessionUser | null {
  const header = req.headers.get("authorization") ?? "";
  if (!header.startsWith("Bearer ")) return null;
  const token = header.slice(7).trim();
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = toBase64Url(
    crypto.createHmac("sha256", getSecret()).update(payloadB64).digest(),
  );
  const a = Buffer.from(sigB64);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(fromBase64Url(payloadB64)) as {
      sub?: string;
      phone?: string;
      email?: string | null;
      role?: UserRole;
      exp?: number;
    };
    if (!parsed.sub || !parsed.role || !parsed.exp) return null;
    if (!VALID_ROLES.has(parsed.role)) return null;
    if (Math.floor(Date.now() / 1000) > parsed.exp) return null;
    return {
      id: parsed.sub,
      phone: parsed.phone ?? "",
      email: parsed.email ?? null,
      role: parsed.role,
    };
  } catch {
    return null;
  }
}
