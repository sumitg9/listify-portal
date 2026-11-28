import type { PrismaClient } from "@prisma/client";

export function slugify(text: string, fallback = "item"): string {
  const normalized = String(text || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return normalized || fallback;
}

export async function makeUniqueBusinessSlug(
  name: string,
  cityName: string,
  prisma: PrismaClient
): Promise<string> {
  const baseSlug = slugify(`${name}-${cityName}`, "business");
  const existing = await prisma.business.findMany({
    where: { slug: { startsWith: baseSlug } },
    select: { slug: true },
  });
  const used = new Set(existing.map((b) => b.slug));
  if (!used.has(baseSlug)) return baseSlug;

  let counter = 2;
  while (used.has(`${baseSlug}-${counter}`)) {
    counter += 1;
  }
  return `${baseSlug}-${counter}`;
}

export function normalizePhone(phone?: string | null): string | null {
  if (!phone) return null;
  const first = String(phone).split(/[;,]/)[0].trim();
  return first || null;
}

export function formatWhatsAppUrl(phone?: string | null, businessName?: string): string | null {
  if (!phone) return null;
  let digits = phone.replace(/\D+/g, "");
  if (!digits) return null;
  if (digits.length === 10) {
    digits = `91${digits}`;
  } else if (digits.startsWith("0") && digits.length === 11) {
    digits = `91${digits.slice(1)}`;
  }
  if (digits.length < 10) return null;
  const text = businessName
    ? `?text=${encodeURIComponent(`Hello ${businessName}, I found your listing on SiliguriBiz Directory.`)}`
    : "";
  return `https://wa.me/${digits}${text}`;
}

export const buildWhatsappUrl = formatWhatsAppUrl;
