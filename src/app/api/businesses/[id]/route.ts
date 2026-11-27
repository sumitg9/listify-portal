import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { normalizePhone } from "@/lib/slug";

const updateBusinessSchema = z.object({
  name: z.string().trim().min(2).optional(),
  description: z.string().trim().min(5).optional(),
  addressLine: z.string().trim().optional(),
  postcode: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  whatsapp: z.string().trim().optional(),
  email: z.string().trim().email().optional().or(z.literal("")),
  website: z.string().trim().url().optional().or(z.literal("")),
  openingHours: z.string().trim().optional(),
  photoUrl: z.string().trim().url().optional().or(z.literal("")),
  services: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        priceLabel: z.string().trim().optional(),
      })
    )
    .optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await context.params;

    const ownership = await prisma.businessOwner.findFirst({
      where: { businessId: id, userId: user.id, claimStatus: "APPROVED" },
    });
    if (!ownership && user.role !== "ADMIN") {
      return NextResponse.json({ error: "You do not have permission to edit this business" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = updateBusinessSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    await prisma.business.update({
      where: { id },
      data: {
        name: data.name,
        description: data.description,
      },
    });

    if (data.addressLine !== undefined || data.postcode !== undefined) {
      const existingLoc = await prisma.businessLocation.findFirst({ where: { businessId: id } });
      if (existingLoc) {
        await prisma.businessLocation.update({
          where: { id: existingLoc.id },
          data: {
            addressLine: data.addressLine ?? existingLoc.addressLine,
            postcode: data.postcode ?? existingLoc.postcode,
          },
        });
      }
    }

    if (
      data.phone !== undefined ||
      data.whatsapp !== undefined ||
      data.email !== undefined ||
      data.website !== undefined
    ) {
      const existingContact = await prisma.businessContact.findFirst({ where: { businessId: id } });
      const contactData = {
        phone: data.phone !== undefined ? normalizePhone(data.phone) || null : existingContact?.phone,
        whatsapp: data.whatsapp !== undefined ? normalizePhone(data.whatsapp) || null : existingContact?.whatsapp,
        email: data.email !== undefined ? data.email || null : existingContact?.email,
        website: data.website !== undefined ? data.website || null : existingContact?.website,
      };
      if (existingContact) {
        await prisma.businessContact.update({ where: { id: existingContact.id }, data: contactData });
      } else {
        await prisma.businessContact.create({ data: { businessId: id, ...contactData, isPrimary: true } });
      }
    }

    if (data.openingHours !== undefined) {
      await prisma.businessHour.deleteMany({ where: { businessId: id } });
      if (data.openingHours) {
        await prisma.businessHour.create({
          data: { businessId: id, dayOfWeek: "ALL", rawText: data.openingHours },
        });
      }
    }

    if (data.photoUrl) {
      await prisma.businessPhoto.create({
        data: { businessId: id, url: data.photoUrl, kind: "GALLERY" },
      });
    }

    if (data.services !== undefined) {
      await prisma.businessService.deleteMany({ where: { businessId: id } });
      if (data.services.length > 0) {
        await prisma.businessService.createMany({
          data: data.services.map((s) => ({
            businessId: id,
            name: s.name,
            priceLabel: s.priceLabel || null,
          })),
        });
      }
    }

    const updated = await prisma.business.findUnique({ where: { id } });
    return NextResponse.json({ business: updated });
  } catch (error) {
    console.error("Update business error:", error);
    return NextResponse.json({ error: "Failed to update business" }, { status: 500 });
  }
}
