import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/slug";

const taxonomySchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("city"),
    name: z.string().trim().min(2),
    state: z.string().trim().default("West Bengal"),
    launchStage: z.coerce.number().int().min(1).max(6).default(2),
    isActive: z.boolean().default(true),
  }),
  z.object({
    kind: z.literal("locality"),
    cityId: z.string().min(1),
    name: z.string().trim().min(2),
    pincode: z.string().trim().optional(),
  }),
  z.object({
    kind: z.literal("category"),
    name: z.string().trim().min(2),
    description: z.string().trim().optional(),
  }),
]);

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = taxonomySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid payload" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (data.kind === "city") {
      const slug = slugify(data.name);
      const city = await prisma.city.upsert({
        where: { slug },
        update: { name: data.name, state: data.state, launchStage: data.launchStage, isActive: data.isActive },
        create: { name: data.name, slug, state: data.state, launchStage: data.launchStage, isActive: data.isActive },
      });
      return NextResponse.json({ city }, { status: 201 });
    }

    if (data.kind === "locality") {
      const slug = slugify(data.name);
      const locality = await prisma.locality.upsert({
        where: { cityId_slug: { cityId: data.cityId, slug } },
        update: { name: data.name, pincode: data.pincode || null },
        create: { cityId: data.cityId, name: data.name, slug, pincode: data.pincode || null },
      });
      return NextResponse.json({ locality }, { status: 201 });
    }

    const slug = slugify(data.name);
    const category = await prisma.category.upsert({
      where: { slug },
      update: { name: data.name, description: data.description || null },
      create: { name: data.name, slug, description: data.description || null, icon: "briefcase" },
    });
    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    console.error("Admin taxonomy error:", error);
    return NextResponse.json({ error: "Failed to save taxonomy item" }, { status: 500 });
  }
}
