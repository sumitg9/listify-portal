import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { reviewSchema } from "@/lib/validators";

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    const body = await request.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid review submission." },
        { status: 400 }
      );
    }

    const { businessId, reviewerName, rating, title, comment } = parsed.data;
    const business = await prisma.business.findUnique({ where: { id: businessId } });
    if (!business || business.listingStatus !== "APPROVED") {
      return NextResponse.json({ error: "Business not found." }, { status: 404 });
    }

    const review = await prisma.$transaction(async (tx) => {
      const created = await tx.review.create({
        data: {
          businessId,
          userId: user?.id ?? null,
          reviewerName: user?.name || reviewerName,
          rating,
          title: title || null,
          comment,
          status: "PUBLISHED",
        },
      });

      const stats = await tx.review.aggregate({
        where: { businessId, status: "PUBLISHED" },
        _avg: { rating: true },
        _count: { rating: true },
      });

      await tx.business.update({
        where: { id: businessId },
        data: {
          ratingAvg: Number((stats._avg.rating || 0).toFixed(2)),
          reviewCount: stats._count.rating,
        },
      });

      return created;
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch (err) {
    console.error("Review error:", err);
    return NextResponse.json({ error: "Failed to submit review." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    }
    const body = await request.json();
    const reviewId = String(body.reviewId || "");
    const ownerReply = String(body.ownerReply || "").trim();
    const status = body.status ? String(body.status) : undefined;

    const existing = await prisma.review.findUnique({ where: { id: reviewId } });
    if (!existing) {
      return NextResponse.json({ error: "Review not found." }, { status: 404 });
    }

    if (user.role === "ADMIN" && status && ["PUBLISHED", "HIDDEN", "FLAGGED"].includes(status)) {
      const updated = await prisma.$transaction(async (tx) => {
        const rev = await tx.review.update({
          where: { id: reviewId },
          data: { status },
        });
        const stats = await tx.review.aggregate({
          where: { businessId: existing.businessId, status: "PUBLISHED" },
          _avg: { rating: true },
          _count: { rating: true },
        });
        await tx.business.update({
          where: { id: existing.businessId },
          data: {
            ratingAvg: Number((stats._avg.rating || 0).toFixed(2)),
            reviewCount: stats._count.rating,
          },
        });
        return rev;
      });
      return NextResponse.json({ review: updated });
    }

    const ownership = await prisma.businessOwner.findFirst({
      where: { businessId: existing.businessId, userId: user.id, claimStatus: "APPROVED" },
    });
    if (!ownership && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    if (!ownerReply) {
      return NextResponse.json({ error: "Reply text is required." }, { status: 400 });
    }

    const updated = await prisma.review.update({
      where: { id: reviewId },
      data: { ownerReply, ownerRepliedAt: new Date() },
    });
    return NextResponse.json({ review: updated });
  } catch (err) {
    console.error("Review update error:", err);
    return NextResponse.json({ error: "Failed to update review." }, { status: 500 });
  }
}
