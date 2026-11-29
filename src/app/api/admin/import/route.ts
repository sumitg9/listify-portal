import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { makeUniqueBusinessSlug, normalizePhone, slugify } from "@/lib/slug";

function parseCsvRows(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;

  const cleanText = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];
    if (inQuotes) {
      if (ch === '"' && cleanText[i + 1] === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      currentRow.push(currentField.trim());
      currentField = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && cleanText[i + 1] === "\n") i++;
      currentRow.push(currentField.trim());
      if (currentRow.some((cell) => cell !== "")) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = "";
    } else {
      currentField += ch;
    }
  }
  if (currentField !== "" || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some((cell) => cell !== "")) {
      rows.push(currentRow);
    }
  }

  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim().toLowerCase());
  return rows.slice(1).map((cols) => {
    const record: Record<string, string> = {};
    headers.forEach((h, idx) => {
      if (h) record[h] = cols[idx] ?? "";
    });
    return record;
  });
}

async function parseXlsxRows(buffer: ArrayBuffer): Promise<Record<string, string>[]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const sheet = workbook.worksheets[0];
  if (!sheet || sheet.rowCount < 2) return [];

  const headerRow = sheet.getRow(1);
  const headers: string[] = [];
  headerRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
    headers[colNumber] = String(cell.value ?? "").trim().toLowerCase();
  });

  const records: Record<string, string>[] = [];
  for (let r = 2; r <= sheet.rowCount; r++) {
    const row = sheet.getRow(r);
    const obj: Record<string, string> = {};
    let hasValue = false;
    headers.forEach((h, colIdx) => {
      if (!h) return;
      const val = row.getCell(colIdx).text?.trim() ?? "";
      if (val) hasValue = true;
      obj[h] = val;
    });
    if (hasValue) records.push(obj);
  }
  return records;
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Admin access required." }, { status: 403 });
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const defaultStatus = formData.get("publishImmediately") === "true" ? "APPROVED" : "PENDING";

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please attach a CSV or XLSX file." }, { status: 400 });
    }

    const fileName = file.name || "upload";
    const lowerName = fileName.toLowerCase();
    let rows: Record<string, string>[] = [];

    if (lowerName.endsWith(".csv")) {
      rows = parseCsvRows(await file.text());
    } else if (lowerName.endsWith(".xlsx")) {
      rows = await parseXlsxRows(await file.arrayBuffer());
    } else {
      return NextResponse.json({ error: "Unsupported file format. Upload .csv or .xlsx." }, { status: 400 });
    }

    if (rows.length === 0) {
      return NextResponse.json({ error: "No data rows found in the uploaded file." }, { status: 400 });
    }

    const fallbackCategory = await prisma.category.findFirst({
      where: { slug: "other-local-businesses" },
    });
    const allCategories = await prisma.category.findMany();
    const defaultCity = await prisma.city.findFirst({ where: { slug: "siliguri" } });

    if (!fallbackCategory || !defaultCity) {
      return NextResponse.json({ error: "Base categories or city are not seeded." }, { status: 500 });
    }

    const existingNames = new Set(
      (await prisma.business.findMany({ select: { name: true } })).map((b) =>
        b.name.toLowerCase().replace(/[^a-z0-9]+/g, "")
      )
    );

    let insertedRows = 0;
    let updatedRows = 0;
    let skippedRows = 0;
    let duplicateFlags = 0;

    for (const row of rows.slice(0, 500)) {
      const name = (row.business_name || row.name || "").trim();
      if (!name) {
        skippedRows += 1;
        continue;
      }

      const osmType = (row.osm_type || "").trim() || null;
      const osmId = (row.osm_id || "").trim() || null;

      if (osmType && osmId) {
        const existingSource = await prisma.dataSource.findUnique({
          where: { osmType_osmId: { osmType, osmId } },
        });
        if (existingSource) {
          await prisma.business.update({
            where: { id: existingSource.businessId },
            data: { name },
          });
          updatedRows += 1;
          continue;
        }
      }

      const normName = name.toLowerCase().replace(/[^a-z0-9]+/g, "");
      if (normName && existingNames.has(normName)) {
        duplicateFlags += 1;
      }
      if (normName) existingNames.add(normName);

      const cityName = (row.city || defaultCity.name).trim();
      const citySlug = slugify(cityName, "siliguri");
      const city = await prisma.city.upsert({
        where: { slug: citySlug },
        update: {},
        create: { name: cityName, slug: citySlug, state: "West Bengal", launchStage: 2 },
      });

      const localityName = (row.locality || "").trim();
      let localityId: string | null = null;
      if (localityName) {
        const locSlug = slugify(localityName);
        const loc = await prisma.locality.upsert({
          where: { cityId_slug: { cityId: city.id, slug: locSlug } },
          update: {},
          create: { cityId: city.id, name: localityName, slug: locSlug },
        });
        localityId = loc.id;
      }

      const rawCategory = (row.category || "").toLowerCase();
      const matchedCat =
        allCategories.find(
          (c) =>
            rawCategory.includes(c.name.toLowerCase()) ||
            rawCategory.includes(c.slug.replace(/-/g, " "))
        ) || fallbackCategory;

      const slug = await makeUniqueBusinessSlug(name, city.name, prisma);
      const lat = row.latitude ? Number(row.latitude) : null;
      const lon = row.longitude ? Number(row.longitude) : null;

      await prisma.business.create({
        data: {
          name,
          slug,
          description: row.description || `${name} in ${city.name}.`,
          listingStatus: defaultStatus,
          verificationStatus: "IMPORTED",
          planTier: "FREE",
          sourceAttribution: row.source || (lowerName.endsWith(".xlsx") ? "Excel import" : "CSV import"),
          publishedAt: defaultStatus === "APPROVED" ? new Date() : null,
          categories: {
            create: { categoryId: matchedCat.id, isPrimary: true },
          },
          locations: {
            create: {
              cityId: city.id,
              localityId,
              addressLine: row.address || null,
              postcode: row.postcode || null,
              latitude: Number.isFinite(lat) ? lat : null,
              longitude: Number.isFinite(lon) ? lon : null,
              isPrimary: true,
            },
          },
          contacts:
            row.phone || row.email || row.website
              ? {
                  create: {
                    phone: normalizePhone(row.phone),
                    whatsapp: normalizePhone(row.whatsapp || row.phone),
                    email: row.email || null,
                    website: row.website || null,
                    isPrimary: true,
                  },
                }
              : undefined,
          dataSources: {
            create: {
              sourceName: lowerName.endsWith(".xlsx") ? "ExcelImport" : "CSVImport",
              osmType,
              osmId,
              sourceUrl: row.source_url || null,
              collectedAt: new Date(),
              usagePermission: osmType ? "ODbL" : "PublicDirectory",
            },
          },
        },
      });
      insertedRows += 1;
    }

    const job = await prisma.importJob.create({
      data: {
        sourceName: lowerName.endsWith(".xlsx") ? "ExcelImport" : "CSVImport",
        fileName,
        totalRows: rows.length,
        insertedRows,
        updatedRows,
        skippedRows,
        duplicateFlags,
        status: "COMPLETED",
        createdById: user.id,
      },
    });

    await prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: "BULK_IMPORT",
        targetType: "ImportJob",
        targetId: job.id,
        detailsJson: JSON.stringify({ fileName, insertedRows, updatedRows, skippedRows, duplicateFlags }),
      },
    });

    return NextResponse.json({ job });
  } catch (err) {
    console.error("Bulk import error:", err);
    return NextResponse.json({ error: "Import failed." }, { status: 500 });
  }
}
