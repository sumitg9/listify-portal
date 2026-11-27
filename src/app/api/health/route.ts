import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function redactSecrets(text: string): string {
  return text.replace(/postgresql:\/\/[^@\s]+@/gi, "postgresql://[REDACTED]@");
}

export async function GET() {
  const rawUrl = process.env.DATABASE_URL || "";
  let dbProtocol = "missing";
  let dbHost = "none";

  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      dbProtocol = parsed.protocol;
      dbHost = parsed.port ? `${parsed.hostname}:${parsed.port}` : parsed.hostname;
    } catch {
      dbProtocol = rawUrl.startsWith("file:") ? "file:" : "invalid";
    }
  }

  try {
    const categories = await prisma.category.count();
    return NextResponse.json({
      ok: true,
      dbProtocol,
      dbHost,
      hasAuthSecret: Boolean(process.env.AUTH_SECRET),
      categories,
    });
  } catch (err) {
    const error = err as { name?: string; code?: string; message?: string };
    return NextResponse.json(
      {
        ok: false,
        dbProtocol,
        dbHost,
        hasAuthSecret: Boolean(process.env.AUTH_SECRET),
        errorName: error?.name || "Error",
        errorCode: error?.code || null,
        message: redactSecrets(String(error?.message || "Unknown database error")).slice(0, 500),
      },
      { status: 500 }
    );
  }
}
