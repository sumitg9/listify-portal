import Link from "next/link";
import type { Metadata } from "next";
import { Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { BusinessCard } from "@/components/BusinessCard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Search Local Businesses",
  description: "Filter Siliguri local businesses by category, area, verification status, and keyword.",
};

interface SearchPageProps {
  searchParams: Promise<{
    q?: string;
    city?: string;
    category?: string;
    locality?: string;
    verified?: string;
    page?: string;
  }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const q = (params.q || "").trim();
  const citySlug = (params.city || "").trim();
  const categorySlug = (params.category || "").trim();
  const localitySlug = (params.locality || "").trim();
  const verifiedOnly = params.verified === "true";
  const page = Math.max(1, Number(params.page || "1") || 1);
  const pageSize = 18;

  const where = {
    listingStatus: "APPROVED",
    ...(verifiedOnly ? { verificationStatus: { in: ["VERIFIED", "CLAIMED"] } } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" as const } },
            { description: { contains: q, mode: "insensitive" as const } },
            { services: { some: { name: { contains: q, mode: "insensitive" as const } } } },
            { locations: { some: { addressLine: { contains: q, mode: "insensitive" as const } } } },
          ],
        }
      : {}),
    ...(categorySlug ? { categories: { some: { category: { slug: categorySlug } } } } : {}),
    ...(citySlug || localitySlug
      ? {
          locations: {
            some: {
              ...(citySlug ? { city: { slug: citySlug } } : {}),
              ...(localitySlug ? { locality: { slug: localitySlug } } : {}),
            },
          },
        }
      : {}),
  };

  const [cities, categories, localities, total, businesses] = await Promise.all([
    prisma.city.findMany({ where: { isActive: true }, orderBy: [{ launchStage: "asc" }, { name: "asc" }] }),
    prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.locality.findMany({
      where: citySlug ? { city: { slug: citySlug } } : undefined,
      orderBy: { name: "asc" },
      take: 100,
    }),
    prisma.business.count({ where }),
    prisma.business.findMany({
      where,
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: [{ isFeatured: "desc" }, { ratingAvg: "desc" }, { name: "asc" }],
      include: {
        categories: { include: { category: true, subcategory: true } },
        locations: { include: { city: true, locality: true } },
        contacts: { take: 1 },
      },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  function buildPageHref(nextPage: number) {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (citySlug) sp.set("city", citySlug);
    if (categorySlug) sp.set("category", categorySlug);
    if (localitySlug) sp.set("locality", localitySlug);
    if (verifiedOnly) sp.set("verified", "true");
    sp.set("page", String(nextPage));
    return `/search?${sp.toString()}`;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 id="main-content" tabIndex={-1} className="text-2xl font-bold text-slate-900 sm:text-3xl">
        Search local businesses
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        {total.toLocaleString()} matching {total === 1 ? "listing" : "listings"} found.
      </p>

      <search className="mt-6 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <form action="/search" method="GET" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="search-q" className="block text-xs font-semibold text-slate-700">
              Keyword or name
            </label>
            <input
              id="search-q"
              name="q"
              type="search"
              defaultValue={q}
              placeholder="Name, service, street..."
              className="form-control mt-1"
            />
          </div>

          <div>
            <label htmlFor="search-city" className="block text-xs font-semibold text-slate-700">
              City
            </label>
            <select id="search-city" name="city" defaultValue={citySlug} className="form-control mt-1">
              <option value="">All cities</option>
              {cities.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="search-category" className="block text-xs font-semibold text-slate-700">
              Category
            </label>
            <select
              id="search-category"
              name="category"
              defaultValue={categorySlug}
              className="form-control mt-1"
            >
              <option value="">All categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="search-locality" className="block text-xs font-semibold text-slate-700">
              Locality
            </label>
            <select
              id="search-locality"
              name="locality"
              defaultValue={localitySlug}
              className="form-control mt-1"
            >
              <option value="">All localities</option>
              {localities.map((loc) => (
                <option key={loc.id} value={loc.slug}>
                  {loc.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col justify-between gap-2">
            <div className="flex items-center gap-2 pt-1">
              <input
                id="search-verified"
                name="verified"
                type="checkbox"
                value="true"
                defaultChecked={verifiedOnly}
                className="h-5 w-5 accent-blue-700"
              />
              <label htmlFor="search-verified" className="text-sm font-medium text-slate-700">
                Verified / Claimed only
              </label>
            </div>
            <button
              type="submit"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>Apply filters</span>
            </button>
          </div>
        </form>
      </search>

      {businesses.length === 0 ? (
        <div className="mt-10 rounded-xl border border-slate-200 bg-white p-10 text-center">
          <h2 className="text-lg font-semibold text-slate-900">No businesses matched your filters</h2>
          <p className="mt-1 text-sm text-slate-600">
            Try clearing a filter, or add your business to the directory.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link
              href="/search"
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Reset filters
            </Link>
            <Link
              href="/owner/new"
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
            >
              Add a business
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {businesses.map((biz) => (
              <BusinessCard key={biz.id} business={biz} />
            ))}
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="Search results pagination"
              className="mt-10 flex items-center justify-between border-t border-slate-200 pt-6"
            >
              <p className="text-sm text-slate-600">
                Page {page} of {totalPages}
              </p>
              <div className="flex gap-2">
                {page > 1 && (
                  <Link
                    href={buildPageHref(page - 1)}
                    className="inline-flex min-h-10 items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
                  >
                    Previous
                  </Link>
                )}
                {page < totalPages && (
                  <Link
                    href={buildPageHref(page + 1)}
                    className="inline-flex min-h-10 items-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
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
