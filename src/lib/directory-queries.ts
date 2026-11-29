import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

export interface SearchFilters {
  q?: string;
  citySlug?: string;
  localitySlug?: string;
  categorySlug?: string;
  verifiedOnly?: boolean;
  hasPhone?: boolean;
  sort?: "featured" | "rating" | "newest" | "name";
  page?: number;
  pageSize?: number;
}

export const BUSINESS_CARD_INCLUDE = {
  categories: {
    include: {
      category: true,
      subcategory: true,
    },
    orderBy: { isPrimary: "desc" as const },
  },
  locations: {
    include: {
      city: true,
      locality: true,
    },
    orderBy: { isPrimary: "desc" as const },
  },
  contacts: {
    orderBy: { isPrimary: "desc" as const },
  },
  hours: true,
  photos: {
    orderBy: { sortOrder: "asc" as const },
  },
  dataSources: {
    select: {
      sourceName: true,
      sourceUrl: true,
      usagePermission: true,
    },
  },
} satisfies Prisma.BusinessInclude;

export function ciContains(value: string): { contains: string } {
  const isPostgres = (process.env.DATABASE_URL || "").startsWith("postgres");
  return isPostgres
    ? ({ contains: value, mode: "insensitive" } as unknown as { contains: string })
    : { contains: value };
}

export async function recalculateBusinessRating(businessId: string) {
  const agg = await prisma.review.aggregate({
    where: { businessId, status: "PUBLISHED" },
    _avg: { rating: true },
    _count: { id: true },
  });
  await prisma.business.update({
    where: { id: businessId },
    data: {
      ratingAvg: Number((agg._avg.rating || 0).toFixed(2)),
      reviewCount: agg._count.id,
    },
  });
}

export async function searchBusinesses(filters: SearchFilters) {
  const page = Math.max(1, filters.page || 1);
  const pageSize = Math.min(48, Math.max(1, filters.pageSize || 24));
  const skip = (page - 1) * pageSize;

  const andClauses: Prisma.BusinessWhereInput[] = [
    { listingStatus: "APPROVED" },
  ];

  const q = filters.q?.trim();
  if (q) {
    andClauses.push({
      OR: [
        { name: ciContains(q) },
        { description: ciContains(q) },
        {
          categories: {
            some: {
              OR: [
                { category: { name: ciContains(q) } },
                { subcategory: { name: ciContains(q) } },
              ],
            },
          },
        },
        {
          locations: {
            some: {
              OR: [
                { addressLine: ciContains(q) },
                { locality: { name: ciContains(q) } },
                { city: { name: ciContains(q) } },
              ],
            },
          },
        },
        {
          services: {
            some: { name: ciContains(q) },
          },
        },
      ],
    });
  }

  if (filters.citySlug && filters.citySlug !== "all") {
    andClauses.push({
      locations: {
        some: { city: { slug: filters.citySlug } },
      },
    });
  }

  if (filters.localitySlug && filters.localitySlug !== "all") {
    andClauses.push({
      locations: {
        some: { locality: { slug: filters.localitySlug } },
      },
    });
  }

  if (filters.categorySlug && filters.categorySlug !== "all") {
    andClauses.push({
      categories: {
        some: { category: { slug: filters.categorySlug } },
      },
    });
  }

  if (filters.verifiedOnly) {
    andClauses.push({
      verificationStatus: { in: ["VERIFIED", "CLAIMED"] },
    });
  }

  if (filters.hasPhone) {
    andClauses.push({
      contacts: {
        some: {
          phone: { not: null },
        },
      },
    });
  }

  const where: Prisma.BusinessWhereInput = { AND: andClauses };

  let orderBy: Prisma.BusinessOrderByWithRelationInput[];
  switch (filters.sort) {
    case "rating":
      orderBy = [{ isFeatured: "desc" }, { ratingAvg: "desc" }, { reviewCount: "desc" }, { name: "asc" }];
      break;
    case "newest":
      orderBy = [{ createdAt: "desc" }];
      break;
    case "name":
      orderBy = [{ name: "asc" }];
      break;
    case "featured":
    default:
      orderBy = [
        { isFeatured: "desc" },
        { planTier: "desc" },
        { verificationStatus: "desc" },
        { ratingAvg: "desc" },
        { name: "asc" },
      ];
      break;
  }

  const [total, items] = await Promise.all([
    prisma.business.count({ where }),
    prisma.business.findMany({
      where,
      include: BUSINESS_CARD_INCLUDE,
      orderBy,
      skip,
      take: pageSize,
    }),
  ]);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getHomeDirectoryData() {
  const [
    totalApproved,
    totalVerified,
    totalWithPhone,
    categories,
    cities,
    siliguriLocalities,
    featuredBusinesses,
    recentBusinesses,
  ] = await Promise.all([
    prisma.business.count({ where: { listingStatus: "APPROVED" } }),
    prisma.business.count({
      where: {
        listingStatus: "APPROVED",
        verificationStatus: { in: ["VERIFIED", "CLAIMED"] },
      },
    }),
    prisma.business.count({
      where: {
        listingStatus: "APPROVED",
        contacts: { some: { phone: { not: null } } },
      },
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
    prisma.city.findMany({
      orderBy: [{ launchStage: "asc" }, { name: "asc" }],
    }),
    prisma.locality.findMany({
      where: { city: { slug: "siliguri" } },
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: {
            locations: {
              where: { business: { listingStatus: "APPROVED" } },
            },
          },
        },
      },
    }),
    prisma.business.findMany({
      where: { listingStatus: "APPROVED", isFeatured: true },
      include: BUSINESS_CARD_INCLUDE,
      orderBy: [{ ratingAvg: "desc" }, { updatedAt: "desc" }],
      take: 6,
    }),
    prisma.business.findMany({
      where: { listingStatus: "APPROVED" },
      include: BUSINESS_CARD_INCLUDE,
      orderBy: [{ createdAt: "desc" }],
      take: 6,
    }),
  ]);

  return {
    stats: {
      totalApproved,
      totalVerified,
      totalWithPhone,
      totalCategories: categories.length,
    },
    categories,
    cities,
    siliguriLocalities: siliguriLocalities
      .filter((l) => l._count.locations > 0 || l.pincode)
      .sort((a, b) => b._count.locations - a._count.locations)
      .slice(0, 12),
    featuredBusinesses,
    recentBusinesses,
  };
}

export async function getBusinessBySlug(slug: string) {
  return prisma.business.findUnique({
    where: { slug },
    include: {
      ...BUSINESS_CARD_INCLUDE,
      services: true,
      products: true,
      reviews: {
        where: { status: "PUBLISHED" },
        orderBy: { createdAt: "desc" },
      },
      owners: {
        where: { claimStatus: "APPROVED" },
        include: {
          user: { select: { id: true, name: true } },
        },
      },
    },
  });
}
