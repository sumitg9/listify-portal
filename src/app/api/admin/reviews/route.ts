import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recalculateRating } from "@/app/api/businesses/[id]/reviews/route";

const reviewModSchema = z.object({
  reviewId: z.string().min(1),
  status: z.enum(["PUBLISHED", "HIDDEN", "FLAGGED"]),
});

export async function PATCH(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = reviewModSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    const review = await prisma.review.update({
      where: { id: parsed.data.reviewId },
      data: { status: parsed.data.status },
    });

    await recalculateRating(review.businessId);
    await prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: "MODERATE_REVIEW",
        targetType: "Review",
        targetId: review.id,
        detailsJson: JSON.stringify({ status: parsed.data.status }),
      },
    });

    return NextResponse.json({ review });
  } catch (error) {
    console.error("Admin review error:", error);
    return NextResponse.json({ error: "Failed to moderate review" }, { status: 500 });
  }
}
