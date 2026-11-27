import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { searchBusinesses } from "@/lib/directory-queries";
import { prisma } from "@/lib/prisma";
import { normalizePhone, slugify } from "@/lib/slug";

const createBusinessSchema = z.object({
  name: z.string().trim().min(2, "Business name must be at least 2 characters"),
  categoryId: z.string().min(1, "Select a category"),
  cityId: z.string().min(1, "Select a city"),
  localityName: z.string().trim().optional(),
  addressLine: z.string().trim().min(3, "Address is required"),
  postcode: z.string().trim().optional(),
  phone: z.string().trim().min(6, "Phone number is required"),
  whatsapp: z.string().trim().optional(),
  email: z.string().trim().email("Valid email required").optional().or(z.literal("")),
  website: z.string().trim().url("Valid website URL required (include https://)").optional().or(z.literal("")),
  description: z.string().trim().min(10, "Description must be at least 10 characters"),
  openingHours: z.string().trim().optional(),
  services: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        priceLabel: z.string().trim().optional(),
      })
    )
    .optional(),
});

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const result = await searchBusinesses({
    q: searchParams.get("q") || undefined,
    citySlug: searchParams.get("city") || undefined,
    localitySlug: searchParams.get("locality") || undefined,
    categorySlug: searchParams.get("category") || undefined,
    verifiedOnly: searchParams.get("verified") === "true",
    hasPhone: searchParams.get("hasPhone") === "true",
    sort: (searchParams.get("sort") as "featured" | "rating" | "newest" | "name") || "featured",
    page: Number(searchParams.get("page") || "1"),
    pageSize: Number(searchParams.get("pageSize") || "24"),
  });
  return NextResponse.json(result);
}

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in to list a business." }, { status: 401 });
    }

    const body = await request.json();
    const parsed = createBusinessSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid business details" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const city = await prisma.city.findUnique({ where: { id: data.cityId } });
    if (!city) {
      return NextResponse.json({ error: "Selected city not found" }, { status: 400 });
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

    const baseSlug = slugify(`${data.name}-${city.slug}`, "business");
    let slug = baseSlug;
    let counter = 2;
    while (await prisma.business.findUnique({ where: { slug }, select: { id: true } })) {
      slug = `${baseSlug}-${counter++}`;
    }

    const isAdmin = user.role === "ADMIN";
    const business = await prisma.business.create({
      data: {
        name: data.name,
        slug,
        description: data.description,
        listingStatus: isAdmin ? "APPROVED" : "PENDING",
        verificationStatus: "CLAIMED",
        planTier: "FREE",
        sourceAttribution: "Direct Owner Submission",
        publishedAt: isAdmin ? new Date() : null,
        categories: {
          create: [{ categoryId: data.categoryId, isPrimary: true }],
        },
        locations: {
          create: [
            {
              cityId: city.id,
              localityId,
              addressLine: data.addressLine,
              postcode: data.postcode || null,
              isPrimary: true,
            },
          ],
        },
        contacts: {
          create: [
            {
              phone: normalizePhone(data.phone),
              whatsapp: normalizePhone(data.whatsapp || data.phone),
              email: data.email || null,
              website: data.website || null,
              isPrimary: true,
            },
          ],
        },
        hours: data.openingHours
          ? { create: [{ dayOfWeek: "ALL", rawText: data.openingHours }] }
          : undefined,
        services:
          data.services && data.services.length > 0
            ? { create: data.services.map((s) => ({ name: s.name, priceLabel: s.priceLabel || null })) }
            : undefined,
        owners: {
          create: [
            {
              userId: user.id,
              role: "OWNER",
              claimStatus: "APPROVED",
              proofContact: normalizePhone(data.phone),
              reviewedAt: new Date(),
            },
          ],
        },
        dataSources: {
          create: [
            {
              sourceName: "OwnerSubmission",
              usagePermission: "OwnerSubmitted",
            },
          ],
        },
      },
    });

    if (user.role === "CUSTOMER") {
      await prisma.user.update({ where: { id: user.id }, data: { role: "OWNER" } });
    }

    return NextResponse.json({ business }, { status: 201 });
  } catch (error) {
    console.error("Create business error:", error);
    return NextResponse.json({ error: "Failed to submit business listing" }, { status: 500 });
  }
}
