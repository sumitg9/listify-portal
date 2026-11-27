import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const reviewSchema = z.object({
  reviewerName: z.string().trim().min(2, "Enter your name"),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().optional(),
  comment: z.string().trim().min(5, "Review must be at least 5 characters"),
});

const replySchema = z.object({
  reviewId: z.string().min(1),
  ownerReply: z.string().trim().min(2, "Reply cannot be empty"),
});

export async function recalculateRating(businessId: string) {
  const agg = await prisma.review.aggregate({
    where: { businessId, status: "PUBLISHED" },
    _avg: { rating: true },
    _count: { id: true },
  });
  await prisma.business.update({
    where: { id: businessId },
    data: {
      ratingAvg: Number((agg._avg.rating || 0).toFixed(2)),
      reviewCount: agg._count.id,
    },
  });
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const user = await getSessionUser();
    const body = await request.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid review" },
        { status: 400 }
      );
    }

    const review = await prisma.review.create({
      data: {
        businessId: id,
        userId: user?.id || null,
        reviewerName: parsed.data.reviewerName,
        rating: parsed.data.rating,
        title: parsed.data.title || null,
        comment: parsed.data.comment,
        status: "PUBLISHED",
      },
    });

    await recalculateRating(id);
    return NextResponse.json({ review }, { status: 201 });
  } catch (error) {
    console.error("Create review error:", error);
    return NextResponse.json({ error: "Failed to save review" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const ownership = await prisma.businessOwner.findFirst({
      where: { businessId: id, userId: user.id, claimStatus: "APPROVED" },
    });
    if (!ownership && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = replySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid reply" }, { status: 400 });
    }

    const updated = await prisma.review.update({
      where: { id: parsed.data.reviewId },
      data: {
        ownerReply: parsed.data.ownerReply,
        ownerRepliedAt: new Date(),
      },
    });
    return NextResponse.json({ review: updated });
  } catch (error) {
    console.error("Reply review error:", error);
    return NextResponse.json({ error: "Failed to post reply" }, { status: 500 });
  }
}
