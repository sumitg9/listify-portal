import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { normalizePhone, slugify } from "@/lib/slug";
import { businessInputSchema } from "@/lib/validators";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    }
    const { id } = await context.params;
    const ownership = await prisma.businessOwner.findFirst({
      where: { businessId: id, userId: user.id, claimStatus: "APPROVED" },
    });
    if (!ownership && user.role !== "ADMIN") {
      return NextResponse.json({ error: "You do not have permission to edit this business." }, { status: 403 });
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
      return NextResponse.json({ error: "City not found." }, { status: 400 });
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
        where: { categoryId_slug: { categoryId: data.categoryId, slug: subSlug } },
        update: {},
        create: {
          categoryId: data.categoryId,
          name: data.subcategoryName,
          slug: subSlug,
        },
      });
      subcategoryId = sub.id;
    }

    const servicesList = (data.servicesText || "")
      .split(/\r?\n|,/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 20);

    const updated = await prisma.$transaction(async (tx) => {
      const business = await tx.business.update({
        where: { id },
        data: {
          name: data.name,
          description: data.description || null,
        },
      });

      await tx.businessCategory.deleteMany({ where: { businessId: id } });
      await tx.businessCategory.create({
        data: {
          businessId: id,
          categoryId: data.categoryId,
          subcategoryId,
          isPrimary: true,
        },
      });

      await tx.businessLocation.deleteMany({ where: { businessId: id } });
      await tx.businessLocation.create({
        data: {
          businessId: id,
          cityId: city.id,
          localityId,
          addressLine: data.addressLine || null,
          postcode: data.postcode || null,
          latitude: data.latitude ?? null,
          longitude: data.longitude ?? null,
          isPrimary: true,
        },
      });

      await tx.businessContact.deleteMany({ where: { businessId: id } });
      await tx.businessContact.create({
        data: {
          businessId: id,
          phone: normalizePhone(data.phone),
          whatsapp: normalizePhone(data.whatsapp || data.phone),
          email: data.email || null,
          website: data.website || null,
          isPrimary: true,
        },
      });

      await tx.businessHour.deleteMany({ where: { businessId: id } });
      if (data.openingHours) {
        await tx.businessHour.create({
          data: {
            businessId: id,
            dayOfWeek: "ALL",
            rawText: data.openingHours,
          },
        });
      }

      await tx.businessService.deleteMany({ where: { businessId: id } });
      if (servicesList.length) {
        await tx.businessService.createMany({
          data: servicesList.map((name) => ({ businessId: id, name })),
        });
      }

      await tx.businessPhoto.deleteMany({ where: { businessId: id, kind: "LOGO" } });
      if (data.logoUrl) {
        await tx.businessPhoto.create({
          data: {
            businessId: id,
            url: data.logoUrl,
            kind: "LOGO",
            caption: `${data.name} logo`,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "UPDATE_BUSINESS",
          targetType: "Business",
          targetId: id,
          detailsJson: JSON.stringify({ name: data.name }),
        },
      });

      return business;
    });

    return NextResponse.json({ business: updated });
  } catch (err) {
    console.error("Update business error:", err);
    return NextResponse.json({ error: "Failed to update business." }, { status: 500 });
  }
}
