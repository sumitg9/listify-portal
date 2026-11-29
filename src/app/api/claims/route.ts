import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { claimSchema } from "@/lib/validators";

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Sign in required to claim a business." }, { status: 401 });
    }

    const body = await request.json();
    const parsed = claimSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid claim request." },
        { status: 400 }
      );
    }

    const { businessId, proofContact, verificationNotes } = parsed.data;
    const business = await prisma.business.findUnique({ where: { id: businessId } });
    if (!business) {
      return NextResponse.json({ error: "Business not found." }, { status: 404 });
    }

    const existingApprovedOwner = await prisma.businessOwner.findFirst({
      where: { businessId, claimStatus: "APPROVED" },
    });
    if (existingApprovedOwner) {
      return NextResponse.json(
        { error: "This listing has already been claimed by a verified owner." },
        { status: 409 }
      );
    }

    const claim = await prisma.$transaction(async (tx) => {
      if (user.role === "CUSTOMER") {
        await tx.user.update({ where: { id: user.id }, data: { role: "OWNER" } });
      }
      const record = await tx.businessOwner.upsert({
        where: { businessId_userId: { businessId, userId: user.id } },
        update: {
          claimStatus: "PENDING",
          proofContact,
          verificationNotes,
          submittedAt: new Date(),
        },
        create: {
          businessId,
          userId: user.id,
          role: "OWNER",
          claimStatus: "PENDING",
          proofContact,
          verificationNotes,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "SUBMIT_CLAIM",
          targetType: "BusinessOwner",
          targetId: record.id,
          detailsJson: JSON.stringify({ businessId }),
        },
      });
      return record;
    });

    return NextResponse.json({ claim }, { status: 201 });
  } catch (err) {
    console.error("Claim error:", err);
    return NextResponse.json({ error: "Failed to submit claim." }, { status: 500 });
  }
}
