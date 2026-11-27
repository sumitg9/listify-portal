import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { OwnerPortalClient } from "@/components/OwnerPortalClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Business Owner Portal",
  description: "Manage your business listings, enquiries, reviews, and subscription plans.",
};

export default async function OwnerPortalPage(props: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login?next=/owner");
  }

  const sp = await props.searchParams;
  const initialTab = sp.tab || "businesses";

  const [ownerships, cities, categories, favorites] = await Promise.all([
    prisma.businessOwner.findMany({
      where: { userId: user.id },
      include: {
        business: {
          include: {
            categories: { include: { category: true } },
            locations: { include: { city: true, locality: true } },
            contacts: true,
            hours: true,
            services: true,
            photos: true,
            enquiries: { orderBy: { createdAt: "desc" } },
            reviews: { orderBy: { createdAt: "desc" } },
          },
        },
      },
      orderBy: { submittedAt: "desc" },
    }),
    prisma.city.findMany({ orderBy: [{ launchStage: "asc" }, { name: "asc" }] }),
    prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.favorite.findMany({
      where: { userId: user.id },
      include: {
        business: {
          select: {
            id: true,
            name: true,
            slug: true,
            verificationStatus: true,
            locations: { include: { city: true, locality: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <OwnerPortalClient
      user={user}
      initialTab={initialTab}
      cities={cities}
      categories={categories}
      ownerships={ownerships.map((o) => ({
        id: o.id,
        claimStatus: o.claimStatus,
        business: {
          id: o.business.id,
          name: o.business.name,
          slug: o.business.slug,
          description: o.business.description || "",
          listingStatus: o.business.listingStatus,
          verificationStatus: o.business.verificationStatus,
          planTier: o.business.planTier,
          viewCount: o.business.viewCount,
          callCount: o.business.callCount,
          whatsappCount: o.business.whatsappCount,
          categoryName: o.business.categories[0]?.category?.name || "Uncategorized",
          cityName: o.business.locations[0]?.city?.name || "Siliguri",
          localityName: o.business.locations[0]?.locality?.name || "",
          addressLine: o.business.locations[0]?.addressLine || "",
          postcode: o.business.locations[0]?.postcode || "",
          phone: o.business.contacts[0]?.phone || "",
          whatsapp: o.business.contacts[0]?.whatsapp || "",
          email: o.business.contacts[0]?.email || "",
          website: o.business.contacts[0]?.website || "",
          openingHours: o.business.hours[0]?.rawText || "",
          services: o.business.services.map((s) => ({
            name: s.name,
            priceLabel: s.priceLabel || "",
          })),
          enquiries: o.business.enquiries.map((e) => ({
            id: e.id,
            senderName: e.senderName,
            senderPhone: e.senderPhone,
            senderEmail: e.senderEmail,
            message: e.message,
            status: e.status,
            createdAt: e.createdAt.toISOString(),
          })),
          reviews: o.business.reviews.map((r) => ({
            id: r.id,
            reviewerName: r.reviewerName,
            rating: r.rating,
            comment: r.comment,
            ownerReply: r.ownerReply,
            createdAt: r.createdAt.toISOString(),
          })),
        },
      }))}
      favorites={favorites.map((f) => ({
        id: f.id,
        businessName: f.business.name,
        slug: f.business.slug,
        cityName: f.business.locations[0]?.city?.name || "Siliguri",
      }))}
    />
  );
}
