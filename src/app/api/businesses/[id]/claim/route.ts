import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const claimSchema = z.object({
  proofContact: z.string().trim().min(5, "Provide a phone number or email for verification"),
  verificationNotes: z.string().trim().min(5, "Provide a brief note confirming your connection to this business"),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in to claim this business." }, { status: 401 });
    }
    const { id } = await context.params;

    const business = await prisma.business.findUnique({ where: { id } });
    if (!business) {
      return NextResponse.json({ error: "Business not found" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = claimSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid claim request" },
        { status: 400 }
      );
    }

    const existing = await prisma.businessOwner.findUnique({
      where: { businessId_userId: { businessId: id, userId: user.id } },
    });
    if (existing) {
      return NextResponse.json(
        { error: `You already have a ${existing.claimStatus.toLowerCase()} claim for this business.` },
        { status: 409 }
      );
    }

    const claim = await prisma.businessOwner.create({
      data: {
        businessId: id,
        userId: user.id,
        role: "OWNER",
        claimStatus: "PENDING",
        proofContact: parsed.data.proofContact,
        verificationNotes: parsed.data.verificationNotes,
      },
    });

    return NextResponse.json({ claim }, { status: 201 });
  } catch (error) {
    console.error("Claim error:", error);
    return NextResponse.json({ error: "Failed to submit claim" }, { status: 500 });
  }
}
