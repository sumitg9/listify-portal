import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { makeUniqueBusinessSlug, normalizePhone, slugify } from "@/lib/slug";
import { businessInputSchema } from "@/lib/validators";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();
  const citySlug = (searchParams.get("city") || "").trim();
  const categorySlug = (searchParams.get("category") || "").trim();
  const localitySlug = (searchParams.get("locality") || "").trim();
  const verifiedOnly = searchParams.get("verified") === "true";
  const page = Math.max(1, Number(searchParams.get("page") || "1"));
  const pageSize = Math.min(48, Math.max(1, Number(searchParams.get("limit") || "24")));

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
    ...(categorySlug
      ? {
          categories: {
            some: { category: { slug: categorySlug } },
          },
        }
      : {}),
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

  const [total, items] = await Promise.all([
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

  return NextResponse.json({ total, page, pageSize, items });
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in to submit a business." }, { status: 401 });
    }

    const body = await request.json();
    const parsed = businessInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid business details." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const city = await prisma.city.findUnique({ where: { id: data.cityId } });
    if (!city) {
      return NextResponse.json({ error: "Selected city was not found." }, { status: 400 });
    }
    const category = await prisma.category.findUnique({ where: { id: data.categoryId } });
    if (!category) {
      return NextResponse.json({ error: "Selected category was not found." }, { status: 400 });
    }

    let localityId: string | null = null;
    if (data.localityName) {
      const locSlug = slugify(data.localityName);
      const loc = await prisma.locality.upsert({
        where: { cityId_slug: { cityId: city.id, slug: locSlug } },
        update: {},
        create: {
          cityId: city.id,
          name: data.localityName,
          slug: locSlug,
          pincode: data.postcode || null,
        },
      });
      localityId = loc.id;
    }

    let subcategoryId: string | null = null;
    if (data.subcategoryName) {
      const subSlug = slugify(data.subcategoryName);
      const sub = await prisma.subcategory.upsert({
        where: { categoryId_slug: { categoryId: category.id, slug: subSlug } },
        update: {},
        create: {
          categoryId: category.id,
          name: data.subcategoryName,
          slug: subSlug,
        },
      });
      subcategoryId = sub.id;
    }

    const slug = await makeUniqueBusinessSlug(data.name, city.name, prisma);
    const isAdmin = user.role === "ADMIN";
    const servicesList = (data.servicesText || "")
      .split(/\r?\n|,/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 20);

    const created = await prisma.$transaction(async (tx) => {
      if (user.role === "CUSTOMER") {
        await tx.user.update({ where: { id: user.id }, data: { role: "OWNER" } });
      }

      const business = await tx.business.create({
        data: {
          name: data.name,
          slug,
          description: data.description || null,
          listingStatus: isAdmin ? "APPROVED" : "PENDING",
          verificationStatus: isAdmin ? "VERIFIED" : "CLAIMED",
          planTier: "FREE",
          sourceAttribution: "Owner submitted",
          publishedAt: isAdmin ? new Date() : null,
          categories: {
            create: {
              categoryId: category.id,
              subcategoryId,
              isPrimary: true,
            },
          },
          locations: {
            create: {
              cityId: city.id,
              localityId,
              addressLine: data.addressLine || null,
              postcode: data.postcode || null,
              latitude: data.latitude ?? null,
              longitude: data.longitude ?? null,
              isPrimary: true,
            },
          },
          contacts: {
            create: {
              phone: normalizePhone(data.phone),
              whatsapp: normalizePhone(data.whatsapp || data.phone),
              email: data.email || null,
              website: data.website || null,
              isPrimary: true,
            },
          },
          hours: data.openingHours
            ? {
                create: {
                  dayOfWeek: "ALL",
                  rawText: data.openingHours,
                },
              }
            : undefined,
          photos: data.logoUrl
            ? {
                create: {
                  url: data.logoUrl,
                  kind: "LOGO",
                  caption: `${data.name} logo`,
                },
              }
            : undefined,
          services: servicesList.length
            ? {
                create: servicesList.map((name) => ({ name })),
              }
            : undefined,
          owners: {
            create: {
              userId: user.id,
              role: "OWNER",
              claimStatus: "APPROVED",
              verificationNotes: "Submitted by listing creator",
              reviewedAt: new Date(),
            },
          },
          dataSources: {
            create: {
              sourceName: "OwnerSubmission",
              collectedAt: new Date(),
              usagePermission: "OwnerSubmitted",
            },
          },
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "CREATE_BUSINESS",
          targetType: "Business",
          targetId: business.id,
          detailsJson: JSON.stringify({ name: business.name, status: business.listingStatus }),
        },
      });

      return business;
    });

    return NextResponse.json({ business: created }, { status: 201 });
  } catch (err) {
    console.error("Create business error:", err);
    return NextResponse.json({ error: "Failed to create business." }, { status: 500 });
  }
}
