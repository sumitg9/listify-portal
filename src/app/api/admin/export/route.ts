import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

function csvEscape(value: unknown): string {
  const str = String(value ?? "");
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const businesses = await prisma.business.findMany({
    orderBy: { name: "asc" },
    include: {
      categories: { include: { category: true, subcategory: true }, take: 1 },
      locations: { include: { city: true, locality: true }, take: 1 },
      contacts: { take: 1 },
      dataSources: { take: 1 },
    },
  });

  const headers = [
    "id",
    "name",
    "slug",
    "listing_status",
    "verification_status",
    "plan_tier",
    "category",
    "subcategory",
    "city",
    "locality",
    "address",
    "postcode",
    "phone",
    "email",
    "website",
    "source",
    "source_url",
    "attribution",
  ];

  const lines = [headers.join(",")];
  for (const b of businesses) {
    const cat = b.categories[0];
    const loc = b.locations[0];
    const contact = b.contacts[0];
    const source = b.dataSources[0];
    lines.push(
      [
        b.id,
        b.name,
        b.slug,
        b.listingStatus,
        b.verificationStatus,
        b.planTier,
        cat?.category.name ?? "",
        cat?.subcategory?.name ?? "",
        loc?.city.name ?? "",
        loc?.locality?.name ?? "",
        loc?.addressLine ?? "",
        loc?.postcode ?? "",
        contact?.phone ?? "",
        contact?.email ?? "",
        contact?.website ?? "",
        source?.sourceName ?? "",
        source?.sourceUrl ?? "",
        b.sourceAttribution ?? "",
      ]
        .map(csvEscape)
        .join(",")
    );
  }

  return new NextResponse(`\uFEFF${lines.join("\r\n")}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="directory_businesses_export.csv"',
    },
  });
}
