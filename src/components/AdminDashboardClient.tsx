"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Globe2,
  History,
  MessageSquareWarning,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";

interface Props {
  stats: {
    totalBusinesses: number;
    pendingCount: number;
    approvedCount: number;
    claimedCount: number;
    pendingClaimsCount: number;
    enquiriesCount: number;
  };
  businesses: {
    id: string;
    name: string;
    slug: string;
    listingStatus: string;
    verificationStatus: string;
    planTier: string;
    isFeatured: boolean;
    categoryName: string;
    cityName: string;
    phone: string;
    sourceName: string;
  }[];
  claims: {
    id: string;
    claimStatus: string;
    proofContact: string;
    verificationNotes: string;
    submittedAt: string;
    businessName: string;
    businessSlug: string;
    ownerName: string;
    ownerEmail: string;
  }[];
  reviews: {
    id: string;
    reviewerName: string;
    rating: number;
    comment: string;
    status: string;
    businessName: string;
  }[];
  importJobs: {
    id: string;
    sourceName: string;
    fileName: string;
    totalRows: number;
    insertedRows: number;
    updatedRows: number;
    skippedRows: number;
    duplicateFlags: number;
    createdAt: string;
  }[];
  cities: { id: string; name: string; slug: string; state: string; launchStage: number; isActive: boolean }[];
  categories: { id: string; name: string; slug: string }[];
  auditLogs: {
    id: string;
    action: string;
    targetType: string;
    targetId: string;
    actorName: string;
    createdAt: string;
  }[];
}

export function AdminDashboardClient({
  stats,
  businesses,
  claims,
  reviews,
  importJobs,
  cities,
  categories,
  auditLogs,
}: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<"listings" | "claims" | "import" | "reviews" | "taxonomy" | "audit">("listings");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchFilter, setSearchFilter] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Import state
  const [importSource, setImportSource] = useState("CSV/Excel Import");
  const [defaultCity, setDefaultCity] = useState("");
  const [publishNow, setPublishNow] = useState(false);
  const [importing, setImporting] = useState(false);

  // Taxonomy state
  const [newCityName, setNewCityName] = useState("");
  const [newCityStage, setNewCityStage] = useState(2);
  const [locCityId, setLocCityId] = useState(cities[0]?.id || "");
  const [newLocName, setNewLocName] = useState("");
  const [newLocPin, setNewLocPin] = useState("");
  const [newCatName, setNewCatName] = useState("");

  async function updateBusiness(businessId: string, patch: Record<string, unknown>) {
    setFeedback(null);
    setErrorMsg(null);
    const res = await fetch("/api/admin/businesses", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ businessId, ...patch }),
    });
    if (res.ok) {
      setFeedback("Business listing updated.");
      router.refresh();
    } else {
      const data = await res.json();
      setErrorMsg(data.error || "Update failed");
    }
  }

  async function decideClaim(claimId: string, decision: "APPROVED" | "REJECTED") {
    setFeedback(null);
    setErrorMsg(null);
    const res = await fetch("/api/admin/claims", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ claimId, decision }),
    });
    if (res.ok) {
      setFeedback(`Claim ${decision.toLowerCase()}.`);
      router.refresh();
    }
  }

  async function moderateReview(reviewId: string, status: "PUBLISHED" | "HIDDEN" | "FLAGGED") {
    const res = await fetch("/api/admin/reviews", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reviewId, status }),
    });
    if (res.ok) {
      setFeedback(`Review marked ${status}.`);
      router.refresh();
    }
  }

  async function handleBulkImport(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fileInput = form.elements.namedItem("file") as HTMLInputElement | null;
    const file = fileInput?.files?.[0];
    if (!file) {
      setErrorMsg("Select a .csv or .xlsx file first.");
      return;
    }

    setImporting(true);
    setFeedback(null);
    setErrorMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("sourceName", importSource);
      fd.append("defaultCity", defaultCity);
      fd.append("publishImmediately", String(publishNow));

      const res = await fetch("/api/admin/import", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Import failed");
      } else {
        setFeedback(
          `Import complete: ${data.job.insertedRows} inserted, ${data.job.updatedRows} updated, ${data.job.duplicateFlags} potential duplicates flagged.`
        );
        form.reset();
        router.refresh();
      }
    } finally {
      setImporting(false);
    }
  }

  async function submitTaxonomy(payload: Record<string, unknown>, label: string) {
    setFeedback(null);
    setErrorMsg(null);
    const res = await fetch("/api/admin/taxonomy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setFeedback(`${label} saved.`);
      setNewCityName("");
      setNewLocName("");
      setNewLocPin("");
      setNewCatName("");
      router.refresh();
    } else {
      const data = await res.json();
      setErrorMsg(data.error || "Failed to save");
    }
  }

  const filteredBusinesses = businesses.filter((b) => {
    const matchesStatus = statusFilter === "ALL" || b.listingStatus === statusFilter;
    const matchesText =
      !searchFilter.trim() ||
      b.name.toLowerCase().includes(searchFilter.toLowerCase()) ||
      b.categoryName.toLowerCase().includes(searchFilter.toLowerCase());
    return matchesStatus && matchesText;
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 tabIndex={-1} className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Super Admin Control Panel
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Verify listings, review ownership claims, import CSV/Excel batches, and manage cities.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.location.assign("/api/admin/import")}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          <Download className="h-4 w-4 text-teal-700" aria-hidden="true" />
          Export Directory (.xlsx)
        </button>
      </div>

      {/* Metrics */}
      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "Total Businesses", value: stats.totalBusinesses },
          { label: "Pending Approval", value: stats.pendingCount },
          { label: "Approved Live", value: stats.approvedCount },
          { label: "Owner Claimed", value: stats.claimedCount },
          { label: "Pending Claims", value: stats.pendingClaimsCount },
          { label: "Customer Leads", value: stats.enquiriesCount },
        ].map((m) => (
          <div key={m.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <dt className="text-xs text-slate-500">{m.label}</dt>
            <dd className="mt-1 text-2xl font-extrabold text-slate-900">{m.value.toLocaleString()}</dd>
          </div>
        ))}
      </dl>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: "listings", label: "Businesses & Queue", icon: ShieldCheck },
          { id: "claims", label: `Claims (${stats.pendingClaimsCount} pending)`, icon: CheckCircle2 },
          { id: "import", label: "CSV / Excel Import", icon: FileSpreadsheet },
          { id: "reviews", label: "Reviews", icon: MessageSquareWarning },
          { id: "taxonomy", label: "Cities & Categories", icon: Globe2 },
          { id: "audit", label: "Audit Log", icon: History },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold sm:text-sm ${
                active
                  ? "bg-slate-900 text-white"
                  : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {t.label}
            </button>
          );
        })}
      </div>

      {feedback && (
        <div role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          {feedback}
        </div>
      )}
      {errorMsg && (
        <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
          {errorMsg}
        </div>
      )}

      {/* TAB: BUSINESSES */}
      {tab === "listings" && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {["ALL", "PENDING", "APPROVED", "REJECTED", "SUSPENDED"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    statusFilter === st
                      ? "bg-teal-700 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <input
              type="search"
              aria-label="Filter businesses"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="Search listing name..."
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>

          <div tabIndex={0} role="region" aria-label="Business moderation table" className="table-wrapper mt-4">
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th scope="col" className="p-3 font-semibold">Business</th>
                  <th scope="col" className="p-3 font-semibold">Category &amp; City</th>
                  <th scope="col" className="p-3 font-semibold">Status</th>
                  <th scope="col" className="p-3 font-semibold">Verification</th>
                  <th scope="col" className="p-3 font-semibold">Source</th>
                  <th scope="col" className="p-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBusinesses.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <td className="p-3 font-semibold text-slate-900">
                      <Link href={`/business/${b.slug}`} className="hover:text-teal-700">
                        {b.name}
                      </Link>
                      {b.isFeatured && (
                        <span className="ml-1.5 inline-flex items-center gap-0.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-900">
                          <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                          Featured
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-slate-600">
                      {b.categoryName} &middot; {b.cityName}
                    </td>
                    <td className="p-3">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-800">
                        {b.listingStatus}
                      </span>
                    </td>
                    <td className="p-3 text-slate-600">{b.verificationStatus}</td>
                    <td className="p-3 text-xs text-slate-500">{b.sourceName}</td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-1.5">
                        {b.listingStatus !== "APPROVED" && (
                          <button
                            type="button"
                            onClick={() => updateBusiness(b.id, { listingStatus: "APPROVED" })}
                            className="rounded bg-emerald-600 px-2 py-1 text-xs font-semibold text-white"
                          >
                            Approve
                          </button>
                        )}
                        {b.listingStatus !== "SUSPENDED" && (
                          <button
                            type="button"
                            onClick={() => updateBusiness(b.id, { listingStatus: "SUSPENDED" })}
                            className="rounded bg-red-50 px-2 py-1 text-xs font-semibold text-red-700"
                          >
                            Suspend
                          </button>
                        )}
                        {b.verificationStatus === "IMPORTED" && (
                          <button
                            type="button"
                            onClick={() => updateBusiness(b.id, { verificationStatus: "VERIFIED" })}
                            className="rounded bg-sky-50 px-2 py-1 text-xs font-semibold text-sky-800"
                          >
                            Verify
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => updateBusiness(b.id, { isFeatured: !b.isFeatured })}
                          className="rounded bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-900"
                        >
                          {b.isFeatured ? "Unfeature" : "Feature"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: CLAIMS */}
      {tab === "claims" && (
        <div className="mt-6 space-y-3">
          {claims.length === 0 ? (
            <p className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No ownership claims submitted yet.
            </p>
          ) : (
            claims.map((c) => (
              <div key={c.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <Link
                      href={`/business/${c.businessSlug}`}
                      className="text-base font-bold text-slate-900 hover:text-teal-700"
                    >
                      {c.businessName}
                    </Link>
                    <p className="text-xs text-slate-600">
                      Claimant: {c.ownerName} ({c.ownerEmail}) &middot; Proof: {c.proofContact}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold">
                      {c.claimStatus}
                    </span>
                    {c.claimStatus === "PENDING" && (
                      <>
                        <button
                          type="button"
                          onClick={() => decideClaim(c.id, "APPROVED")}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          Approve Claim
                        </button>
                        <button
                          type="button"
                          onClick={() => decideClaim(c.id, "REJECTED")}
                          className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700"
                        >
                          Reject
                        </button>
                      </>
                    )}
                  </div>
                </div>
                {c.verificationNotes && (
                  <p className="mt-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                    {c.verificationNotes}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: BULK IMPORT */}
      {tab === "import" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleBulkImport}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5"
          >
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Upload className="h-5 w-5 text-teal-700" aria-hidden="true" />
              Bulk Import CSV / Excel
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Compatible with V1 Collector exports (`business_name`, `category`, `address`,
              `locality`, `city`, `postcode`, `phone`, `website`, `osm_type`, `osm_id`).
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label htmlFor="imp-file" className="block text-xs font-semibold text-slate-700">
                  Select .csv or .xlsx file
                </label>
                <input
                  id="imp-file"
                  name="file"
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  required
                  className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-xs"
                />
              </div>

              <div>
                <label htmlFor="imp-src" className="block text-xs font-semibold text-slate-700">
                  Data Source Label
                </label>
                <input
                  id="imp-src"
                  value={importSource}
                  onChange={(e) => setImportSource(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="imp-city" className="block text-xs font-semibold text-slate-700">
                  Default City (used when CSV city column is blank)
                </label>
                <input
                  id="imp-city"
                  list="imp-city-options"
                  value={defaultCity}
                  onChange={(e) => setDefaultCity(e.target.value)}
                  placeholder="e.g. Gangtok or Darjeeling (leave blank to use CSV/search_area)"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <datalist id="imp-city-options">
                  {cities.map((c) => (
                    <option key={c.id} value={c.name} />
                  ))}
                </datalist>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={publishNow}
                  onChange={(e) => setPublishNow(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300"
                />
                Auto-publish immediately (uncheck to send to Pending Verification Queue)
              </label>
            </div>

            <button
              type="submit"
              disabled={importing}
              className="mt-5 w-full rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
            >
              {importing ? "Importing..." : "Run Bulk Import"}
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
            <h2 className="text-lg font-bold text-slate-900">Import Job History</h2>
            <div className="table-wrapper mt-4">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <th scope="col" className="p-2.5">Source / File</th>
                    <th scope="col" className="p-2.5">Total</th>
                    <th scope="col" className="p-2.5">Inserted</th>
                    <th scope="col" className="p-2.5">Updated</th>
                    <th scope="col" className="p-2.5">Dupes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {importJobs.map((j) => (
                    <tr key={j.id}>
                      <td className="p-2.5 font-medium text-slate-900">
                        {j.sourceName}
                        <span className="block text-[11px] text-slate-500">{j.fileName}</span>
                      </td>
                      <td className="p-2.5">{j.totalRows}</td>
                      <td className="p-2.5 text-emerald-700 font-semibold">{j.insertedRows}</td>
                      <td className="p-2.5">{j.updatedRows}</td>
                      <td className="p-2.5 text-amber-700">{j.duplicateFlags}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: REVIEWS */}
      {tab === "reviews" && (
        <div className="mt-6 space-y-3">
          {reviews.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {r.reviewerName} &middot; {r.rating}/5 on {r.businessName}
                </p>
                <p className="mt-1 text-xs text-slate-700">{r.comment}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold">
                  {r.status}
                </span>
                <button
                  type="button"
                  onClick={() => moderateReview(r.id, "PUBLISHED")}
                  className="rounded bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800"
                >
                  Publish
                </button>
                <button
                  type="button"
                  onClick={() => moderateReview(r.id, "HIDDEN")}
                  className="rounded bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700"
                >
                  Hide
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB: TAXONOMY */}
      {tab === "taxonomy" && (
        <div className="mt-6 grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">Add Expansion City</h2>
            <div className="mt-3 space-y-2.5">
              <input
                aria-label="New city name"
                value={newCityName}
                onChange={(e) => setNewCityName(e.target.value)}
                placeholder="e.g. Gangtok or Kolkata"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                aria-label="Launch stage"
                type="number"
                min={1}
                max={6}
                value={newCityStage}
                onChange={(e) => setNewCityStage(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() =>
                  submitTaxonomy(
                    { kind: "city", name: newCityName, launchStage: newCityStage, isActive: true },
                    "City"
                  )
                }
                className="w-full rounded-lg bg-teal-700 py-2 text-xs font-semibold text-white"
              >
                Save City
              </button>
            </div>
            <ul className="mt-4 space-y-1 text-xs text-slate-600">
              {cities.map((c) => (
                <li key={c.id}>
                  Stage {c.launchStage}: <strong>{c.name}</strong> ({c.isActive ? "Active" : "Planned"})
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">Add Locality</h2>
            <div className="mt-3 space-y-2.5">
              <select
                aria-label="City for locality"
                value={locCityId}
                onChange={(e) => setLocCityId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                aria-label="Locality name"
                value={newLocName}
                onChange={(e) => setNewLocName(e.target.value)}
                placeholder="e.g. Champasari"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                aria-label="Pincode"
                value={newLocPin}
                onChange={(e) => setNewLocPin(e.target.value)}
                placeholder="734003"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() =>
                  submitTaxonomy(
                    { kind: "locality", cityId: locCityId, name: newLocName, pincode: newLocPin },
                    "Locality"
                  )
                }
                className="w-full rounded-lg bg-teal-700 py-2 text-xs font-semibold text-white"
              >
                Save Locality
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">Add Category</h2>
            <div className="mt-3 space-y-2.5">
              <input
                aria-label="Category name"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="e.g. Pet Clinics & Care"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() =>
                  submitTaxonomy({ kind: "category", name: newCatName }, "Category")
                }
                className="w-full rounded-lg bg-teal-700 py-2 text-xs font-semibold text-white"
              >
                Save Category
              </button>
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Currently {categories.length} categories active.
            </p>
          </div>
        </div>
      )}

      {/* TAB: AUDIT */}
      {tab === "audit" && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Recent Admin Activity</h2>
          <ul className="mt-4 divide-y divide-slate-100 text-xs">
            {auditLogs.length === 0 ? (
              <li className="py-4 text-slate-500">No admin audit entries recorded yet.</li>
            ) : (
              auditLogs.map((a) => (
                <li key={a.id} className="flex flex-wrap justify-between py-2.5">
                  <span>
                    <strong>{a.actorName}</strong> performed <code>{a.action}</code> on{" "}
                    {a.targetType} ({a.targetId})
                  </span>
                  <span className="text-slate-400">
                    {new Date(a.createdAt).toLocaleString()}
                  </span>
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
