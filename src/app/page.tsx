import Link from "next/link";
import { ArrowRight, CheckCircle2, MapPin, Search, ShieldCheck, Sparkles, Store } from "lucide-react";
import { BusinessCard } from "@/components/BusinessCard";
import { CategoryIcon } from "@/components/CategoryIcon";
import { PLAN_TIERS } from "@/lib/constants";
import { getHomeDirectoryData } from "@/lib/directory-queries";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const data = await getHomeDirectoryData();

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-semibold text-teal-200 ring-1 ring-teal-400/30">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              Stage 1 Live: Siliguri &amp; Surrounding Areas
            </span>
            <h1 id="page-title" tabIndex={-1} className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
              Find trusted local businesses &amp; services in Siliguri
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
              Search restaurants, doctors, schools, electricians, interior designers, shops, and
              professionals across Sevoke Road, Hill Cart Road, Pradhan Nagar, Matigara, and Bagdogra.
            </p>
          </div>

          <search className="mt-8">
            <form
              method="GET"
              action="/search"
              aria-label="Search local businesses"
              className="grid gap-3 rounded-2xl bg-white p-3 text-slate-900 shadow-xl sm:grid-cols-12 sm:p-4"
            >
              <div className="sm:col-span-5">
                <label htmlFor="home-q" className="block text-xs font-semibold text-slate-600">
                  Business, service, or keyword
                </label>
                <input
                  id="home-q"
                  name="q"
                  type="search"
                  placeholder="e.g. dentist, momo, electrician, Sevoke Road..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400"
                />
              </div>

              <div className="sm:col-span-3">
                <label htmlFor="home-city" className="block text-xs font-semibold text-slate-600">
                  Location
                </label>
                <select
                  id="home-city"
                  name="city"
                  defaultValue="siliguri"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900"
                >
                  <option value="all">All Locations</option>
                  {data.cities.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.name} {c.isActive ? "" : "(Coming Soon)"}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="home-cat" className="block text-xs font-semibold text-slate-600">
                  Category
                </label>
                <select
                  id="home-cat"
                  name="category"
                  defaultValue="all"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900"
                >
                  <option value="all">All Categories</option>
                  {data.categories.map((cat) => (
                    <option key={cat.id} value={cat.slug}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end sm:col-span-2">
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
                  Search
                </button>
              </div>
            </form>
          </search>

          {/* Directory Live Stats */}
          <dl className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl bg-white/10 px-4 py-3 backdrop-blur-sm">
              <dt className="text-xs text-slate-300">Live Listings</dt>
              <dd className="mt-1 text-2xl font-bold text-white">
                {data.stats.totalApproved.toLocaleString()}
              </dd>
            </div>
            <div className="rounded-xl bg-white/10 px-4 py-3 backdrop-blur-sm">
              <dt className="text-xs text-slate-300">Categories</dt>
              <dd className="mt-1 text-2xl font-bold text-white">{data.stats.totalCategories}</dd>
            </div>
            <div className="rounded-xl bg-white/10 px-4 py-3 backdrop-blur-sm">
              <dt className="text-xs text-slate-300">With Phone Number</dt>
              <dd className="mt-1 text-2xl font-bold text-white">
                {data.stats.totalWithPhone.toLocaleString()}
              </dd>
            </div>
            <div className="rounded-xl bg-white/10 px-4 py-3 backdrop-blur-sm">
              <dt className="text-xs text-slate-300">Verified / Claimed</dt>
              <dd className="mt-1 text-2xl font-bold text-white">
                {data.stats.totalVerified.toLocaleString()}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Browse Categories */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Browse by Category</h2>
            <p className="mt-1 text-sm text-slate-600">
              Explore businesses and local professionals across Siliguri.
            </p>
          </div>
          <Link
            href="/search"
            className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-900"
          >
            View all listings <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {data.categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/siliguri/${cat.slug}`}
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-teal-300 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-teal-700 group-hover:bg-teal-700 group-hover:text-white">
                  <CategoryIcon name={cat.icon} className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                  {cat._count.businessCategories}
                </span>
              </div>
              <div className="mt-3">
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-teal-800">
                  {cat.name}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs text-slate-500">{cat.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Popular Siliguri Localities */}
      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <h2 className="text-xl font-bold text-slate-900">Popular Siliguri Localities</h2>
          <p className="mt-1 text-sm text-slate-600">
            Jump straight to businesses mapped in key commercial &amp; residential hubs.
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            {data.siliguriLocalities.map((loc) => (
              <Link
                key={loc.id}
                href={`/search?city=siliguri&locality=${loc.slug}`}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-800 hover:border-teal-400 hover:bg-teal-50 hover:text-teal-900"
              >
                <MapPin className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                <span>{loc.name}</span>
                {loc._count.locations > 0 && (
                  <span className="rounded-full bg-white px-2 py-0.5 text-xs text-slate-500">
                    {loc._count.locations}
                  </span>
                )}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Businesses */}
      {data.featuredBusinesses.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-amber-700">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Promoted &amp; Verified
              </span>
              <h2 className="mt-1 text-2xl font-bold text-slate-900">Featured Siliguri Businesses</h2>
            </div>
            <Link
              href="/pricing"
              className="text-sm font-semibold text-teal-700 hover:text-teal-900"
            >
              Promote your business &rarr;
            </Link>
          </div>
          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {data.featuredBusinesses.map((biz) => (
              <BusinessCard key={biz.id} business={biz} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Added */}
      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Recently Added Listings</h2>
            <p className="mt-1 text-sm text-slate-600">
              Latest businesses published or imported in our Siliguri directory.
            </p>
          </div>
          <Link
            href="/search?sort=newest"
            className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-900"
          >
            Browse newest <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {data.recentBusinesses.map((biz) => (
            <BusinessCard key={biz.id} business={biz} />
          ))}
        </div>
      </section>

      {/* Owner Call-to-Action & Pricing Overview */}
      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="rounded-3xl bg-slate-900 p-8 text-white sm:p-10">
            <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300">
                  <Store className="h-3.5 w-3.5" aria-hidden="true" />
                  For Business Owners
                </span>
                <h2 className="mt-3 text-2xl font-bold sm:text-3xl">
                  Own a business in Siliguri? Get discovered by local customers.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">
                  List your shop, clinic, restaurant, or service for free, or search our existing
                  Siliguri database to claim and verify your profile, reply to reviews, and receive
                  WhatsApp &amp; enquiry leads.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href="/owner?tab=add"
                    className="rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-500"
                  >
                    Add New Business (Free)
                  </Link>
                  <Link
                    href="/search"
                    className="rounded-xl border border-slate-600 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800"
                  >
                    Find &amp; Claim Existing Listing
                  </Link>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                {Object.values(PLAN_TIERS).map((plan) => (
                  <div
                    key={plan.key}
                    className={`rounded-2xl border p-4 ${
                      plan.key === "FEATURED"
                        ? "border-amber-400/50 bg-amber-500/10"
                        : "border-slate-700 bg-slate-800/70"
                    }`}
                  >
                    <p className="text-xs font-semibold uppercase tracking-wide text-teal-300">
                      {plan.name}
                    </p>
                    <p className="mt-1 text-2xl font-extrabold text-white">
                      ₹{plan.priceInr.toLocaleString("en-IN")}
                    </p>
                    <p className="text-[11px] text-slate-400">{plan.period}</p>
                    <ul className="mt-3 space-y-1.5 text-xs text-slate-300">
                      {plan.features.slice(0, 3).map((feat) => (
                        <li key={feat} className="flex items-start gap-1.5">
                          <CheckCircle2
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-400"
                            aria-hidden="true"
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Expansion Roadmap */}
          <div className="mt-12">
            <div className="flex items-center gap-2 text-sm font-semibold text-teal-700">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              North Bengal Rollout Roadmap
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { stage: "Stage 1 (Live)", areas: "Siliguri City", active: true },
                { stage: "Stage 2 (Active Pilot)", areas: "Matigara, Bagdogra, Salugara, Naxalbari", active: true },
                { stage: "Stage 3 (Planned)", areas: "Darjeeling, Kurseong, Kalimpong", active: false },
                { stage: "Stage 4+ (Planned)", areas: "Jalpaiguri, Alipurduar, Cooch Behar & All India", active: false },
              ].map((item) => (
                <div
                  key={item.stage}
                  className={`rounded-xl border p-4 ${
                    item.active
                      ? "border-teal-200 bg-teal-50/50"
                      : "border-slate-200 bg-slate-50"
                  }`}
                >
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-700">
                    {item.stage}
                  </p>
                  <p className="mt-1 text-sm font-medium text-slate-900">{item.areas}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
