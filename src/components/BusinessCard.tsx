import Link from "next/link";
import { BadgeCheck, Globe, MapPin, Phone, Sparkles, Star } from "lucide-react";

export interface BusinessCardData {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  verificationStatus: string;
  planTier: string;
  isFeatured: boolean;
  ratingAvg: number;
  reviewCount: number;
  categories: {
    category: { name: string; slug: string };
    subcategory: { name: string } | null;
  }[];
  locations: {
    addressLine: string | null;
    city: { name: string; slug: string };
    locality: { name: string; slug: string } | null;
  }[];
  contacts: {
    phone: string | null;
    website: string | null;
  }[];
}

export function BusinessCard({ business }: { business: BusinessCardData }) {
  const primaryCategory = business.categories[0];
  const location = business.locations[0];
  const contact = business.contacts[0];

  const badge =
    business.verificationStatus === "CLAIMED"
      ? { label: "Claimed Owner", classes: "bg-emerald-50 text-emerald-800 border-emerald-200" }
      : business.verificationStatus === "VERIFIED"
        ? { label: "Verified", classes: "bg-blue-50 text-blue-800 border-blue-200" }
        : { label: "OSM Imported", classes: "bg-slate-100 text-slate-700 border-slate-200" };

  return (
    <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-blue-300 hover:shadow-md">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800">
            {primaryCategory?.subcategory?.name || primaryCategory?.category.name || "Business"}
          </span>
          <div className="flex items-center gap-1.5">
            {business.isFeatured && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Featured
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${badge.classes}`}
            >
              {business.verificationStatus !== "IMPORTED" && (
                <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {badge.label}
            </span>
          </div>
        </div>

        <h3 className="mt-3 text-lg font-bold text-slate-900">
          <Link href={`/business/${business.slug}`} className="hover:text-blue-700 hover:underline">
            {business.name}
          </Link>
        </h3>

        <p className="mt-1 flex items-start gap-1.5 text-sm text-slate-600">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          <span>
            {[location?.addressLine, location?.locality?.name, location?.city?.name]
              .filter(Boolean)
              .join(", ") || "Siliguri, West Bengal"}
          </span>
        </p>

        {business.description && (
          <p className="mt-2 line-clamp-2 text-sm text-slate-600">{business.description}</p>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
        <div className="flex items-center gap-3 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
            {business.reviewCount > 0
              ? `${business.ratingAvg.toFixed(1)} (${business.reviewCount})`
              : "No reviews"}
          </span>
          {contact?.phone && (
            <span className="inline-flex items-center gap-1">
              <Phone className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              Phone
            </span>
          )}
          {contact?.website && (
            <span className="inline-flex items-center gap-1">
              <Globe className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              Website
            </span>
          )}
        </div>

        <Link
          href={`/business/${business.slug}`}
          className="inline-flex min-h-9 items-center rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
        >
          View details
        </Link>
      </div>
    </article>
  );
}
