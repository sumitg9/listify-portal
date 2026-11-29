import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ciContains } from "@/lib/directory-queries";
import { getSessionUser } from "@/lib/auth";
import {
  AddCityForm,
  BulkImportForm,
  BusinessAdminControls,
  ClaimDecisionButtons,
  ReviewModerationButton,
} from "@/components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/");

  const params = await searchParams;
  const q = (params.q || "").trim();
  const statusFilter = (params.status || "").trim();

  const [
    totalBusinesses,
    pendingCount,
    claimedCount,
    pendingClaims,
    recentJobs,
    cities,
    reviews,
    filteredBusinesses,
  ] = await Promise.all([
    prisma.business.count(),
    prisma.business.count({ where: { listingStatus: "PENDING" } }),
    prisma.business.count({ where: { verificationStatus: "CLAIMED" } }),
    prisma.businessOwner.findMany({
      where: { claimStatus: "PENDING" },
      orderBy: { submittedAt: "desc" },
      include: {
        business: { select: { id: true, name: true, slug: true } },
        user: { select: { name: true, email: true, phone: true } },
      },
    }),
    prisma.importJob.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
    prisma.city.findMany({
      orderBy: [{ launchStage: "asc" }, { name: "asc" }],
      include: { _count: { select: { locations: true } } },
    }),
    prisma.review.findMany({
      orderBy: { createdAt: "desc" },
      take: 15,
      include: { business: { select: { name: true, slug: true } } },
    }),
    prisma.business.findMany({
      where: {
        ...(statusFilter ? { listingStatus: statusFilter } : {}),
        ...(q ? { name: ciContains(q) } : {}),
      },
      orderBy: [{ listingStatus: "desc" }, { updatedAt: "desc" }],
      take: 40,
      include: {
        categories: { include: { category: true }, take: 1 },
        locations: { include: { city: true, locality: true }, take: 1 },
        dataSources: { take: 1 },
      },
    }),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 id="main-content" tabIndex={-1} className="text-2xl font-bold text-slate-900 sm:text-3xl">
        Super Admin Panel
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        Approve business submissions, verify owner claims, import CSV/Excel batches, and manage
        expansion cities.
      </p>

      {/* KPIs */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase text-slate-500">Total records</p>
          <p className="mt-1 text-3xl font-extrabold text-slate-900">
            {totalBusinesses.toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
          <p className="text-xs font-semibold uppercase text-amber-800">Pending listings</p>
          <p className="mt-1 text-3xl font-extrabold text-amber-950">{pendingCount}</p>
        </div>
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">
          <p className="text-xs font-semibold uppercase text-blue-800">Pending owner claims</p>
          <p className="mt-1 text-3xl font-extrabold text-blue-950">{pendingClaims.length}</p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
          <p className="text-xs font-semibold uppercase text-emerald-800">Claimed businesses</p>
          <p className="mt-1 text-3xl font-extrabold text-emerald-950">{claimedCount}</p>
        </div>
      </div>

      {/* Pending Owner Claims */}
      <section className="mt-10">
        <h2 className="text-xl font-bold text-slate-900">
          Owner claim verification queue ({pendingClaims.length})
        </h2>
        {pendingClaims.length === 0 ? (
          <p className="mt-2 text-sm text-slate-600">No pending ownership claims.</p>
        ) : (
          <div className="table-wrapper mt-4" tabIndex={0} role="region" aria-labelledby="claims-cap">
            <table className="responsive-table">
              <caption id="claims-cap" className="sr-only">
                Pending business ownership claims
              </caption>
              <thead>
                <tr>
                  <th scope="col">Business</th>
                  <th scope="col">Applicant</th>
                  <th scope="col">Proof contact</th>
                  <th scope="col">Notes</th>
                  <th scope="col">Decision</th>
                </tr>
              </thead>
              <tbody>
                {pendingClaims.map((claim) => (
                  <tr key={claim.id}>
                    <th scope="row">
                      <Link
                        href={`/business/${claim.business.slug}`}
                        className="text-blue-700 hover:underline"
                      >
                        {claim.business.name}
                      </Link>
                    </th>
                    <td data-label="Applicant">
                      {claim.user.name} ({claim.user.email})
                    </td>
                    <td data-label="Proof">{claim.proofContact || "—"}</td>
                    <td data-label="Notes">{claim.verificationNotes || "—"}</td>
                    <td data-label="Decision">
                      <ClaimDecisionButtons claimId={claim.id} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Directory Moderation Table */}
      <section className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-xl font-bold text-slate-900">Listings &amp; verification</h2>
          <search>
            <form action="/admin" method="GET" className="flex flex-wrap gap-2">
              <input
                name="q"
                type="search"
                aria-label="Filter businesses by name"
                defaultValue={q}
                placeholder="Search business name..."
                className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
              />
              <select
                name="status"
                aria-label="Filter by listing status"
                defaultValue={statusFilter}
                className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
              >
                <option value="">All statuses</option>
                <option value="PENDING">Pending</option>
                <option value="APPROVED">Approved</option>
                <option value="REJECTED">Rejected</option>
                <option value="SUSPENDED">Suspended</option>
              </select>
              <button
                type="submit"
                className="min-h-10 rounded-lg bg-slate-900 px-4 py-1.5 text-sm font-semibold text-white"
              >
                Filter
              </button>
            </form>
          </search>
        </div>

        <div className="table-wrapper mt-4" tabIndex={0} role="region" aria-labelledby="admin-biz-cap">
          <table className="responsive-table">
            <caption id="admin-biz-cap" className="sr-only">
              Manage directory listings, verification status, and plans
            </caption>
            <thead>
              <tr>
                <th scope="col">Business</th>
                <th scope="col">Category &amp; Area</th>
                <th scope="col">Source</th>
                <th scope="col">Status / Verification / Plan</th>
              </tr>
            </thead>
            <tbody>
              {filteredBusinesses.map((biz) => {
                const loc = biz.locations[0];
                const cat = biz.categories[0];
                const src = biz.dataSources[0];
                return (
                  <tr key={biz.id}>
                    <th scope="row">
                      <Link href={`/business/${biz.slug}`} className="text-blue-700 hover:underline">
                        {biz.name}
                      </Link>
                    </th>
                    <td data-label="Category & Area">
                      {cat?.category.name || "Other"} &middot;{" "}
                      {[loc?.locality?.name, loc?.city.name].filter(Boolean).join(", ")}
                    </td>
                    <td data-label="Source">{src?.sourceName || "Manual"}</td>
                    <td data-label="Controls">
                      <BusinessAdminControls
                        businessId={biz.id}
                        listingStatus={biz.listingStatus}
                        verificationStatus={biz.verificationStatus}
                        planTier={biz.planTier}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bulk Data Collection Import / Export */}
      <section className="mt-10 grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <h2 className="mb-3 text-xl font-bold text-slate-900">Data collection import &amp; export</h2>
          <BulkImportForm />
        </div>
        <div className="lg:col-span-6">
          <h2 className="mb-3 text-xl font-bold text-slate-900">Recent import jobs</h2>
          <div className="table-wrapper" tabIndex={0} role="region" aria-labelledby="jobs-cap">
            <table className="responsive-table">
              <caption id="jobs-cap" className="sr-only">
                Bulk data import history
              </caption>
              <thead>
                <tr>
                  <th scope="col">Source / File</th>
                  <th scope="col">Inserted</th>
                  <th scope="col">Updated</th>
                  <th scope="col">Dupes Flagged</th>
                </tr>
              </thead>
              <tbody>
                {recentJobs.map((job) => (
                  <tr key={job.id}>
                    <th scope="row">
                      {job.sourceName}
                      {job.fileName ? ` (${job.fileName})` : ""}
                    </th>
                    <td data-label="Inserted">{job.insertedRows}</td>
                    <td data-label="Updated">{job.updatedRows}</td>
                    <td data-label="Dupes Flagged">{job.duplicateFlags}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Cities Expansion */}
      <section className="mt-10 space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Cities &amp; expansion roadmap</h2>
        <AddCityForm />
        <div className="flex flex-wrap gap-2">
          {cities.map((c) => (
            <span
              key={c.id}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
            >
              Stage {c.launchStage}: {c.name} ({c._count.locations} listings)
            </span>
          ))}
        </div>
      </section>

      {/* Review Moderation */}
      <section className="mt-10">
        <h2 className="text-xl font-bold text-slate-900">Recent reviews moderation</h2>
        {reviews.length === 0 ? (
          <p className="mt-2 text-sm text-slate-600">No reviews posted yet.</p>
        ) : (
          <div className="table-wrapper mt-4" tabIndex={0} role="region" aria-labelledby="rev-mod-cap">
            <table className="responsive-table">
              <caption id="rev-mod-cap" className="sr-only">
                Customer review moderation
              </caption>
              <thead>
                <tr>
                  <th scope="col">Business</th>
                  <th scope="col">Reviewer</th>
                  <th scope="col">Comment</th>
                  <th scope="col">Status</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {reviews.map((r) => (
                  <tr key={r.id}>
                    <th scope="row">{r.business.name}</th>
                    <td data-label="Reviewer">
                      {r.reviewerName} ({r.rating}/5)
                    </td>
                    <td data-label="Comment">{r.comment}</td>
                    <td data-label="Status">{r.status}</td>
                    <td data-label="Action">
                      <ReviewModerationButton reviewId={r.id} currentStatus={r.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
