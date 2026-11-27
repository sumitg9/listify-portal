import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const claimDecisionSchema = z.object({
  claimId: z.string().min(1),
  decision: z.enum(["APPROVED", "REJECTED"]),
});

export async function PATCH(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = claimDecisionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid decision" }, { status: 400 });
    }

    const claim = await prisma.businessOwner.update({
      where: { id: parsed.data.claimId },
      data: {
        claimStatus: parsed.data.decision,
        reviewedAt: new Date(),
        reviewedById: user.id,
      },
    });

    if (parsed.data.decision === "APPROVED") {
      await prisma.business.update({
        where: { id: claim.businessId },
        data: { verificationStatus: "CLAIMED", listingStatus: "APPROVED" },
      });
      await prisma.user.updateMany({
        where: { id: claim.userId, role: "CUSTOMER" },
        data: { role: "OWNER" },
      });
    }

    await prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: `CLAIM_${parsed.data.decision}`,
        targetType: "BusinessOwner",
        targetId: claim.id,
        detailsJson: JSON.stringify({ businessId: claim.businessId, ownerUserId: claim.userId }),
      },
    });

    return NextResponse.json({ claim });
  } catch (error) {
    console.error("Admin claim error:", error);
    return NextResponse.json({ error: "Failed to review claim" }, { status: 500 });
  }
}
