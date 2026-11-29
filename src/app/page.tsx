import Link from "next/link";
import { Search, ShieldCheck, Store, TrendingUp } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { BusinessCard } from "@/components/BusinessCard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [cities, categories, recentBusinesses, totalApproved, localities] =
    await Promise.all([
      prisma.city.findMany({
        where: { isActive: true },
        orderBy: [{ launchStage: "asc" }, { name: "asc" }],
      }),
      prisma.category.findMany({
        orderBy: { sortOrder: "asc" },
        include: {
          _count: {
            select: {
              businessCategories: {
                where: { business: { listingStatus: "APPROVED" } },
              },
            },
          },
        },
      }),
      prisma.business.findMany({
        where: { listingStatus: "APPROVED" },
        take: 6,
        orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
        include: {
          categories: { include: { category: true, subcategory: true } },
          locations: { include: { city: true, locality: true } },
          contacts: { take: 1 },
        },
      }),
      prisma.business.count({ where: { listingStatus: "APPROVED" } }),
      prisma.locality.findMany({
        take: 10,
        orderBy: { locations: { _count: "desc" } },
        include: {
          city: true,
          _count: { select: { locations: true } },
        },
      }),
    ]);

  return (
    <div>
      {/* Hero & Location Search */}
      <section className="border-b border-slate-200 bg-gradient-to-br from-blue-950 via-slate-900 to-slate-800 px-4 py-14 text-white sm:px-6 sm:py-20">
        <div className="mx-auto max-w-5xl text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/15 px-3.5 py-1 text-xs font-semibold uppercase tracking-wide text-blue-200">
            <Store className="h-3.5 w-3.5" aria-hidden="true" />
            Launching in Siliguri &bull; {totalApproved.toLocaleString()} Local Listings Live
          </p>

          <h1
            id="main-content"
            tabIndex={-1}
            className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl"
          >
            Find trusted local businesses in Siliguri &amp; beyond
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-slate-200 sm:text-lg">
            Discover restaurants, doctors, clinics, plumbers, coaching centres, shops, and
            service providers—or list and claim your own business in minutes.
          </p>

          <search className="mx-auto mt-8 max-w-3xl rounded-2xl bg-white p-3 text-left text-slate-900 shadow-2xl">
            <form action="/search" method="GET" className="grid gap-3 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <label htmlFor="home-q" className="block text-xs font-semibold text-slate-700">
                  Business, service, or keyword
                </label>
                <input
                  id="home-q"
                  name="q"
                  type="search"
                  placeholder="e.g., dentist, bakery, Sevoke Road..."
                  enterKeyHint="search"
                  className="form-control mt-1"
                />
              </div>

              <div className="sm:col-span-4">
                <label htmlFor="home-city" className="block text-xs font-semibold text-slate-700">
                  Location
                </label>
                <select id="home-city" name="city" defaultValue="siliguri" className="form-control mt-1">
                  <option value="">All locations</option>
                  {cities.map((city) => (
                    <option key={city.id} value={city.slug}>
                      {city.name}, {city.state}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end sm:col-span-3">
                <button
                  type="submit"
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-800"
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
                  <span>Search</span>
                </button>
              </div>
            </form>
          </search>

          {localities.length > 0 && (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs">
              <span className="text-slate-300">Popular areas:</span>
              {localities.slice(0, 6).map((loc) => (
                <Link
                  key={loc.id}
                  href={`/search?city=${loc.city.slug}&locality=${loc.slug}`}
                  className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-slate-100 hover:bg-white/20"
                >
                  {loc.name}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Categories Grid */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Browse by category</h2>
            <p className="mt-1 text-sm text-slate-600">
              Explore every business sector across Siliguri.
            </p>
          </div>
          <Link href="/search" className="text-sm font-semibold text-blue-700 hover:underline">
            View all listings &rarr;
          </Link>
        </div>

        <ul className="mt-6 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {categories.map((cat) => (
            <li key={cat.id}>
              <Link
                href={`/siliguri/${cat.slug}`}
                className="flex h-full items-center justify-between rounded-xl border border-slate-200 bg-white p-4 transition hover:border-blue-400 hover:shadow-sm"
              >
                <div>
                  <span className="block font-semibold text-slate-900">{cat.name}</span>
                  <span className="mt-0.5 block text-xs text-slate-500">
                    {cat._count.businessCategories.toLocaleString()} listings
                  </span>
                </div>
                <span className="text-sm font-bold text-blue-700" aria-hidden="true">
                  &rarr;
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Featured & Recently Added */}
      <section className="border-t border-slate-200 bg-slate-50 px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">
                Featured &amp; recently added in Siliguri
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Includes OpenStreetMap community records and owner-submitted listings.
              </p>
            </div>
            <Link href="/search" className="text-sm font-semibold text-blue-700 hover:underline">
              Explore directory &rarr;
            </Link>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {recentBusinesses.map((biz) => (
              <BusinessCard key={biz.id} business={biz} />
            ))}
          </div>
        </div>
      </section>

      {/* Owner Callout & Plans */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-8 rounded-2xl border border-blue-200 bg-blue-50/70 p-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <h2 className="text-2xl font-bold text-slate-900">
              Own a shop, clinic, or service in Siliguri?
            </h2>
            <p className="mt-2 text-slate-700">
              Add a new business listing for free or claim an existing OpenStreetMap listing to
              update your phone, WhatsApp, opening hours, photos, and reply to customer reviews.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/owner/new"
                className="inline-flex min-h-11 items-center rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
              >
                Add New Business (Free)
              </Link>
              <Link
                href="/search"
                className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Find &amp; Claim Your Listing
              </Link>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:col-span-5">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <ShieldCheck className="h-4 w-4 text-blue-700" aria-hidden="true" />
                Free &amp; Premium (₹999/yr)
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Basic listing free forever. Upgrade for verified badge, WhatsApp &amp; enquiry inbox.
              </p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-white p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <TrendingUp className="h-4 w-4 text-amber-600" aria-hidden="true" />
                Featured (₹2,499/yr)
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Priority category placement, promotional offers, and analytics insights.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
