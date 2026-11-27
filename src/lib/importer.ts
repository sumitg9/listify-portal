import ExcelJS from "exceljs";
import { prisma } from "./prisma";
import { mapOsmCategoryToDirectory } from "./constants";
import { normalizePhone, slugify } from "./slug";

export interface RawImportRow {
  business_name?: string;
  name?: string;
  category?: string;
  address?: string;
  locality?: string;
  city?: string;
  postcode?: string;
  phone?: string;
  whatsapp?: string;
  email?: string;
  website?: string;
  opening_hours?: string;
  description?: string;
  search_area?: string;
  latitude?: number | string | null;
  longitude?: number | string | null;
  osm_type?: string;
  osm_id?: string;
  source?: string;
  source_url?: string;
}

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

export async function parseUploadToRows(fileName: string, buffer: Buffer): Promise<RawImportRow[]> {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".xlsx") || lower.endsWith(".xls")) {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer as unknown as Parameters<typeof workbook.xlsx.load>[0]);
    const sheet = workbook.worksheets[0];
    if (!sheet) return [];
    const headers: string[] = [];
    const rows: RawImportRow[] = [];
    sheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) {
        row.eachCell((cell, colNumber) => {
          headers[colNumber] = String(cell.value || "")
            .trim()
            .toLowerCase()
            .replace(/\s+/g, "_");
        });
        return;
      }
      const record: Record<string, string> = {};
      row.eachCell((cell, colNumber) => {
        const key = headers[colNumber];
        if (!key) return;
        const val = cell.value;
        record[key] =
          val && typeof val === "object" && "text" in val
            ? String((val as { text?: unknown }).text || "")
            : String(val ?? "").trim();
      });
      if (Object.keys(record).length > 0) {
        rows.push(record as unknown as RawImportRow);
      }
    });
    return rows;
  }

  const text = buffer.toString("utf8").replace(/^\uFEFF/, "");
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];
  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/\s+/g, "_"));
  const rows: RawImportRow[] = [];
  for (let i = 1; i < lines.length; i += 1) {
    const values = parseCsvLine(lines[i]);
    const rec: Record<string, string> = {};
    headers.forEach((h, idx) => {
      if (h) rec[h] = (values[idx] || "").trim();
    });
    rows.push(rec as unknown as RawImportRow);
  }
  return rows;
}

export async function importRowsIntoDirectory(params: {
  rows: RawImportRow[];
  fileName: string;
  sourceName: string;
  defaultCity?: string;
  publishImmediately: boolean;
  userId?: string;
}) {
  const { rows, fileName, sourceName, defaultCity, publishImmediately, userId } = params;

  const cities = await prisma.city.findMany();
  const cityBySlug = new Map(cities.map((c) => [c.slug, c]));
  const categories = await prisma.category.findMany();
  const categoryBySlug = new Map(categories.map((c) => [c.slug, c]));

  const existingBusinesses = await prisma.business.findMany({
    select: { id: true, name: true, slug: true },
  });
  const usedSlugs = new Set(existingBusinesses.map((b) => b.slug));
  const existingNames = new Set(
    existingBusinesses.map((b) => b.name.toLowerCase().replace(/[^a-z0-9]/g, ""))
  );

  let insertedRows = 0;
  let updatedRows = 0;
  let skippedRows = 0;
  let duplicateFlags = 0;

  for (const row of rows) {
    const name = String(row.business_name || row.name || "").trim();
    if (!name) {
      skippedRows += 1;
      continue;
    }

    const osmType = row.osm_type ? String(row.osm_type).trim() : null;
    const osmId = row.osm_id ? String(row.osm_id).trim() : null;

    if (osmType && osmId) {
      const existingSource = await prisma.dataSource.findUnique({
        where: { osmType_osmId: { osmType, osmId } },
      });
      if (existingSource) {
        await prisma.business.update({
          where: { id: existingSource.businessId },
          data: {
            name,
            description: row.description || undefined,
          },
        });
        updatedRows += 1;
        continue;
      }
    }

    const normName = name.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (existingNames.has(normName)) {
      duplicateFlags += 1;
    }
    existingNames.add(normName);

    const fallbackSearchAreaCity = String(row.search_area || "").split(",")[0]?.trim() || "";
    const cityName =
      String(row.city || "").trim() ||
      String(defaultCity || "").trim() ||
      fallbackSearchAreaCity ||
      "Siliguri";
    const citySlug = slugify(cityName, "siliguri");
    let city = cityBySlug.get(citySlug);
    if (!city) {
      city = await prisma.city.create({
        data: { name: cityName, slug: citySlug, isActive: true, launchStage: 2 },
      });
      cityBySlug.set(citySlug, city);
    }

    let localityId: string | null = null;
    const rawLocality = String(row.locality || "").trim();
    if (rawLocality) {
      const locSlug = slugify(rawLocality);
      const loc = await prisma.locality.upsert({
        where: { cityId_slug: { cityId: city.id, slug: locSlug } },
        update: {},
        create: {
          cityId: city.id,
          name: rawLocality,
          slug: locSlug,
          pincode: row.postcode ? String(row.postcode).trim() : null,
        },
      });
      localityId = loc.id;
    }

    const mapped = mapOsmCategoryToDirectory(row.category || "");
    const category =
      categoryBySlug.get(mapped.categorySlug) ||
      categories[0];

    const baseSlug = slugify(`${name}-${city.slug}`, "business");
    let slug = baseSlug;
    let counter = 2;
    while (usedSlugs.has(slug)) {
      slug = `${baseSlug}-${counter++}`;
    }
    usedSlugs.add(slug);

    const phone = normalizePhone(row.phone);
    const whatsapp = normalizePhone(row.whatsapp || row.phone);
    const lat = row.latitude !== undefined && row.latitude !== "" ? Number(row.latitude) : null;
    const lon = row.longitude !== undefined && row.longitude !== "" ? Number(row.longitude) : null;

    await prisma.business.create({
      data: {
        name,
        slug,
        description:
          row.description ||
          `${mapped.subcategoryName} in ${rawLocality ? `${rawLocality}, ` : ""}${city.name}.`,
        listingStatus: publishImmediately ? "APPROVED" : "PENDING",
        verificationStatus: "IMPORTED",
        planTier: "FREE",
        sourceAttribution: row.source || sourceName,
        publishedAt: publishImmediately ? new Date() : null,
        categories: category
          ? { create: [{ categoryId: category.id, isPrimary: true }] }
          : undefined,
        locations: {
          create: [
            {
              cityId: city.id,
              localityId,
              addressLine: row.address ? String(row.address).trim() : null,
              postcode: row.postcode ? String(row.postcode).trim() : null,
              latitude: Number.isFinite(lat) ? lat : null,
              longitude: Number.isFinite(lon) ? lon : null,
              isPrimary: true,
            },
          ],
        },
        contacts:
          phone || whatsapp || row.email || row.website
            ? {
                create: [
                  {
                    phone: phone || null,
                    whatsapp: whatsapp || null,
                    email: row.email ? String(row.email).trim() : null,
                    website: row.website ? String(row.website).trim() : null,
                    isPrimary: true,
                  },
                ],
              }
            : undefined,
        hours: row.opening_hours
          ? { create: [{ dayOfWeek: "ALL", rawText: String(row.opening_hours).trim() }] }
          : undefined,
        dataSources: {
          create: [
            {
              sourceName,
              osmType,
              osmId,
              sourceUrl: row.source_url ? String(row.source_url).trim() : null,
              usagePermission: sourceName.includes("OpenStreetMap") ? "ODbL" : "PublicDirectory",
            },
          ],
        },
      },
    });

    insertedRows += 1;
  }

  const job = await prisma.importJob.create({
    data: {
      sourceName,
      fileName,
      totalRows: rows.length,
      insertedRows,
      updatedRows,
      skippedRows,
      duplicateFlags,
      status: "COMPLETED",
      createdById: userId || null,
    },
  });

  if (userId) {
    await prisma.auditLog.create({
      data: {
        actorId: userId,
        action: "IMPORT_BATCH",
        targetType: "ImportJob",
        targetId: job.id,
        detailsJson: JSON.stringify({ fileName, totalRows: rows.length, insertedRows, updatedRows, duplicateFlags }),
      },
    });
  }

  return job;
}
