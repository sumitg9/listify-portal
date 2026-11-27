import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Super Admin Panel",
  description: "Moderate listings, review ownership claims, import datasets, and manage taxonomy.",
};

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login?next=/admin");
  }

  if (user.role !== "ADMIN") {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-amber-200 bg-white p-8 shadow-sm">
          <ShieldAlert className="mx-auto h-10 w-10 text-amber-600" aria-hidden="true" />
          <h1 tabIndex={-1} className="mt-3 text-xl font-bold text-slate-900">
            Admin Access Required
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Your account ({user.email}) has role <strong>{user.role}</strong>. Sign in with an
            administrator account to access moderation and bulk imports.
          </p>
          <Link
            href="/login?next=/admin"
            className="mt-5 inline-block rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white"
          >
            Sign in as Admin
          </Link>
        </div>
      </div>
    );
  }

  const [
    totalBusinesses,
    pendingCount,
    approvedCount,
    claimedCount,
    pendingClaimsCount,
    enquiriesCount,
    businesses,
    claims,
    reviews,
    importJobs,
    cities,
    categories,
    auditLogs,
  ] = await Promise.all([
    prisma.business.count(),
    prisma.business.count({ where: { listingStatus: "PENDING" } }),
    prisma.business.count({ where: { listingStatus: "APPROVED" } }),
    prisma.business.count({ where: { verificationStatus: "CLAIMED" } }),
    prisma.businessOwner.count({ where: { claimStatus: "PENDING" } }),
    prisma.enquiry.count(),
    prisma.business.findMany({
      include: {
        categories: { include: { category: true } },
        locations: { include: { city: true, locality: true } },
        contacts: true,
        dataSources: { select: { sourceName: true } },
      },
      orderBy: [{ listingStatus: "desc" }, { updatedAt: "desc" }],
      take: 60,
    }),
    prisma.businessOwner.findMany({
      include: {
        business: { select: { id: true, name: true, slug: true } },
        user: { select: { id: true, name: true, email: true, phone: true } },
      },
      orderBy: { submittedAt: "desc" },
      take: 40,
    }),
    prisma.review.findMany({
      include: { business: { select: { name: true, slug: true } } },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
    prisma.importJob.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
    prisma.city.findMany({ orderBy: [{ launchStage: "asc" }, { name: "asc" }] }),
    prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.auditLog.findMany({
      include: { actor: { select: { name: true, email: true } } },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
  ]);

  return (
    <AdminDashboardClient
      stats={{
        totalBusinesses,
        pendingCount,
        approvedCount,
        claimedCount,
        pendingClaimsCount,
        enquiriesCount,
      }}
      businesses={businesses.map((b) => ({
        id: b.id,
        name: b.name,
        slug: b.slug,
        listingStatus: b.listingStatus,
        verificationStatus: b.verificationStatus,
        planTier: b.planTier,
        isFeatured: b.isFeatured,
        categoryName: b.categories[0]?.category?.name || "Other",
        cityName: b.locations[0]?.city?.name || "Siliguri",
        phone: b.contacts[0]?.phone || "",
        sourceName: b.dataSources[0]?.sourceName || b.sourceAttribution || "Directory",
      }))}
      claims={claims.map((c) => ({
        id: c.id,
        claimStatus: c.claimStatus,
        proofContact: c.proofContact || "",
        verificationNotes: c.verificationNotes || "",
        submittedAt: c.submittedAt.toISOString(),
        businessName: c.business.name,
        businessSlug: c.business.slug,
        ownerName: c.user.name,
        ownerEmail: c.user.email,
      }))}
      reviews={reviews.map((r) => ({
        id: r.id,
        reviewerName: r.reviewerName,
        rating: r.rating,
        comment: r.comment,
        status: r.status,
        businessName: r.business.name,
      }))}
      importJobs={importJobs.map((j) => ({
        id: j.id,
        sourceName: j.sourceName,
        fileName: j.fileName || "-",
        totalRows: j.totalRows,
        insertedRows: j.insertedRows,
        updatedRows: j.updatedRows,
        skippedRows: j.skippedRows,
        duplicateFlags: j.duplicateFlags,
        createdAt: j.createdAt.toISOString(),
      }))}
      cities={cities}
      categories={categories}
      auditLogs={auditLogs.map((a) => ({
        id: a.id,
        action: a.action,
        targetType: a.targetType,
        targetId: a.targetId,
        actorName: a.actor?.name || "System",
        createdAt: a.createdAt.toISOString(),
      }))}
    />
  );
}
