import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  const [cities, categories, businesses] = await Promise.all([
    prisma.city.findMany({ where: { isActive: true }, select: { slug: true } }),
    prisma.category.findMany({ select: { slug: true } }),
    prisma.business.findMany({
      where: { listingStatus: "APPROVED" },
      select: { slug: true, updatedAt: true },
      orderBy: [{ isFeatured: "desc" }, { updatedAt: "desc" }],
      take: 2000,
    }),
  ]);

  const routes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, changeFrequency: "daily", priority: 1.0 },
    { url: `${baseUrl}/search`, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/pricing`, changeFrequency: "monthly", priority: 0.7 },
  ];

  for (const city of cities) {
    for (const cat of categories) {
      routes.push({
        url: `${baseUrl}/${city.slug}/${cat.slug}`,
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
  }

  for (const biz of businesses) {
    routes.push({
      url: `${baseUrl}/business/${biz.slug}`,
      lastModified: biz.updatedAt,
      changeFrequency: "weekly",
      priority: 0.7,
    });
  }

  return routes;
}
