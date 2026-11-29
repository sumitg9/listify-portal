import Link from "next/link";
import { redirect } from "next/navigation";
import { Eye, MessageSquare, PlusCircle, Search, Star } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { EnquiryStatusControl, ReviewReplyForm } from "@/components/OwnerDashboardClient";

export const dynamic = "force-dynamic";

export default async function OwnerPortalPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const ownerships = await prisma.businessOwner.findMany({
    where: { userId: user.id },
    orderBy: { submittedAt: "desc" },
    include: {
      business: {
        include: {
          categories: { include: { category: true }, take: 1 },
          locations: { include: { city: true, locality: true }, take: 1 },
          enquiries: { orderBy: { createdAt: "desc" }, take: 20 },
          reviews: { where: { status: "PUBLISHED" }, orderBy: { createdAt: "desc" }, take: 20 },
        },
      },
    },
  });

  const approvedOwnerships = ownerships.filter((o) => o.claimStatus === "APPROVED");
  const totalViews = approvedOwnerships.reduce((acc, o) => acc + o.business.viewCount, 0);
  const allEnquiries = approvedOwnerships.flatMap((o) =>
    o.business.enquiries.map((e) => ({ ...e, businessName: o.business.name }))
  );
  const allReviews = approvedOwnerships.flatMap((o) =>
    o.business.reviews.map((r) => ({ ...r, businessName: o.business.name }))
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 id="main-content" tabIndex={-1} className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Business Owner Portal
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage your listings, respond to enquiries and reviews, or claim an existing Siliguri listing.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/search"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Find &amp; claim existing</span>
          </Link>
          <Link
            href="/owner/new"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <span>Add new business</span>
          </Link>
        </div>
      </div>

      {/* Metrics */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase text-slate-500">Your managed listings</p>
          <p className="mt-1 text-3xl font-extrabold text-slate-900">{ownerships.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase text-slate-500">
            <Eye className="h-4 w-4" aria-hidden="true" /> Profile views
          </p>
          <p className="mt-1 text-3xl font-extrabold text-slate-900">{totalViews.toLocaleString()}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase text-slate-500">
            <MessageSquare className="h-4 w-4" aria-hidden="true" /> Customer enquiries
          </p>
          <p className="mt-1 text-3xl font-extrabold text-slate-900">{allEnquiries.length}</p>
        </div>
      </div>

      {/* Listings & Claims */}
      <section className="mt-8">
        <h2 className="text-xl font-bold text-slate-900">My listings &amp; claims</h2>
        {ownerships.length === 0 ? (
          <div className="mt-4 rounded-xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-slate-700">
              You have not added or claimed any businesses yet.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              <Link
                href="/owner/new"
                className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white"
              >
                Add a new business
              </Link>
              <Link
                href="/search"
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-800"
              >
                Search Siliguri to claim yours
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {ownerships.map((own) => {
              const biz = own.business;
              const loc = biz.locations[0];
              const cat = biz.categories[0];
              return (
                <article key={own.id} className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                      {cat?.category.name || "Business"}
                    </span>
                    <div className="flex gap-2 text-xs font-semibold">
                      <span
                        className={`rounded-full px-2.5 py-0.5 ${
                          own.claimStatus === "APPROVED"
                            ? "bg-emerald-50 text-emerald-800"
                            : own.claimStatus === "REJECTED"
                              ? "bg-red-50 text-red-800"
                              : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        Claim: {own.claimStatus}
                      </span>
                      <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-blue-800">
                        Listing: {biz.listingStatus}
                      </span>
                    </div>
                  </div>
                  <h3 className="mt-3 text-lg font-bold text-slate-900">{biz.name}</h3>
                  <p className="mt-1 text-sm text-slate-600">
                    {[loc?.addressLine, loc?.locality?.name, loc?.city.name].filter(Boolean).join(", ")}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {biz.listingStatus === "APPROVED" && (
                      <Link
                        href={`/business/${biz.slug}`}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                      >
                        View public page
                      </Link>
                    )}
                    {own.claimStatus === "APPROVED" && (
                      <Link
                        href={`/owner/edit/${biz.id}`}
                        className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                      >
                        Edit profile
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Customer Enquiries Inbox */}
      <section className="mt-10">
        <h2 className="text-xl font-bold text-slate-900">Recent enquiries</h2>
        {allEnquiries.length === 0 ? (
          <p className="mt-2 text-sm text-slate-600">No customer enquiries received yet.</p>
        ) : (
          <div className="table-wrapper mt-4" tabIndex={0} role="region" aria-labelledby="owner-enquiries-cap">
            <table className="responsive-table">
              <caption id="owner-enquiries-cap" className="sr-only">
                Customer enquiries for your businesses
              </caption>
              <thead>
                <tr>
                  <th scope="col">Business</th>
                  <th scope="col">Customer</th>
                  <th scope="col">Phone / Email</th>
                  <th scope="col">Message</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {allEnquiries.map((enq) => (
                  <tr key={enq.id}>
                    <th scope="row">{enq.businessName}</th>
                    <td data-label="Customer">{enq.senderName}</td>
                    <td data-label="Phone / Email">
                      {enq.senderPhone}
                      {enq.senderEmail ? ` · ${enq.senderEmail}` : ""}
                    </td>
                    <td data-label="Message">{enq.message}</td>
                    <td data-label="Status">
                      <EnquiryStatusControl enquiryId={enq.id} initialStatus={enq.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Reviews & Replies */}
      <section className="mt-10">
        <h2 className="text-xl font-bold text-slate-900">Reviews &amp; owner replies</h2>
        {allReviews.length === 0 ? (
          <p className="mt-2 text-sm text-slate-600">No published reviews on your listings yet.</p>
        ) : (
          <div className="mt-4 space-y-4">
            {allReviews.map((rev) => (
              <div key={rev.id} className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-bold text-slate-900">
                    {rev.businessName} &middot; {rev.reviewerName}
                  </p>
                  <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">
                    <Star className="h-3 w-3 fill-amber-500 text-amber-600" aria-hidden="true" />
                    {rev.rating}/5
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-700">{rev.comment}</p>
                <ReviewReplyForm reviewId={rev.id} existingReply={rev.ownerReply} />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
