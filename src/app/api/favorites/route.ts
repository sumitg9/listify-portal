import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to save favorites." }, { status: 401 });
  }
  const body = await request.json();
  const businessId = String(body.businessId || "");
  if (!businessId) {
    return NextResponse.json({ error: "Business ID is required." }, { status: 400 });
  }

  const existing = await prisma.favorite.findUnique({
    where: { userId_businessId: { userId: user.id, businessId } },
  });
  if (existing) {
    await prisma.favorite.delete({ where: { id: existing.id } });
    return NextResponse.json({ favorited: false });
  }
  await prisma.favorite.create({
    data: { userId: user.id, businessId },
  });
  return NextResponse.json({ favorited: true });
}
