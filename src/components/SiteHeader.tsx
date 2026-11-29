"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Building2, LogOut, Menu, PlusCircle, ShieldCheck, UserCircle2 } from "lucide-react";

interface NavUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export function SiteHeader({ user }: { user: NavUser | null }) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  const navLinks = [
    { href: "/", label: "Home" },
    { href: "/search", label: "Explore Siliguri" },
    { href: "/owner/new", label: "List a Business" },
    ...(user ? [{ href: "/owner", label: "Owner Portal" }] : []),
    ...(user?.role === "ADMIN" ? [{ href: "/admin", label: "Admin" }] : []),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900 no-underline"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-700 text-white">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>
            Siliguri<span className="text-blue-700">Biz</span>
          </span>
        </Link>

        <nav aria-label="Primary" className="flex items-center gap-2">
          {/* Wide inline navigation */}
          <ul className="hidden items-center gap-1 md:flex">
            {navLinks.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                      active
                        ? "bg-blue-50 text-blue-800 underline decoration-2 underline-offset-4"
                        : "text-slate-700 hover:bg-slate-100 hover:text-slate-950"
                    }`}
                  >
                    {item.href === "/owner/new" && (
                      <PlusCircle className="h-4 w-4" aria-hidden="true" />
                    )}
                    {item.href === "/admin" && (
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="hidden items-center gap-2 md:flex">
            {user ? (
              <>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700">
                  <UserCircle2 className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  <span>{user.name}</span>
                  <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[11px] font-semibold uppercase text-slate-700">
                    {user.role}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex min-h-10 items-center rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="inline-flex min-h-10 items-center rounded-lg bg-blue-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-800"
                >
                  Register
                </Link>
              </>
            )}
          </div>

          {/* Narrow screen popover trigger */}
          <button
            type="button"
            popoverTarget="mobile-site-menu"
            popoverTargetAction="toggle"
            aria-controls="mobile-site-menu"
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-800 md:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
            <span>Menu</span>
          </button>

          <ul
            id="mobile-site-menu"
            popover="auto"
            className="fixed inset-x-4 top-16 m-0 w-auto max-w-sm justify-self-end rounded-xl border border-slate-200 bg-white p-3 shadow-xl md:hidden"
          >
            {navLinks.map((item) => {
              const active = pathname === item.href;
              return (
                <li key={item.href} className="mb-1">
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-medium ${
                      active ? "bg-blue-50 text-blue-800 font-semibold" : "text-slate-800 hover:bg-slate-100"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
            <li className="mt-2 border-t border-slate-200 pt-2">
              {user ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-red-700 hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>Sign out ({user.name})</span>
                </button>
              ) : (
                <div className="flex flex-col gap-2">
                  <Link
                    href="/login"
                    className="flex min-h-11 items-center justify-center rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-800"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/register"
                    className="flex min-h-11 items-center justify-center rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white"
                  >
                    Create account
                  </Link>
                </div>
              )}
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
