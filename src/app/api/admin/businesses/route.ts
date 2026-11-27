import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const adminBizSchema = z.object({
  businessId: z.string().min(1),
  listingStatus: z.enum(["PENDING", "APPROVED", "REJECTED", "SUSPENDED"]).optional(),
  verificationStatus: z.enum(["IMPORTED", "VERIFIED", "CLAIMED"]).optional(),
  isFeatured: z.boolean().optional(),
  planTier: z.enum(["FREE", "PREMIUM", "FEATURED"]).optional(),
});

export async function PATCH(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = adminBizSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update request" }, { status: 400 });
    }

    const { businessId, ...updates } = parsed.data;
    const updated = await prisma.business.update({
      where: { id: businessId },
      data: {
        ...updates,
        publishedAt: updates.listingStatus === "APPROVED" ? new Date() : undefined,
      },
    });

    await prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: "ADMIN_UPDATE_BUSINESS",
        targetType: "Business",
        targetId: businessId,
        detailsJson: JSON.stringify(updates),
      },
    });

    return NextResponse.json({ business: updated });
  } catch (error) {
    console.error("Admin business update error:", error);
    return NextResponse.json({ error: "Failed to update business" }, { status: 500 });
  }
}
