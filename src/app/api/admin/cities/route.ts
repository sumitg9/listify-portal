import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { slugify } from "@/lib/slug";

const citySchema = z.object({
  name: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80).default("West Bengal"),
  launchStage: z.coerce.number().int().min(1).max(6).default(2),
});

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const body = await request.json();
  const parsed = citySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid city input." },
      { status: 400 }
    );
  }

  const slug = slugify(parsed.data.name);
  const city = await prisma.city.upsert({
    where: { slug },
    update: {
      name: parsed.data.name,
      state: parsed.data.state,
      launchStage: parsed.data.launchStage,
      isActive: true,
    },
    create: {
      name: parsed.data.name,
      slug,
      state: parsed.data.state,
      launchStage: parsed.data.launchStage,
      isActive: true,
    },
  });

  return NextResponse.json({ city }, { status: 201 });
}

export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  const body = await request.json();
  const cityId = String(body.cityId || "");
  const isActive = Boolean(body.isActive);
  const city = await prisma.city.update({
    where: { id: cityId },
    data: { isActive },
  });
  return NextResponse.json({ city });
}
