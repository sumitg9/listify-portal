import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const trackSchema = z.object({
  event: z.enum(["view", "call", "whatsapp"]),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = trackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid event" }, { status: 400 });
    }

    const data =
      parsed.data.event === "call"
        ? { callCount: { increment: 1 } }
        : parsed.data.event === "whatsapp"
          ? { whatsappCount: { increment: 1 } }
          : { viewCount: { increment: 1 } };

    await prisma.business.update({ where: { id }, data });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
