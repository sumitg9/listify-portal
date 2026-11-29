"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        return;
      }
      if (data.user?.role === "ADMIN") router.push("/admin");
      else if (data.user?.role === "OWNER") router.push("/owner");
      else router.push("/");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <h1 id="main-content" tabIndex={-1} className="text-2xl font-bold text-slate-900">
          Sign in to SiliguriBiz
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage your business profile, claim listings, or review local businesses.
        </p>

        {error && (
          <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label htmlFor="login-email" className="block text-sm font-semibold text-slate-800">
              Email address <span aria-hidden="true">*</span>
            </label>
            <span id="login-email-hint" className="mt-0.5 block text-xs text-slate-500">
              Format: you@example.com
            </span>
            <input
              id="login-email"
              name="email"
              type="email"
              required
              autoComplete="username"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-describedby="login-email-hint"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="form-control mt-1"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="login-password" className="block text-sm font-semibold text-slate-800">
                Password <span aria-hidden="true">*</span>
              </label>
              <button
                type="button"
                aria-pressed={showPassword}
                onClick={() => setShowPassword((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline"
              >
                {showPassword ? <EyeOff className="h-3.5 w-3.5" aria-hidden="true" /> : <Eye className="h-3.5 w-3.5" aria-hidden="true" />}
                <span>{showPassword ? "Hide" : "Show"} password</span>
              </button>
            </div>
            <input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="form-control mt-1"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-blue-700 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
          <p className="font-semibold text-slate-900">Quick demo accounts (local MVP):</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setEmail("owner@siliguribiz.in");
                setPassword("Owner@12345");
              }}
              className="rounded border border-slate-300 bg-white px-2.5 py-1 font-medium hover:bg-slate-100"
            >
              Fill Owner
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail("admin@siliguribiz.in");
                setPassword("Admin@12345");
              }}
              className="rounded border border-slate-300 bg-white px-2.5 py-1 font-medium hover:bg-slate-100"
            >
              Fill Admin
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail("customer@siliguribiz.in");
                setPassword("User@12345");
              }}
              className="rounded border border-slate-300 bg-white px-2.5 py-1 font-medium hover:bg-slate-100"
            >
              Fill Customer
            </button>
          </div>
        </div>

        <p className="mt-5 text-center text-sm text-slate-600">
          New here?{" "}
          <Link href="/register" className="font-semibold text-blue-700 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
