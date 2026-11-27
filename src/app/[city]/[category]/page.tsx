import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { BusinessCard } from "@/components/BusinessCard";
import { searchBusinesses } from "@/lib/directory-queries";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: {
  params: Promise<{ city: string; category: string }>;
}): Promise<Metadata> {
  const { city: citySlug, category: categorySlug } = await props.params;
  const [city, category] = await Promise.all([
    prisma.city.findUnique({ where: { slug: citySlug } }),
    prisma.category.findUnique({ where: { slug: categorySlug } }),
  ]);
  if (!city || !category) return {};

  const title = `${category.name} in ${city.name}`;
  const description = `Find verified ${category.name.toLowerCase()} in ${city.name}, ${city.state}. Compare phone numbers, addresses, WhatsApp contacts, and customer reviews.`;
  return {
    title,
    description,
    alternates: { canonical: `/${city.slug}/${category.slug}` },
  };
}

export default async function CityCategoryPage(props: {
  params: Promise<{ city: string; category: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { city: citySlug, category: categorySlug } = await props.params;
  const sp = await props.searchParams;
  const page = Math.max(1, Number(sp.page || "1") || 1);

  const [city, category] = await Promise.all([
    prisma.city.findUnique({ where: { slug: citySlug } }),
    prisma.category.findUnique({
      where: { slug: categorySlug },
      include: { subcategories: true },
    }),
  ]);
  if (!city || !category) {
    notFound();
  }

  const results = await searchBusinesses({
    citySlug: city.slug,
    categorySlug: category.slug,
    page,
    pageSize: 24,
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500">
        <Link href="/" className="hover:text-slate-800">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <Link href={`/search?city=${city.slug}`} className="hover:text-slate-800">
          {city.name}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="font-medium text-slate-900">{category.name}</span>
      </nav>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 tabIndex={-1} className="text-2xl font-bold text-slate-900 sm:text-3xl">
            {category.name} in {city.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {category.description} &middot; {results.total} listed businesses
          </p>
        </div>
        <Link
          href={`/search?city=${city.slug}&category=${category.slug}`}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Filter by Locality
        </Link>
      </div>

      {results.items.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <h2 className="text-lg font-bold text-slate-900">
            No {category.name.toLowerCase()} listed in {city.name} yet
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Be the first business owner in this category to list for free.
          </p>
          <Link
            href="/owner?tab=add"
            className="mt-4 inline-block rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
          >
            Add Your Business Free
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {results.items.map((biz) => (
            <BusinessCard key={biz.id} business={biz} />
          ))}
        </div>
      )}
    </div>
  );
}
