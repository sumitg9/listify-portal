import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { BusinessCard } from "@/components/BusinessCard";

export const dynamic = "force-dynamic";

interface LandingProps {
  params: Promise<{ city: string; category: string }>;
}

export async function generateMetadata({ params }: LandingProps): Promise<Metadata> {
  const { city: citySlug, category: categorySlug } = await params;
  const [city, category] = await Promise.all([
    prisma.city.findUnique({ where: { slug: citySlug } }),
    prisma.category.findUnique({ where: { slug: categorySlug } }),
  ]);
  if (!city || !category) return { title: "Directory Listing" };
  return {
    title: `${category.name} in ${city.name}`,
    description: `Find ${category.name.toLowerCase()} in ${city.name}, ${city.state}. Compare contact details, reviews, and locations.`,
  };
}

export default async function CityCategoryPage({ params }: LandingProps) {
  const { city: citySlug, category: categorySlug } = await params;
  const [city, category] = await Promise.all([
    prisma.city.findUnique({ where: { slug: citySlug } }),
    prisma.category.findUnique({
      where: { slug: categorySlug },
      include: { subcategories: { orderBy: { name: "asc" } } },
    }),
  ]);

  if (!city || !category) {
    notFound();
  }

  const businesses = await prisma.business.findMany({
    where: {
      listingStatus: "APPROVED",
      categories: { some: { categoryId: category.id } },
      locations: { some: { cityId: city.id } },
    },
    orderBy: [{ isFeatured: "desc" }, { ratingAvg: "desc" }, { name: "asc" }],
    take: 60,
    include: {
      categories: { include: { category: true, subcategory: true } },
      locations: { include: { city: true, locality: true } },
      contacts: { take: 1 },
    },
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <nav aria-label="Breadcrumb" className="text-sm text-slate-600">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link href="/" className="hover:text-blue-700 hover:underline">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href={`/search?city=${city.slug}`} className="hover:text-blue-700 hover:underline">
              {city.name}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="font-semibold text-slate-900" aria-current="page">
            {category.name}
          </li>
        </ol>
      </nav>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 id="main-content" tabIndex={-1} className="text-2xl font-bold text-slate-900 sm:text-3xl">
            {category.name} in {city.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Showing {businesses.length.toLocaleString()} listings in {city.name}, {city.state}.
          </p>
        </div>
        <Link
          href={`/search?city=${city.slug}&category=${category.slug}`}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          Filter by locality
        </Link>
      </div>

      {category.subcategories.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {category.subcategories.slice(0, 12).map((sub) => (
            <Link
              key={sub.id}
              href={`/search?city=${city.slug}&category=${category.slug}&q=${encodeURIComponent(sub.name)}`}
              className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:border-blue-400 hover:text-blue-700"
            >
              {sub.name}
            </Link>
          ))}
        </div>
      )}

      {businesses.length === 0 ? (
        <div className="mt-8 rounded-xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-slate-700">
            No {category.name.toLowerCase()} are published in {city.name} yet.
          </p>
          <Link
            href="/owner/new"
            className="mt-4 inline-flex rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white"
          >
            Add the first listing
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {businesses.map((biz) => (
            <BusinessCard key={biz.id} business={biz} />
          ))}
        </div>
      )}
    </div>
  );
}
