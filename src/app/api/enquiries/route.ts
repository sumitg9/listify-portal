import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { enquirySchema } from "@/lib/validators";

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    const body = await request.json();
    const parsed = enquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid enquiry details." },
        { status: 400 }
      );
    }

    const { businessId, senderName, senderPhone, senderEmail, message } = parsed.data;
    const business = await prisma.business.findUnique({ where: { id: businessId } });
    if (!business || business.listingStatus !== "APPROVED") {
      return NextResponse.json({ error: "Business not found." }, { status: 404 });
    }

    const enquiry = await prisma.enquiry.create({
      data: {
        businessId,
        userId: user?.id ?? null,
        senderName,
        senderPhone,
        senderEmail: senderEmail || null,
        message,
        status: "NEW",
      },
    });
    return NextResponse.json({ enquiry }, { status: 201 });
  } catch (err) {
    console.error("Enquiry error:", err);
    return NextResponse.json({ error: "Failed to send enquiry." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    }
    const body = await request.json();
    const enquiryId = String(body.enquiryId || "");
    const status = String(body.status || "");
    if (!["NEW", "CONTACTED", "CLOSED"].includes(status)) {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }

    const enquiry = await prisma.enquiry.findUnique({ where: { id: enquiryId } });
    if (!enquiry) {
      return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
    }

    const ownership = await prisma.businessOwner.findFirst({
      where: { businessId: enquiry.businessId, userId: user.id, claimStatus: "APPROVED" },
    });
    if (!ownership && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const updated = await prisma.enquiry.update({
      where: { id: enquiryId },
      data: { status },
    });
    return NextResponse.json({ enquiry: updated });
  } catch (err) {
    console.error("Enquiry update error:", err);
    return NextResponse.json({ error: "Failed to update enquiry." }, { status: 500 });
  }
}
