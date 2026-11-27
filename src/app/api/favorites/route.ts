import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const favSchema = z.object({
  businessId: z.string().min(1),
});

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in to save businesses" }, { status: 401 });
    }
    const body = await request.json();
    const parsed = favSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid business ID" }, { status: 400 });
    }

    const existing = await prisma.favorite.findUnique({
      where: { userId_businessId: { userId: user.id, businessId: parsed.data.businessId } },
    });
    if (existing) {
      await prisma.favorite.delete({ where: { id: existing.id } });
      return NextResponse.json({ saved: false });
    }
    await prisma.favorite.create({
      data: { userId: user.id, businessId: parsed.data.businessId },
    });
    return NextResponse.json({ saved: true });
  } catch (error) {
    console.error("Favorite error:", error);
    return NextResponse.json({ error: "Failed to update favorite" }, { status: 500 });
  }
}
