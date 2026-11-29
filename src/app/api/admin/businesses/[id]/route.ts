import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Admin access required." }, { status: 403 });
    }

    const { id } = await context.params;
    const body = await request.json();

    const data: Record<string, unknown> = {};
    if (
      body.listingStatus &&
      ["DRAFT", "PENDING", "APPROVED", "REJECTED", "SUSPENDED"].includes(body.listingStatus)
    ) {
      data.listingStatus = body.listingStatus;
      if (body.listingStatus === "APPROVED") {
        data.publishedAt = new Date();
      }
    }
    if (
      body.verificationStatus &&
      ["IMPORTED", "VERIFIED", "CLAIMED"].includes(body.verificationStatus)
    ) {
      data.verificationStatus = body.verificationStatus;
    }
    if (body.planTier && ["FREE", "PREMIUM", "FEATURED"].includes(body.planTier)) {
      data.planTier = body.planTier;
      data.isFeatured = body.planTier === "FEATURED";
    }
    if (typeof body.isFeatured === "boolean") {
      data.isFeatured = body.isFeatured;
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: "No valid updates supplied." }, { status: 400 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const biz = await tx.business.update({
        where: { id },
        data,
      });
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "ADMIN_UPDATE_BUSINESS",
          targetType: "Business",
          targetId: id,
          detailsJson: JSON.stringify(data),
        },
      });
      return biz;
    });

    return NextResponse.json({ business: updated });
  } catch (err) {
    console.error("Admin business update error:", err);
    return NextResponse.json({ error: "Failed to update business." }, { status: 500 });
  }
}
