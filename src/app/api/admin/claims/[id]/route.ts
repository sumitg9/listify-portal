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
    const decision = String(body.decision || "");
    if (!["APPROVED", "REJECTED"].includes(decision)) {
      return NextResponse.json({ error: "Invalid decision." }, { status: 400 });
    }

    const claim = await prisma.businessOwner.findUnique({ where: { id } });
    if (!claim) {
      return NextResponse.json({ error: "Claim not found." }, { status: 404 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const record = await tx.businessOwner.update({
        where: { id },
        data: {
          claimStatus: decision,
          reviewedAt: new Date(),
          reviewedById: user.id,
        },
      });

      if (decision === "APPROVED") {
        await tx.business.update({
          where: { id: claim.businessId },
          data: {
            verificationStatus: "CLAIMED",
            listingStatus: "APPROVED",
            publishedAt: new Date(),
          },
        });
        await tx.user.updateMany({
          where: { id: claim.userId, role: "CUSTOMER" },
          data: { role: "OWNER" },
        });
      }

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: `CLAIM_${decision}`,
          targetType: "BusinessOwner",
          targetId: id,
          detailsJson: JSON.stringify({ businessId: claim.businessId, ownerId: claim.userId }),
        },
      });

      return record;
    });

    return NextResponse.json({ claim: updated });
  } catch (err) {
    console.error("Admin claim error:", err);
    return NextResponse.json({ error: "Failed to review claim." }, { status: 500 });
  }
}
