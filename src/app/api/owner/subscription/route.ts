import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { PLAN_TIERS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

const subSchema = z.object({
  businessId: z.string().min(1),
  planTier: z.enum(["FREE", "PREMIUM", "FEATURED"]),
});

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = subSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid plan selection" }, { status: 400 });
    }

    const { businessId, planTier } = parsed.data;
    const ownership = await prisma.businessOwner.findFirst({
      where: { businessId, userId: user.id, claimStatus: "APPROVED" },
    });
    if (!ownership && user.role !== "ADMIN") {
      return NextResponse.json({ error: "You do not own this business" }, { status: 403 });
    }

    const tierInfo = PLAN_TIERS[planTier];
    const endsAt =
      planTier === "FREE" ? null : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);

    const subscription = await prisma.subscription.create({
      data: {
        businessId,
        planTier,
        priceInr: tierInfo.priceInr,
        status: "ACTIVE",
        endsAt,
        payments:
          tierInfo.priceInr > 0
            ? {
                create: {
                  userId: user.id,
                  amountInr: tierInfo.priceInr,
                  provider: "MANUAL",
                  status: "PAID",
                },
              }
            : undefined,
      },
    });

    await prisma.business.update({
      where: { id: businessId },
      data: {
        planTier,
        isFeatured: planTier === "FEATURED",
        verificationStatus:
          planTier !== "FREE" ? "VERIFIED" : undefined,
      },
    });

    return NextResponse.json({ subscription });
  } catch (error) {
    console.error("Subscription error:", error);
    return NextResponse.json({ error: "Failed to update subscription" }, { status: 500 });
  }
}
