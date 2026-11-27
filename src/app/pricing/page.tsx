import Link from "next/link";
import { CheckCircle2, Megaphone, Sparkles } from "lucide-react";
import { PLAN_TIERS } from "@/lib/constants";

export const metadata = {
  title: "Business Listing Plans & Advertising",
  description:
    "Compare Free, Premium (₹999/yr), and Featured (₹2,499/yr) business listing plans on SiliguriBiz.",
};

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-2xl text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Grow Your Local Presence
        </span>
        <h1 tabIndex={-1} className="mt-3 text-3xl font-extrabold text-slate-900 sm:text-4xl">
          Simple listing plans for local businesses
        </h1>
        <p className="mt-3 text-sm text-slate-600 sm:text-base">
          Customers browse SiliguriBiz completely free. Business owners can list free forever or
          upgrade for verified badges, WhatsApp leads, and featured placement.
        </p>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        {Object.values(PLAN_TIERS).map((plan) => {
          const isFeatured = plan.key === "FEATURED";
          return (
            <div
              key={plan.key}
              className={`flex flex-col justify-between rounded-2xl border bg-white p-6 shadow-sm ${
                isFeatured ? "border-amber-400 ring-2 ring-amber-200" : "border-slate-200"
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-900">{plan.name}</h2>
                  {isFeatured && (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                      Best Visibility
                    </span>
                  )}
                </div>
                <p className="mt-4 text-3xl font-extrabold text-slate-900">
                  ₹{plan.priceInr.toLocaleString("en-IN")}
                </p>
                <p className="text-xs text-slate-500">{plan.period}</p>

                <ul className="mt-6 space-y-2.5 text-sm text-slate-700">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-teal-600"
                        aria-hidden="true"
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href="/owner"
                className={`mt-8 block rounded-xl px-4 py-2.5 text-center text-sm font-semibold ${
                  isFeatured
                    ? "bg-amber-500 text-slate-950 hover:bg-amber-400"
                    : "bg-teal-700 text-white hover:bg-teal-800"
                }`}
              >
                {plan.priceInr === 0 ? "List for Free" : `Choose ${plan.name} in Owner Portal`}
              </Link>
            </div>
          );
        })}
      </div>

      <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Megaphone className="h-5 w-5 text-teal-700" aria-hidden="true" />
              Banner Advertisements &amp; Sponsored Search Campaigns
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Need custom homepage banners, category sponsorships, or local launch campaigns across
              Siliguri &amp; North Bengal? Manage your listing in the Owner Portal or contact our
              admin team.
            </p>
          </div>
          <Link
            href="/owner"
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            Go to Owner Portal
          </Link>
        </div>
      </div>
    </div>
  );
}
