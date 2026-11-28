import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ChevronRight,
  Clock,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldAlert,
  Sparkles,
  Star,
} from "lucide-react";
import { VerificationBadge } from "@/components/BusinessCard";
import { BusinessProfileClient } from "@/components/BusinessProfileClient";
import { getSessionUser } from "@/lib/auth";
import { getBusinessBySlug } from "@/lib/directory-queries";
import { prisma } from "@/lib/prisma";
import { formatWhatsAppUrl } from "@/lib/slug";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await props.params;
  const business = await getBusinessBySlug(slug);
  if (!business) return {};

  const loc = business.locations[0];
  const cat = business.categories[0]?.category?.name || "Local Business";
  const cityName = loc?.city?.name || "Siliguri";
  const title = `${business.name} - ${cat} in ${cityName}`;
  const description =
    business.description ||
    `Contact details, address, opening hours, and reviews for ${business.name} in ${cityName}.`;

  return {
    title,
    description,
    alternates: { canonical: `/business/${business.slug}` },
  };
}

export default async function BusinessProfilePage(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await props.params;
  const [business, user] = await Promise.all([
    getBusinessBySlug(slug),
    getSessionUser(),
  ]);

  if (!business) {
    notFound();
  }

  const isApproved = business.listingStatus === "APPROVED";
  const isOwnerOrAdmin =
    user?.role === "ADMIN" ||
    business.owners.some((o) => o.userId === user?.id);

  if (!isApproved && !isOwnerOrAdmin) {
    notFound();
  }

  let isFavorited = false;
  let userClaimStatus: string | null = null;
  if (user) {
    const [fav, claim] = await Promise.all([
      prisma.favorite.findUnique({
        where: { userId_businessId: { userId: user.id, businessId: business.id } },
      }),
      prisma.businessOwner.findUnique({
        where: { businessId_userId: { businessId: business.id, userId: user.id } },
      }),
    ]);
    isFavorited = Boolean(fav);
    userClaimStatus = claim?.claimStatus || null;
  }

  const primaryCat = business.categories[0];
  const primaryLoc = business.locations[0];
  const primaryContact = business.contacts[0];
  const primarySource = business.dataSources[0];
  const whatsappUrl = formatWhatsAppUrl(
    primaryContact?.whatsapp || primaryContact?.phone,
    business.name
  );

  const directionsUrl =
    primaryLoc?.latitude && primaryLoc?.longitude
      ? `https://www.google.com/maps/search/?api=1&query=${primaryLoc.latitude},${primaryLoc.longitude}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${business.name} ${primaryLoc?.addressLine || primaryLoc?.city?.name || "Siliguri"}`
        )}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: business.name,
    description: business.description || undefined,
    telephone: primaryContact?.phone || undefined,
    url: primaryContact?.website || undefined,
    address: primaryLoc
      ? {
          "@type": "PostalAddress",
          streetAddress: primaryLoc.addressLine || undefined,
          addressLocality: primaryLoc.locality?.name || primaryLoc.city.name,
          addressRegion: primaryLoc.city.state,
          postalCode: primaryLoc.postcode || undefined,
          addressCountry: "IN",
        }
      : undefined,
    geo:
      primaryLoc?.latitude && primaryLoc?.longitude
        ? {
            "@type": "GeoCoordinates",
            latitude: primaryLoc.latitude,
            longitude: primaryLoc.longitude,
          }
        : undefined,
    aggregateRating:
      business.reviewCount > 0
        ? {
            "@type": "AggregateRating",
            ratingValue: business.ratingAvg,
            reviewCount: business.reviewCount,
          }
        : undefined,
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {!isApproved && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Preview mode: This listing is currently <strong>{business.listingStatus}</strong> and is
            not visible to the public until approved by an admin.
          </span>
        </div>
      )}

      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
        <Link href="/" className="hover:text-slate-800">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <Link
          href={`/search?city=${primaryLoc?.city?.slug || "siliguri"}`}
          className="hover:text-slate-800"
        >
          {primaryLoc?.city?.name || "Siliguri"}
        </Link>
        {primaryCat && (
          <>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <Link
              href={`/${primaryLoc?.city?.slug || "siliguri"}/${primaryCat.category.slug}`}
              className="hover:text-slate-800"
            >
              {primaryCat.category.name}
            </Link>
          </>
        )}
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="font-medium text-slate-900">{business.name}</span>
      </nav>

      {/* Main Profile Header Card */}
      <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              {business.isFeatured && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-0.5 text-xs font-semibold text-amber-900">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Featured Listing
                </span>
              )}
              <VerificationBadge status={business.verificationStatus} />
              {primaryCat && (
                <span className="rounded-full bg-teal-50 px-3 py-0.5 text-xs font-medium text-teal-800">
                  {primaryCat.category.name}
                  {primaryCat.subcategory ? ` · ${primaryCat.subcategory.name}` : ""}
                </span>
              )}
            </div>

            <h1 tabIndex={-1} className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {business.name}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-slate-600">
              {business.reviewCount > 0 ? (
                <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-500" aria-hidden="true" />
                  {business.ratingAvg.toFixed(1)}
                  <span className="font-normal text-slate-500">
                    ({business.reviewCount} {business.reviewCount === 1 ? "review" : "reviews"})
                  </span>
                </span>
              ) : (
                <span className="text-xs text-slate-500">No reviews yet</span>
              )}

              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-teal-700" aria-hidden="true" />
                {primaryLoc?.addressLine ||
                  [primaryLoc?.locality?.name, primaryLoc?.city?.name].filter(Boolean).join(", ") ||
                  "Siliguri, West Bengal"}
                {primaryLoc?.postcode ? ` - ${primaryLoc.postcode}` : ""}
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
          {primaryContact?.phone && (
            <a
              href={`tel:${primaryContact.phone}`}
              data-track="call"
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-800"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              Call {primaryContact.phone}
            </a>
          )}

          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              data-track="whatsapp"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              WhatsApp
            </a>
          )}

          <a
            href={directionsUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            <MapPin className="h-4 w-4 text-teal-700" aria-hidden="true" />
            Directions
            <ExternalLink className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          </a>

          {primaryContact?.website && (
            <a
              href={primaryContact.website}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              <Globe className="h-4 w-4 text-teal-700" aria-hidden="true" />
              Website
            </a>
          )}
        </div>
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        {/* Left 2 columns */}
        <div className="space-y-6 lg:col-span-2">
          {/* About & Details */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">About this business</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              {business.description ||
                `${business.name} is listed in SiliguriBiz under ${primaryCat?.category?.name || "Local Businesses"}.`}
            </p>

            <dl className="mt-5 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
              {business.hours.length > 0 && (
                <div>
                  <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    Opening Hours
                  </dt>
                  <dd className="mt-1 text-sm text-slate-800">
                    {business.hours.map((h) => h.rawText || `${h.dayOfWeek}: ${h.openTime}-${h.closeTime}`).join(", ")}
                  </dd>
                </div>
              )}

              {primaryContact?.email && (
                <div>
                  <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    Email
                  </dt>
                  <dd className="mt-1 text-sm text-slate-800">{primaryContact.email}</dd>
                </div>
              )}

              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Data Source &amp; Provenance
                </dt>
                <dd className="mt-1 text-xs text-slate-600">
                  {business.sourceAttribution || primarySource?.sourceName || "Directory Record"}
                  {primarySource?.sourceUrl && (
                    <>
                      {" "}
                      &middot;{" "}
                      <a
                        href={primarySource.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-teal-700 underline"
                      >
                        View source
                      </a>
                    </>
                  )}
                </dd>
              </div>
            </dl>
          </section>

          {/* Services */}
          {business.services.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">Services Offered</h2>
              <ul className="mt-4 divide-y divide-slate-100">
                {business.services.map((srv) => (
                  <li key={srv.id} className="flex items-center justify-between py-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{srv.name}</p>
                      {srv.description && (
                        <p className="text-xs text-slate-500">{srv.description}</p>
                      )}
                    </div>
                    {srv.priceLabel && (
                      <span className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-800">
                        {srv.priceLabel}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Photos */}
          {business.photos.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">Photos</h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {business.photos.map((photo) => (
                  <Image
                    key={photo.id}
                    src={photo.url}
                    alt={photo.caption || business.name}
                    width={400}
                    height={240}
                    className="h-36 w-full rounded-xl object-cover"
                  />
                ))}
              </div>
            </section>
          )}

          {/* Reviews & Interactive Forms */}
          <BusinessProfileClient
            businessId={business.id}
            businessName={business.name}
            verificationStatus={business.verificationStatus}
            user={user}
            initialFavorited={isFavorited}
            userClaimStatus={userClaimStatus}
            reviews={business.reviews.map((r) => ({
              id: r.id,
              reviewerName: r.reviewerName,
              rating: r.rating,
              title: r.title,
              comment: r.comment,
              ownerReply: r.ownerReply,
              createdAt: r.createdAt.toISOString(),
            }))}
          />
        </div>

        {/* Right Sidebar: Quick Facts & Map Pin */}
        <aside className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">Location &amp; Coordinates</h2>
            <p className="mt-2 text-sm text-slate-600">
              {primaryLoc?.addressLine || "Address details pending owner update"}
            </p>
            {primaryLoc?.locality && (
              <p className="mt-1 text-xs font-medium text-teal-700">
                Locality: {primaryLoc.locality.name}, {primaryLoc.city.name}
              </p>
            )}
            {primaryLoc?.latitude && primaryLoc?.longitude && (
              <p className="mt-2 font-mono text-xs text-slate-500">
                GPS: {primaryLoc.latitude.toFixed(5)}, {primaryLoc.longitude.toFixed(5)}
              </p>
            )}
            <a
              href={directionsUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-4 block rounded-xl border border-teal-700 px-4 py-2 text-center text-sm font-semibold text-teal-800 hover:bg-teal-50"
            >
              Open in Maps
            </a>
          </div>
        </aside>
      </div>
    </div>
  );
}
