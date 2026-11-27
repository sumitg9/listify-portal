import Link from "next/link";
import { Filter, Search } from "lucide-react";
import { BusinessCard } from "@/components/BusinessCard";
import { searchBusinesses } from "@/lib/directory-queries";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Search Local Businesses in Siliguri",
  description:
    "Search and filter verified local businesses, shops, doctors, restaurants, and service providers in Siliguri.",
};

export default async function SearchPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await props.searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const citySlug = typeof sp.city === "string" ? sp.city : "siliguri";
  const localitySlug = typeof sp.locality === "string" ? sp.locality : "all";
  const categorySlug = typeof sp.category === "string" ? sp.category : "all";
  const verifiedOnly = sp.verified === "true";
  const hasPhone = sp.hasPhone === "true";
  const sort =
    typeof sp.sort === "string" &&
    ["featured", "rating", "newest", "name"].includes(sp.sort)
      ? (sp.sort as "featured" | "rating" | "newest" | "name")
      : "featured";
  const page = Math.max(1, Number(typeof sp.page === "string" ? sp.page : "1") || 1);

  const [results, cities, categories, localities] = await Promise.all([
    searchBusinesses({
      q,
      citySlug,
      localitySlug,
      categorySlug,
      verifiedOnly,
      hasPhone,
      sort,
      page,
      pageSize: 24,
    }),
    prisma.city.findMany({ orderBy: [{ launchStage: "asc" }, { name: "asc" }] }),
    prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.locality.findMany({
      where: citySlug !== "all" ? { city: { slug: citySlug } } : undefined,
      orderBy: { name: "asc" },
    }),
  ]);

  function buildPageHref(targetPage: number) {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (citySlug) params.set("city", citySlug);
    if (localitySlug && localitySlug !== "all") params.set("locality", localitySlug);
    if (categorySlug && categorySlug !== "all") params.set("category", categorySlug);
    if (verifiedOnly) params.set("verified", "true");
    if (hasPhone) params.set("hasPhone", "true");
    if (sort !== "featured") params.set("sort", sort);
    params.set("page", String(targetPage));
    return `/search?${params.toString()}`;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 id="search-heading" tabIndex={-1} className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Explore Local Businesses
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Showing {results.total.toLocaleString()} approved listings
            {q ? ` matching "${q}"` : ""}.
          </p>
        </div>
        <Link
          href="/owner?tab=add"
          className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
        >
          + Add Missing Business
        </Link>
      </div>

      <search className="mt-6">
        <form
          method="GET"
          action="/search"
          aria-labelledby="search-heading"
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label htmlFor="filter-q" className="block text-xs font-semibold text-slate-600">
                Keyword / Business / Service
              </label>
              <input
                id="filter-q"
                name="q"
                type="search"
                defaultValue={q}
                placeholder="Name, service, street..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="filter-city" className="block text-xs font-semibold text-slate-600">
                City
              </label>
              <select
                id="filter-city"
                name="city"
                defaultValue={citySlug}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="all">All Cities</option>
                {cities.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-locality" className="block text-xs font-semibold text-slate-600">
                Locality
              </label>
              <select
                id="filter-locality"
                name="locality"
                defaultValue={localitySlug}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="all">All Localities</option>
                {localities.map((l) => (
                  <option key={l.id} value={l.slug}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-category" className="block text-xs font-semibold text-slate-600">
                Category
              </label>
              <select
                id="filter-category"
                name="category"
                defaultValue={categorySlug}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="all">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-sort" className="block text-xs font-semibold text-slate-600">
                Sort By
              </label>
              <select
                id="filter-sort"
                name="sort"
                defaultValue={sort}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="featured">Featured &amp; Verified First</option>
                <option value="rating">Highest Rated</option>
                <option value="newest">Recently Added</option>
                <option value="name">Name (A–Z)</option>
              </select>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-3">
            <div className="flex flex-wrap items-center gap-5 text-sm text-slate-700">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  name="verified"
                  value="true"
                  defaultChecked={verifiedOnly}
                  className="h-4 w-4 rounded border-slate-300 text-teal-700"
                />
                Verified / Claimed only
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  name="hasPhone"
                  value="true"
                  defaultChecked={hasPhone}
                  className="h-4 w-4 rounded border-slate-300 text-teal-700"
                />
                With phone number
              </label>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href="/search"
                className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Reset
              </Link>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
              >
                <Filter className="h-4 w-4" aria-hidden="true" />
                Apply Filters
              </button>
            </div>
          </div>
        </form>
      </search>

      {results.items.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Search className="mx-auto h-10 w-10 text-slate-300" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">No matching businesses found</h2>
          <p className="mt-1 text-sm text-slate-600">
            Try clearing some filters, or add this business to our directory for free.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link
              href="/search"
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Clear Filters
            </Link>
            <Link
              href="/owner?tab=add"
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
            >
              List Business Free
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {results.items.map((biz) => (
              <BusinessCard key={biz.id} business={biz} />
            ))}
          </div>

          {results.totalPages > 1 && (
            <nav
              aria-label="Search results pagination"
              className="mt-8 flex items-center justify-between border-t border-slate-200 pt-5"
            >
              <p className="text-sm text-slate-600">
                Page {results.page} of {results.totalPages}
              </p>
              <div className="flex gap-2">
                {results.page > 1 && (
                  <Link
                    href={buildPageHref(results.page - 1)}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Previous
                  </Link>
                )}
                {results.page < results.totalPages && (
                  <Link
                    href={buildPageHref(results.page + 1)}
                    className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
                  >
                    Next
                  </Link>
                )}
              </div>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
