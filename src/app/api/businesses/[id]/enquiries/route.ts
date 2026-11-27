import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const enquirySchema = z.object({
  senderName: z.string().trim().min(2, "Enter your name"),
  senderPhone: z.string().trim().min(6, "Enter a valid phone number"),
  senderEmail: z.string().trim().email().optional().or(z.literal("")),
  message: z.string().trim().min(5, "Enter a short enquiry message"),
});

const statusSchema = z.object({
  enquiryId: z.string().min(1),
  status: z.enum(["NEW", "CONTACTED", "CLOSED"]),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const user = await getSessionUser();
    const body = await request.json();
    const parsed = enquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid enquiry" },
        { status: 400 }
      );
    }

    const enquiry = await prisma.enquiry.create({
      data: {
        businessId: id,
        userId: user?.id || null,
        senderName: parsed.data.senderName,
        senderPhone: parsed.data.senderPhone,
        senderEmail: parsed.data.senderEmail || null,
        message: parsed.data.message,
        status: "NEW",
      },
    });
    return NextResponse.json({ enquiry }, { status: 201 });
  } catch (error) {
    console.error("Enquiry error:", error);
    return NextResponse.json({ error: "Failed to send enquiry" }, { status: 500 });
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
    const parsed = statusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    const updated = await prisma.enquiry.update({
      where: { id: parsed.data.enquiryId },
      data: { status: parsed.data.status },
    });
    return NextResponse.json({ enquiry: updated });
  } catch (error) {
    console.error("Update enquiry error:", error);
    return NextResponse.json({ error: "Failed to update enquiry" }, { status: 500 });
  }
}
