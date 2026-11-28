import Link from "next/link";
import {
  BadgeCheck,
  Globe,
  MapPin,
  MessageCircle,
  Phone,
  Sparkles,
  Star,
} from "lucide-react";
import { formatWhatsAppUrl } from "@/lib/slug";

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
    postcode: string | null;
    city: { name: string; slug: string };
    locality: { name: string; slug: string } | null;
  }[];
  contacts: {
    phone: string | null;
    whatsapp: string | null;
    website: string | null;
  }[];
}

export function VerificationBadge({ status }: { status: string }) {
  if (status === "CLAIMED") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-emerald-200">
        <BadgeCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
        Owner Claimed
      </span>
    );
  }
  if (status === "VERIFIED") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-800 ring-1 ring-sky-200">
        <BadgeCheck className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
        Verified
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
      Imported (Unclaimed)
    </span>
  );
}

export function BusinessCard({ business }: { business: BusinessCardData }) {
  const primaryCat = business.categories[0];
  const primaryLoc = business.locations[0];
  const primaryContact = business.contacts[0];
  const whatsappUrl = formatWhatsAppUrl(
    primaryContact?.whatsapp || primaryContact?.phone,
    business.name
  );

  return (
    <article
      className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-sm transition hover:shadow-md ${
        business.isFeatured
          ? "border-amber-300 ring-1 ring-amber-200"
          : "border-slate-200"
      }`}
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {business.isFeatured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Featured
              </span>
            )}
            <VerificationBadge status={business.verificationStatus} />
          </div>

          {business.reviewCount > 0 && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-800">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
              {business.ratingAvg.toFixed(1)}
              <span className="font-normal text-slate-500">({business.reviewCount})</span>
            </span>
          )}
        </div>

        <h3 className="mt-3 text-lg font-bold leading-snug text-slate-900">
          <Link href={`/business/${business.slug}`} className="hover:text-teal-700">
            {business.name}
          </Link>
        </h3>

        {primaryCat && (
          <p className="mt-1 text-xs font-medium text-teal-700">
            {primaryCat.category.name}
            {primaryCat.subcategory ? ` · ${primaryCat.subcategory.name}` : ""}
          </p>
        )}

        <p className="mt-2.5 flex items-start gap-1.5 text-sm text-slate-600">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          <span className="line-clamp-2">
            {primaryLoc?.addressLine ||
              [primaryLoc?.locality?.name, primaryLoc?.city?.name].filter(Boolean).join(", ") ||
              "Siliguri, West Bengal"}
          </span>
        </p>

        {business.description && (
          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-500">
            {business.description}
          </p>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
        <div className="flex flex-wrap items-center gap-2">
          {primaryContact?.phone && (
            <a
              href={`tel:${primaryContact.phone}`}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-200"
            >
              <Phone className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
              Call
            </a>
          )}
          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              WhatsApp
            </a>
          )}
          {primaryContact?.website && (
            <a
              href={primaryContact.website}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200"
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              Web
            </a>
          )}
        </div>

        <Link
          href={`/business/${business.slug}`}
          className="text-xs font-semibold text-teal-700 hover:text-teal-900"
        >
          View Profile &rarr;
        </Link>
      </div>
    </article>
  );
}
