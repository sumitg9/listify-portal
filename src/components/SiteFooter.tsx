import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-slate-900 text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <h2 className="text-base font-bold text-white">SiliguriBiz Directory</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            Local business discovery for Siliguri &amp; North Bengal. Find restaurants, doctors,
            schools, home repair pros, and trusted local shops.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white">Popular Categories</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/siliguri/restaurants-cafes" className="hover:text-white">
                Restaurants &amp; Cafes in Siliguri
              </Link>
            </li>
            <li>
              <Link href="/siliguri/healthcare" className="hover:text-white">
                Doctors &amp; Clinics in Siliguri
              </Link>
            </li>
            <li>
              <Link href="/siliguri/home-repair-services" className="hover:text-white">
                Electricians &amp; Plumbers
              </Link>
            </li>
            <li>
              <Link href="/siliguri/interior-construction" className="hover:text-white">
                Interior Designers &amp; Builders
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white">For Business Owners</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/owner?tab=add" className="hover:text-white">
                Add Your Business Free
              </Link>
            </li>
            <li>
              <Link href="/search" className="hover:text-white">
                Claim an Existing Listing
              </Link>
            </li>
            <li>
              <Link href="/pricing" className="hover:text-white">
                Premium &amp; Featured Plans
              </Link>
            </li>
            <li>
              <Link href="/admin" className="hover:text-white">
                Admin Moderation Console
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white">Data Provenance &amp; Licensing</h3>
          <p className="mt-3 text-xs leading-relaxed text-slate-400">
            Base geographic POI records include data from{" "}
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-white"
            >
              OpenStreetMap
            </a>{" "}
            (&copy; OpenStreetMap contributors) licensed under the Open Database License (ODbL),
            alongside owner-submitted and admin-verified listings.
          </p>
        </div>
      </div>
      <div className="border-t border-slate-800 px-4 py-4 text-center text-xs text-slate-500">
        &copy; {new Date().getFullYear()} SiliguriBiz Local Business Directory &middot; Stage 1:
        Siliguri City &middot; Expanding across North Bengal
      </div>
    </footer>
  );
}
