export function slugify(value: string, fallback = "item"): string {
  const normalized = (value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return normalized || fallback;
}

export function normalizePhone(phone?: string | null): string {
  if (!phone) return "";
  const cleaned = phone.replace(/[^\d+]/g, "");
  return cleaned;
}

export function buildWhatsappUrl(phone?: string | null, businessName?: string): string | null {
  const digits = (phone || "").replace(/\D/g, "");
  if (!digits) return null;
  const intl = digits.length === 10 ? `91${digits}` : digits;
  const text = businessName
    ? `?text=${encodeURIComponent(`Hello ${businessName}, I found your listing on SiliguriBiz.`)}`
    : "";
  return `https://wa.me/${intl}${text}`;
}
