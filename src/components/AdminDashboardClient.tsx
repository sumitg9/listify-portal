"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function BusinessAdminControls({
  businessId,
  listingStatus,
  verificationStatus,
  planTier,
}: {
  businessId: string;
  listingStatus: string;
  verificationStatus: string;
  planTier: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function patchBusiness(updates: Record<string, unknown>) {
    setBusy(true);
    try {
      await fetch(`/api/admin/businesses/${businessId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      <select
        aria-label="Listing status"
        value={listingStatus}
        disabled={busy}
        onChange={(e) => patchBusiness({ listingStatus: e.target.value })}
        className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800"
      >
        <option value="APPROVED">Approved</option>
        <option value="PENDING">Pending</option>
        <option value="REJECTED">Rejected</option>
        <option value="SUSPENDED">Suspended</option>
      </select>
      <select
        aria-label="Verification status"
        value={verificationStatus}
        disabled={busy}
        onChange={(e) => patchBusiness({ verificationStatus: e.target.value })}
        className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800"
      >
        <option value="IMPORTED">Imported</option>
        <option value="VERIFIED">Verified</option>
        <option value="CLAIMED">Claimed</option>
      </select>
      <select
        aria-label="Subscription plan"
        value={planTier}
        disabled={busy}
        onChange={(e) => patchBusiness({ planTier: e.target.value })}
        className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800"
      >
        <option value="FREE">Free</option>
        <option value="PREMIUM">Premium (₹999)</option>
        <option value="FEATURED">Featured (₹2,499)</option>
      </select>
    </div>
  );
}

export function ClaimDecisionButtons({ claimId }: { claimId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function decide(decision: "APPROVED" | "REJECTED") {
    setBusy(true);
    try {
      await fetch(`/api/admin/claims/${claimId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={() => decide("APPROVED")}
        className="min-h-9 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
      >
        Approve
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => decide("REJECTED")}
        className="min-h-9 rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60"
      >
        Reject
      </button>
    </div>
  );
}

export function BulkImportForm() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [publishImmediately, setPublishImmediately] = useState(false);
  const [busy, setBusy] = useState(false);
  const [resultMsg, setResultMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function handleImport(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!file) {
      setResultMsg({ type: "err", text: "Choose a .csv or .xlsx file first." });
      return;
    }
    setBusy(true);
    setResultMsg(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("publishImmediately", String(publishImmediately));
      const res = await fetch("/api/admin/import", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setResultMsg({ type: "err", text: data.error || "Import failed." });
        return;
      }
      const job = data.job;
      setResultMsg({
        type: "ok",
        text: `Imported ${job.insertedRows} new, updated ${job.updatedRows}, skipped ${job.skippedRows} rows (${job.duplicateFlags} potential name duplicates flagged).`,
      });
      setFile(null);
      router.refresh();
    } catch {
      setResultMsg({ type: "err", text: "Network error during import." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleImport} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
      <div>
        <label htmlFor="import-file" className="block text-sm font-semibold text-slate-800">
          Upload CSV or Excel (.xlsx) business file
        </label>
        <span id="import-hint" className="block text-xs text-slate-500">
          Supports exports from LocalBusinessCollector V1 (columns: business_name, category,
          address, locality, city, postcode, phone, email, website, latitude, longitude, osm_type,
          osm_id).
        </span>
        <input
          id="import-file"
          type="file"
          accept=".csv,.xlsx"
          aria-describedby="import-hint"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          className="mt-2 block w-full text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
        />
      </div>

      <div className="flex items-center gap-2">
        <input
          id="import-publish"
          type="checkbox"
          checked={publishImmediately}
          onChange={(e) => setPublishImmediately(e.target.checked)}
          className="h-5 w-5 accent-blue-700"
        />
        <label htmlFor="import-publish" className="text-sm font-medium text-slate-800">
          Publish imported rows immediately (otherwise hold in Pending verification queue)
        </label>
      </div>

      {resultMsg && (
        <div
          role="status"
          className={`rounded-lg p-3 text-sm ${
            resultMsg.type === "ok" ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"
          }`}
        >
          {resultMsg.text}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={busy}
          className="min-h-11 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
        >
          {busy ? "Importing..." : "Run bulk import"}
        </button>
        <a
          href="/api/admin/export"
          className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          Export all records (CSV)
        </a>
      </div>
    </form>
  );
}

export function AddCityForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [state, setState] = useState("West Bengal");
  const [launchStage, setLaunchStage] = useState("2");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/cities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, state, launchStage: Number(launchStage) }),
      });
      if (res.ok) {
        setName("");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-4">
      <div>
        <label htmlFor="city-name" className="block text-xs font-semibold text-slate-700">
          City name
        </label>
        <input
          id="city-name"
          type="text"
          required
          placeholder="e.g., Darjeeling"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="form-control mt-1"
        />
      </div>
      <div>
        <label htmlFor="city-state" className="block text-xs font-semibold text-slate-700">
          State
        </label>
        <input
          id="city-state"
          type="text"
          required
          value={state}
          onChange={(e) => setState(e.target.value)}
          className="form-control mt-1"
        />
      </div>
      <div>
        <label htmlFor="city-stage" className="block text-xs font-semibold text-slate-700">
          Launch stage
        </label>
        <select
          id="city-stage"
          value={launchStage}
          onChange={(e) => setLaunchStage(e.target.value)}
          className="form-control mt-1"
        >
          <option value="1">Stage 1 (Siliguri)</option>
          <option value="2">Stage 2 (Surrounding)</option>
          <option value="3">Stage 3 (Hills)</option>
          <option value="4">Stage 4 (North Bengal)</option>
          <option value="5">Stage 5 (West Bengal)</option>
          <option value="6">Stage 6 (All India)</option>
        </select>
      </div>
      <div className="flex items-end">
        <button
          type="submit"
          disabled={busy}
          className="min-h-12 w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {busy ? "Adding..." : "Add city"}
        </button>
      </div>
    </form>
  );
}

export function ReviewModerationButton({
  reviewId,
  currentStatus,
}: {
  reviewId: string;
  currentStatus: string;
}) {
  const router = useRouter();
  const nextStatus = currentStatus === "PUBLISHED" ? "HIDDEN" : "PUBLISHED";

  async function toggle() {
    await fetch("/api/reviews", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reviewId, status: nextStatus }),
    });
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="rounded border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
    >
      {currentStatus === "PUBLISHED" ? "Hide" : "Publish"}
    </button>
  );
}
