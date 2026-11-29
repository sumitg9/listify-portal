import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  BadgeCheck,
  Clock,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Star,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { formatWhatsAppUrl } from "@/lib/slug";
import { BusinessActionsClient } from "@/components/BusinessActionsClient";

export const dynamic = "force-dynamic";

interface ProfileProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ProfileProps): Promise<Metadata> {
  const { slug } = await params;
  const biz = await prisma.business.findUnique({
    where: { slug },
    include: {
      categories: { include: { category: true }, take: 1 },
      locations: { include: { city: true, locality: true }, take: 1 },
    },
  });
  if (!biz) return { title: "Business Not Found" };

  const cityName = biz.locations[0]?.city.name || "Siliguri";
  const categoryName = biz.categories[0]?.category.name || "Local Business";
  return {
    title: `${biz.name} - ${categoryName} in ${cityName}`,
    description:
      biz.description ||
      `${biz.name} (${categoryName}) in ${biz.locations[0]?.locality?.name || cityName}. View contact details, location, reviews, and send an enquiry.`,
  };
}

export default async function BusinessProfilePage({ params }: ProfileProps) {
  const { slug } = await params;
  const user = await getSessionUser();

  const business = await prisma.business.findUnique({
    where: { slug },
    include: {
      categories: { include: { category: true, subcategory: true } },
      locations: { include: { city: true, locality: true } },
      contacts: true,
      hours: true,
      photos: { orderBy: { sortOrder: "asc" } },
      services: true,
      products: true,
      dataSources: true,
      reviews: {
        where: { status: "PUBLISHED" },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!business || (business.listingStatus !== "APPROVED" && user?.role !== "ADMIN")) {
    notFound();
  }

  // Increment view counter safely
  await prisma.business
    .update({
      where: { id: business.id },
      data: { viewCount: { increment: 1 } },
    })
    .catch(() => {});

  const isFavorited = user
    ? Boolean(
        await prisma.favorite.findUnique({
          where: { userId_businessId: { userId: user.id, businessId: business.id } },
        })
      )
    : false;

  const primaryCat = business.categories[0];
  const loc = business.locations[0];
  const contact = business.contacts[0];
  const source = business.dataSources[0];
  const whatsappUrl = formatWhatsAppUrl(contact?.whatsapp || contact?.phone, business.name);
  const directionsUrl =
    loc?.latitude && loc?.longitude
      ? `https://www.google.com/maps/search/?api=1&query=${loc.latitude},${loc.longitude}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${business.name} ${loc?.addressLine || ""} ${loc?.city.name || "Siliguri"}`
        )}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: business.name,
    description: business.description || undefined,
    telephone: contact?.phone || undefined,
    url: contact?.website || undefined,
    address: {
      "@type": "PostalAddress",
      streetAddress: loc?.addressLine || undefined,
      addressLocality: loc?.locality?.name || loc?.city.name || "Siliguri",
      addressRegion: loc?.city.state || "West Bengal",
      postalCode: loc?.postcode || undefined,
      addressCountry: "IN",
    },
    ...(loc?.latitude && loc?.longitude
      ? {
          geo: {
            "@type": "GeoCoordinates",
            latitude: loc.latitude,
            longitude: loc.longitude,
          },
        }
      : {}),
    ...(business.reviewCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: business.ratingAvg,
            reviewCount: business.reviewCount,
          },
        }
      : {}),
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <nav aria-label="Breadcrumb" className="text-sm text-slate-600">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link href="/" className="hover:text-blue-700 hover:underline">
              Home
            </Link>
          </li>
          {loc?.city && (
            <>
              <li aria-hidden="true">/</li>
              <li>
                <Link href={`/search?city=${loc.city.slug}`} className="hover:text-blue-700 hover:underline">
                  {loc.city.name}
                </Link>
              </li>
            </>
          )}
          {primaryCat && loc?.city && (
            <>
              <li aria-hidden="true">/</li>
              <li>
                <Link
                  href={`/${loc.city.slug}/${primaryCat.category.slug}`}
                  className="hover:text-blue-700 hover:underline"
                >
                  {primaryCat.category.name}
                </Link>
              </li>
            </>
          )}
          <li aria-hidden="true">/</li>
          <li className="font-semibold text-slate-900" aria-current="page">
            {business.name}
          </li>
        </ol>
      </nav>

      {/* Main Profile Header */}
      <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {primaryCat && (
                <span className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800">
                  {primaryCat.category.name}
                  {primaryCat.subcategory ? ` · ${primaryCat.subcategory.name}` : ""}
                </span>
              )}
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-xs font-semibold ${
                  business.verificationStatus === "CLAIMED"
                    ? "bg-emerald-50 text-emerald-800"
                    : business.verificationStatus === "VERIFIED"
                      ? "bg-blue-50 text-blue-800"
                      : "bg-slate-100 text-slate-700"
                }`}
              >
                {business.verificationStatus !== "IMPORTED" && (
                  <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {business.verificationStatus === "CLAIMED"
                  ? "Claimed Business"
                  : business.verificationStatus === "VERIFIED"
                    ? "Verified Listing"
                    : "Imported Public Listing (Unclaimed)"}
              </span>
            </div>

            <h1 id="main-content" tabIndex={-1} className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {business.name}
            </h1>

            <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                <Star className="h-4 w-4 fill-amber-400 text-amber-500" aria-hidden="true" />
                {business.reviewCount > 0
                  ? `${business.ratingAvg.toFixed(1)} (${business.reviewCount} reviews)`
                  : "No reviews yet"}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-4 w-4 text-slate-400" aria-hidden="true" />
                {[loc?.addressLine, loc?.locality?.name, loc?.city.name, loc?.postcode]
                  .filter(Boolean)
                  .join(", ") || "Siliguri, West Bengal"}
              </span>
            </div>
          </div>

          {/* Primary Action Buttons */}
          <div className="flex flex-wrap gap-2.5">
            {contact?.phone && (
              <a
                href={`tel:${contact.phone}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                <span>Call {contact.phone}</span>
              </a>
            )}
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
            )}
            <a
              href={directionsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Navigation className="h-4 w-4" aria-hidden="true" />
              <span>Directions</span>
            </a>
            {contact?.website && (
              <a
                href={contact.website}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Globe className="h-4 w-4" aria-hidden="true" />
                <span>Website</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>

        {business.description && (
          <p className="mt-5 max-w-3xl text-slate-700">{business.description}</p>
        )}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Left column: Details, Services, Reviews */}
        <div className="space-y-6 lg:col-span-7">
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-bold text-slate-900">Business information</h2>
            <dl className="mt-4 divide-y divide-slate-100 text-sm">
              <div className="grid grid-cols-3 gap-4 py-3">
                <dt className="font-semibold text-slate-600">Address</dt>
                <dd className="col-span-2 text-slate-900">
                  {[loc?.addressLine, loc?.locality?.name, loc?.city.name, loc?.city.state, loc?.postcode]
                    .filter(Boolean)
                    .join(", ") || "Siliguri, West Bengal"}
                </dd>
              </div>
              {contact?.phone && (
                <div className="grid grid-cols-3 gap-4 py-3">
                  <dt className="font-semibold text-slate-600">Phone</dt>
                  <dd className="col-span-2">
                    <a href={`tel:${contact.phone}`} className="font-medium text-blue-700 hover:underline">
                      {contact.phone}
                    </a>
                  </dd>
                </div>
              )}
              {contact?.email && (
                <div className="grid grid-cols-3 gap-4 py-3">
                  <dt className="font-semibold text-slate-600">Email</dt>
                  <dd className="col-span-2">
                    <a
                      href={`mailto:${contact.email}`}
                      className="inline-flex items-center gap-1.5 text-blue-700 hover:underline"
                    >
                      <Mail className="h-4 w-4" aria-hidden="true" />
                      {contact.email}
                    </a>
                  </dd>
                </div>
              )}
              {business.hours.length > 0 && (
                <div className="grid grid-cols-3 gap-4 py-3">
                  <dt className="font-semibold text-slate-600">Opening hours</dt>
                  <dd className="col-span-2 flex items-center gap-1.5 text-slate-900">
                    <Clock className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    <span>{business.hours.map((h) => h.rawText || `${h.dayOfWeek}: ${h.openTime}-${h.closeTime}`).join(" · ")}</span>
                  </dd>
                </div>
              )}
              {source && (
                <div className="grid grid-cols-3 gap-4 py-3">
                  <dt className="font-semibold text-slate-600">Data source</dt>
                  <dd className="col-span-2 text-slate-600">
                    {source.sourceName}
                    {source.sourceUrl && (
                      <>
                        {" "}
                        (
                        <a
                          href={source.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-700 underline"
                        >
                          View source record
                        </a>
                        )
                      </>
                    )}
                    {business.sourceAttribution && (
                      <span className="block text-xs text-slate-500">{business.sourceAttribution}</span>
                    )}
                  </dd>
                </div>
              )}
            </dl>
          </section>

          {business.services.length > 0 && (
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-bold text-slate-900">Services offered</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {business.services.map((svc) => (
                  <li
                    key={svc.id}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-800"
                  >
                    {svc.name}
                    {svc.priceLabel ? ` · ${svc.priceLabel}` : ""}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Customer Reviews List */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-bold text-slate-900">
              Customer reviews ({business.reviews.length})
            </h2>
            {business.reviews.length === 0 ? (
              <p className="mt-2 text-sm text-slate-600">
                No customer reviews yet. Be the first to share your experience.
              </p>
            ) : (
              <ul className="mt-4 space-y-4">
                {business.reviews.map((rev) => (
                  <li key={rev.id} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">{rev.reviewerName}</span>
                      <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">
                        <Star className="h-3 w-3 fill-amber-500 text-amber-600" aria-hidden="true" />
                        {rev.rating}/5
                      </span>
                    </div>
                    {rev.title && <p className="mt-1 text-sm font-semibold text-slate-800">{rev.title}</p>}
                    <p className="mt-1 text-sm text-slate-700">{rev.comment}</p>
                    {rev.ownerReply && (
                      <div className="mt-3 rounded-lg border-l-4 border-blue-600 bg-white p-3 text-xs text-slate-700">
                        <span className="font-semibold text-blue-900">Owner response:</span>{" "}
                        {rev.ownerReply}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Right column: Save, Claim, Enquiry, Review form */}
        <div className="lg:col-span-5">
          <BusinessActionsClient
            businessId={business.id}
            businessName={business.name}
            isClaimed={business.verificationStatus === "CLAIMED"}
            isFavorited={isFavorited}
            user={user}
          />
        </div>
      </div>
    </div>
  );
}
