import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { BusinessForm } from "@/components/BusinessForm";

export const dynamic = "force-dynamic";

export default async function NewBusinessPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const [cities, categories] = await Promise.all([
    prisma.city.findMany({ where: { isActive: true }, orderBy: [{ launchStage: "asc" }, { name: "asc" }] }),
    prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <Link href="/owner" className="text-sm font-semibold text-blue-700 hover:underline">
          &larr; Back to Owner Portal
        </Link>
        <h1 id="main-content" tabIndex={-1} className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
          Add a new business
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Free listings include your business name, category, address, phone, and hours. Owner
          submissions enter the Admin approval queue before publishing.
        </p>
      </div>

      <BusinessForm mode="create" cities={cities} categories={categories} />
    </div>
  );
}
