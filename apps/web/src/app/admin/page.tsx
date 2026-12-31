"use client";

import React, { useState } from "react";

interface KycItem {
  userId: string;
  businessName: string | null;
  ownerType: string;
  kycStatus: string;
  kycDocRef: string | null;
  propertyProofRef: string | null;
  rejectionReason: string | null;
  ownerName: string | null;
  ownerEmail: string | null;
}

interface ReportItem {
  id: string;
  propertyId: string;
  reason: string;
  details: string | null;
  status: string;
}

interface BookingItem {
  id: string;
  seekerName: string;
  paymentMethod: string;
  paymentRef: string;
  totalAmount: number;
  status: string;
}

interface Overview {
  kycQueue: KycItem[];
  reports: ReportItem[];
  bookings: BookingItem[];
}

export default function AdminPanelPage() {
  const [token, setToken] = useState("");
  const [data, setData] = useState<Overview | null>(null);
  const [tab, setTab] = useState<"kyc" | "reports" | "refunds">("kyc");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function loadOverview() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/overview", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const json = (await res.json()) as Overview & { error?: string };
      if (!res.ok) {
        setError(json.error ?? "Failed to load admin overview");
        return;
      }
      setData(json);
    } catch {
      setError("Network error while loading admin panel");
    } finally {
      setLoading(false);
    }
  }

  async function reviewKyc(userId: string, status: "verified" | "rejected") {
    const res = await fetch(`/api/admin/kyc/${userId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        status,
        reason: status === "rejected" ? "Incomplete proof submitted" : undefined,
      }),
    });
    if (res.ok) await loadOverview();
  }

  async function reviewReport(id: string, status: "resolved" | "dismissed") {
    const res = await fetch(`/api/admin/reports/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) await loadOverview();
  }

  return (
    <main className="min-h-screen bg-[#F7F8FA] text-[#111827] px-6 py-10">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="rounded-2xl bg-[#382548] p-6 text-white shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#E9D5FF]">
            StayFinder Admin
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            Verification, Reports &amp; Disputes
          </h1>
          <div className="mt-4 flex flex-wrap gap-3">
            <input
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Paste admin Bearer token"
              className="flex-1 min-w-[240px] rounded-xl bg-[#49355E] px-4 py-2 text-sm text-white placeholder:text-[#C4B5FD] focus:outline-none"
            />
            <button
              onClick={() => void loadOverview()}
              disabled={loading || !token.trim()}
              className="rounded-xl bg-[#EBB036] px-5 py-2 text-sm font-semibold text-white hover:bg-[#D99F2D] disabled:opacity-50"
            >
              {loading ? "Loading..." : "Load Queue"}
            </button>
          </div>
          {error ? <p className="mt-3 text-sm text-red-200">{error}</p> : null}
        </header>

        <nav className="flex gap-2">
          {(
            [
              ["kyc", `Owner KYC (${data?.kycQueue.length ?? 0})`],
              ["reports", `Reports (${data?.reports.length ?? 0})`],
              ["refunds", `Refunds & Bookings (${data?.bookings.length ?? 0})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                tab === key
                  ? "bg-[#382548] text-white"
                  : "bg-white text-[#374151] border border-[#E5E7EB]"
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        {!data ? (
          <section className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center text-sm text-[#6B7280]">
            Enter an admin session token above to review owner verifications, reports, and bookings.
          </section>
        ) : tab === "kyc" ? (
          <section className="space-y-3">
            {data.kycQueue.map((item) => (
              <div
                key={item.userId}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-5"
              >
                <div>
                  <p className="font-semibold text-[#111827]">
                    {item.businessName ?? item.ownerName ?? "Owner"}
                  </p>
                  <p className="text-xs text-[#6B7280]">
                    ID ref: {item.kycDocRef ?? "Missing"} / Property proof:{" "}
                    {item.propertyProofRef ?? "Pending"}
                  </p>
                  <p className="mt-1 text-xs font-semibold capitalize text-[#382548]">
                    Status: {item.kycStatus}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => void reviewKyc(item.userId, "verified")}
                    className="rounded-xl bg-[#ECFDF5] px-4 py-2 text-xs font-semibold text-[#059669]"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => void reviewKyc(item.userId, "rejected")}
                    className="rounded-xl bg-[#FEF2F2] px-4 py-2 text-xs font-semibold text-[#EF4444]"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </section>
        ) : tab === "reports" ? (
          <section className="space-y-3">
            {data.reports.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-5"
              >
                <div>
                  <p className="font-semibold text-[#111827]">{r.reason}</p>
                  <p className="text-xs text-[#6B7280]">{r.details ?? "No extra details"}</p>
                  <p className="mt-1 text-xs font-semibold capitalize text-[#382548]">
                    Status: {r.status}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => void reviewReport(r.id, "resolved")}
                    className="rounded-xl bg-[#ECFDF5] px-4 py-2 text-xs font-semibold text-[#059669]"
                  >
                    Resolve
                  </button>
                  <button
                    onClick={() => void reviewReport(r.id, "dismissed")}
                    className="rounded-xl bg-[#F3F4F6] px-4 py-2 text-xs font-semibold text-[#374151]"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))}
          </section>
        ) : (
          <section className="space-y-3">
            {data.bookings.map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-5"
              >
                <div>
                  <p className="font-semibold text-[#111827]">{b.seekerName}</p>
                  <p className="text-xs text-[#6B7280]">
                    Ref: {b.paymentRef} / Mode: {b.paymentMethod}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold tabular-nums text-[#382548]">
                    INR {b.totalAmount.toLocaleString("en-IN")}
                  </p>
                  <p className="text-xs font-semibold capitalize text-[#059669]">{b.status}</p>
                </div>
              </div>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}
