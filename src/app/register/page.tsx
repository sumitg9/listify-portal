"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"CUSTOMER" | "OWNER">("OWNER");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, password, role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed.");
        return;
      }
      router.push(role === "OWNER" ? "/owner" : "/");
      router.refresh();
    } catch {
      setError("Network error while creating account.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <h1 id="main-content" tabIndex={-1} className="text-2xl font-bold text-slate-900">
          Create your account
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Register as a business owner to list or claim your business, or as a customer to review
          and save places.
        </p>

        {error && (
          <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <fieldset className="rounded-lg border border-slate-200 p-3">
            <legend className="px-1 text-xs font-semibold text-slate-700">Account type</legend>
            <div className="mt-1 grid grid-cols-2 gap-3">
              <label className="flex cursor-pointer items-center gap-2 rounded-md border border-slate-200 p-2.5 text-sm font-medium text-slate-800 has-[:checked]:border-blue-700 has-[:checked]:bg-blue-50">
                <input
                  type="radio"
                  name="role"
                  value="OWNER"
                  checked={role === "OWNER"}
                  onChange={() => setRole("OWNER")}
                  className="accent-blue-700"
                />
                <span>Business Owner</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-md border border-slate-200 p-2.5 text-sm font-medium text-slate-800 has-[:checked]:border-blue-700 has-[:checked]:bg-blue-50">
                <input
                  type="radio"
                  name="role"
                  value="CUSTOMER"
                  checked={role === "CUSTOMER"}
                  onChange={() => setRole("CUSTOMER")}
                  className="accent-blue-700"
                />
                <span>Customer</span>
              </label>
            </div>
          </fieldset>

          <div>
            <label htmlFor="reg-name" className="block text-sm font-semibold text-slate-800">
              Full name <span aria-hidden="true">*</span>
            </label>
            <input
              id="reg-name"
              name="name"
              type="text"
              required
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="form-control mt-1"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-sm font-semibold text-slate-800">
              Email address <span aria-hidden="true">*</span>
            </label>
            <input
              id="reg-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="form-control mt-1"
            />
          </div>

          <div>
            <label htmlFor="reg-phone" className="block text-sm font-semibold text-slate-800">
              Phone / WhatsApp
            </label>
            <input
              id="reg-phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="form-control mt-1"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="reg-password" className="block text-sm font-semibold text-slate-800">
                Password <span aria-hidden="true">*</span>
              </label>
              <button
                type="button"
                aria-pressed={showPassword}
                onClick={() => setShowPassword((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline"
              >
                {showPassword ? <EyeOff className="h-3.5 w-3.5" aria-hidden="true" /> : <Eye className="h-3.5 w-3.5" aria-hidden="true" />}
                <span>{showPassword ? "Hide" : "Show"}</span>
              </button>
            </div>
            <span id="reg-pwd-hint" className="mt-0.5 block text-xs text-slate-500">
              At least 8 characters.
            </span>
            <input
              id="reg-password"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              autoComplete="new-password"
              aria-describedby="reg-pwd-hint"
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
            {submitting ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          Already registered?{" "}
          <Link href="/login" className="font-semibold text-blue-700 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
