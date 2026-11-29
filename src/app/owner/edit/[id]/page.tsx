import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { BusinessForm } from "@/components/BusinessForm";

export const dynamic = "force-dynamic";

export default async function EditBusinessPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const ownership = await prisma.businessOwner.findFirst({
    where: { businessId: id, userId: user.id, claimStatus: "APPROVED" },
  });
  if (!ownership && user.role !== "ADMIN") {
    redirect("/owner");
  }

  const [business, cities, categories] = await Promise.all([
    prisma.business.findUnique({
      where: { id },
      include: {
        categories: { take: 1, include: { subcategory: true } },
        locations: { take: 1, include: { locality: true } },
        contacts: { take: 1 },
        hours: { take: 1 },
        services: true,
        photos: { where: { kind: "LOGO" }, take: 1 },
      },
    }),
    prisma.city.findMany({ where: { isActive: true }, orderBy: [{ launchStage: "asc" }, { name: "asc" }] }),
    prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);

  if (!business) notFound();

  const cat = business.categories[0];
  const loc = business.locations[0];
  const contact = business.contacts[0];

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <Link href="/owner" className="text-sm font-semibold text-blue-700 hover:underline">
          &larr; Back to Owner Portal
        </Link>
        <h1 id="main-content" tabIndex={-1} className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
          Edit {business.name}
        </h1>
      </div>

      <BusinessForm
        mode="edit"
        businessId={business.id}
        cities={cities}
        categories={categories}
        initialValues={{
          name: business.name,
          description: business.description || "",
          categoryId: cat?.categoryId || "",
          subcategoryName: cat?.subcategory?.name || "",
          cityId: loc?.cityId || "",
          localityName: loc?.locality?.name || "",
          addressLine: loc?.addressLine || "",
          postcode: loc?.postcode || "",
          phone: contact?.phone || "",
          whatsapp: contact?.whatsapp || "",
          email: contact?.email || "",
          website: contact?.website || "",
          openingHours: business.hours[0]?.rawText || "",
          latitude: loc?.latitude != null ? String(loc.latitude) : "",
          longitude: loc?.longitude != null ? String(loc.longitude) : "",
          servicesText: business.services.map((s) => s.name).join(", "),
          logoUrl: business.photos[0]?.url || "",
        }}
      />
    </div>
  );
}
