import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { getSessionUser } from "@/lib/auth";
import { importRowsIntoDirectory, parseUploadToRows } from "@/lib/importer";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const sourceName = String(formData.get("sourceName") || "CSV/Excel Import");
    const defaultCity = String(formData.get("defaultCity") || "").trim();
    const publishImmediately = formData.get("publishImmediately") === "true";

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please attach a .csv or .xlsx file" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const rows = await parseUploadToRows(file.name, Buffer.from(arrayBuffer));
    if (rows.length === 0) {
      return NextResponse.json({ error: "The uploaded file contained no data rows" }, { status: 400 });
    }

    const job = await importRowsIntoDirectory({
      rows,
      fileName: file.name,
      sourceName,
      defaultCity: defaultCity || undefined,
      publishImmediately,
      userId: user.id,
    });

    return NextResponse.json({ job }, { status: 201 });
  } catch (error) {
    console.error("Admin import error:", error);
    return NextResponse.json({ error: "Bulk import failed" }, { status: 500 });
  }
}

export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const businesses = await prisma.business.findMany({
    include: {
      categories: { include: { category: true } },
      locations: { include: { city: true, locality: true } },
      contacts: true,
      dataSources: true,
    },
    orderBy: { name: "asc" },
    take: 5000,
  });

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Directory_Businesses");
  sheet.columns = [
    { header: "Name", key: "name", width: 32 },
    { header: "Slug", key: "slug", width: 32 },
    { header: "Category", key: "category", width: 24 },
    { header: "City", key: "city", width: 16 },
    { header: "Locality", key: "locality", width: 20 },
    { header: "Address", key: "address", width: 36 },
    { header: "Phone", key: "phone", width: 18 },
    { header: "Website", key: "website", width: 28 },
    { header: "Status", key: "listingStatus", width: 12 },
    { header: "Verification", key: "verificationStatus", width: 14 },
    { header: "Plan", key: "planTier", width: 12 },
    { header: "Source", key: "source", width: 22 },
  ];

  for (const b of businesses) {
    const loc = b.locations[0];
    const cat = b.categories[0]?.category?.name || "";
    const contact = b.contacts[0];
    const source = b.dataSources[0]?.sourceName || b.sourceAttribution || "";
    sheet.addRow({
      name: b.name,
      slug: b.slug,
      category: cat,
      city: loc?.city?.name || "",
      locality: loc?.locality?.name || "",
      address: loc?.addressLine || "",
      phone: contact?.phone || "",
      website: contact?.website || "",
      listingStatus: b.listingStatus,
      verificationStatus: b.verificationStatus,
      planTier: b.planTier,
      source,
    });
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return new NextResponse(Buffer.from(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="siliguribiz_directory_export.xlsx"',
    },
  });
}
