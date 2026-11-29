import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-3 sm:px-6">
        <div>
          <h2 className="text-base font-bold text-slate-900">SiliguriBiz Directory</h2>
          <p className="mt-2 text-sm text-slate-600">
            Discover verified local businesses, clinics, restaurants, shops, and service providers
            across Siliguri and surrounding North Bengal hubs.
          </p>
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">
            Explore
          </h2>
          <ul className="mt-2 space-y-1.5 text-sm text-slate-600">
            <li>
              <Link href="/search" className="hover:text-blue-700 hover:underline">
                All Siliguri Businesses
              </Link>
            </li>
            <li>
              <Link href="/siliguri/restaurants-and-cafes" className="hover:text-blue-700 hover:underline">
                Restaurants &amp; Cafes in Siliguri
              </Link>
            </li>
            <li>
              <Link href="/siliguri/healthcare" className="hover:text-blue-700 hover:underline">
                Doctors &amp; Clinics in Siliguri
              </Link>
            </li>
            <li>
              <Link href="/owner/new" className="hover:text-blue-700 hover:underline">
                List Your Business Free
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">
            Data Provenance &amp; Licensing
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Initial geographical listings include data from{" "}
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-blue-700 underline"
            >
              OpenStreetMap
            </a>{" "}
            (&copy; OpenStreetMap contributors,{" "}
            <span className="font-medium">ODbL</span>) alongside owner-submitted listings.
          </p>
        </div>
      </div>
    </footer>
  );
}
