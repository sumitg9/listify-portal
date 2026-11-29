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

const EXPORT_HEADERS = [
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

const EXPORT_FILE_NAME = "directory_businesses_export.csv";

function formatBusinessCsvRow(b: {
  id: string;
  name: string;
  slug: string;
  listingStatus: string;
  verificationStatus: string;
  planTier: string;
  sourceAttribution: string | null;
  categories: { category: { name: string }; subcategory: { name: string } | null }[];
  locations: { city: { name: string }; locality: { name: string } | null; addressLine: string | null; postcode: string | null }[];
  contacts: { phone: string | null; email: string | null; website: string | null }[];
  dataSources: { sourceName: string; sourceUrl: string | null }[];
}): string {
  const cat = b.categories[0];
  const loc = b.locations[0];
  const contact = b.contacts[0];
  const source = b.dataSources[0];
  return [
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
    .join(",");
}

const exportInclude = {
  categories: { include: { category: true, subcategory: true }, take: 1 },
  locations: { include: { city: true, locality: true }, take: 1 },
  contacts: { take: 1 },
  dataSources: { take: 1 },
} as const;

export async function GET(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Admin access required." }, { status: 403 });
    }

    const wantsStream = request.headers.get("accept")?.includes("application/x-ndjson") ?? false;

    if (!wantsStream) {
      const businesses = await prisma.business.findMany({
        orderBy: [{ name: "asc" }, { id: "asc" }],
        include: exportInclude,
      });

      const lines = [EXPORT_HEADERS.join(","), ...businesses.map(formatBusinessCsvRow)];
      const csvBuffer = Buffer.from(`\uFEFF${lines.join("\r\n")}`, "utf8");

      return new NextResponse(csvBuffer, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${EXPORT_FILE_NAME}"`,
          "Content-Length": String(csvBuffer.byteLength),
        },
      });
    }

    const total = await prisma.business.count();
    const batchSize = total > 250 ? 100 : Math.max(10, Math.ceil(total / 10) || 10);
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        const send = (payload: unknown) => {
          controller.enqueue(encoder.encode(`${JSON.stringify(payload)}\n`));
        };

        try {
          const lines = [EXPORT_HEADERS.join(",")];
          let processed = 0;

          send({ type: "progress", processed: 0, total });

          while (processed < total) {
            const batch = await prisma.business.findMany({
              orderBy: [{ name: "asc" }, { id: "asc" }],
              skip: processed,
              take: batchSize,
              include: exportInclude,
            });
            if (batch.length === 0) break;

            for (const b of batch) {
              lines.push(formatBusinessCsvRow(b));
            }
            processed += batch.length;
            send({ type: "progress", processed, total });
          }

          const csv = `\uFEFF${lines.join("\r\n")}`;
          const byteLength = encoder.encode(csv).byteLength;

          send({
            type: "complete",
            totalRecords: processed,
            fileName: EXPORT_FILE_NAME,
            byteLength,
            csv,
          });
        } catch (err) {
          console.error("Export stream error:", err);
          send({
            type: "error",
            error: err instanceof Error ? err.message : "Failed to export directory records.",
          });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
      },
    });
  } catch (err) {
    console.error("Export error:", err);
    return NextResponse.json({ error: "Export failed." }, { status: 500 });
  }
}
