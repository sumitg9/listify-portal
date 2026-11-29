"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

interface Option {
  id: string;
  name: string;
}

interface BusinessFormProps {
  mode: "create" | "edit";
  businessId?: string;
  cities: Option[];
  categories: Option[];
  initialValues?: {
    name?: string;
    description?: string;
    categoryId?: string;
    subcategoryName?: string;
    cityId?: string;
    localityName?: string;
    addressLine?: string;
    postcode?: string;
    phone?: string;
    whatsapp?: string;
    email?: string;
    website?: string;
    openingHours?: string;
    latitude?: string;
    longitude?: string;
    servicesText?: string;
    logoUrl?: string;
  };
}

export function BusinessForm({
  mode,
  businessId,
  cities,
  categories,
  initialValues,
}: BusinessFormProps) {
  const router = useRouter();
  const [name, setName] = useState(initialValues?.name || "");
  const [description, setDescription] = useState(initialValues?.description || "");
  const [categoryId, setCategoryId] = useState(initialValues?.categoryId || categories[0]?.id || "");
  const [subcategoryName, setSubcategoryName] = useState(initialValues?.subcategoryName || "");
  const [cityId, setCityId] = useState(initialValues?.cityId || cities[0]?.id || "");
  const [localityName, setLocalityName] = useState(initialValues?.localityName || "");
  const [addressLine, setAddressLine] = useState(initialValues?.addressLine || "");
  const [postcode, setPostcode] = useState(initialValues?.postcode || "");
  const [phone, setPhone] = useState(initialValues?.phone || "");
  const [whatsapp, setWhatsapp] = useState(initialValues?.whatsapp || "");
  const [email, setEmail] = useState(initialValues?.email || "");
  const [website, setWebsite] = useState(initialValues?.website || "");
  const [openingHours, setOpeningHours] = useState(initialValues?.openingHours || "");
  const [latitude, setLatitude] = useState(initialValues?.latitude || "");
  const [longitude, setLongitude] = useState(initialValues?.longitude || "");
  const [servicesText, setServicesText] = useState(initialValues?.servicesText || "");
  const [logoUrl, setLogoUrl] = useState(initialValues?.logoUrl || "");
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatusMsg(null);
    setSubmitting(true);

    const payload = {
      name,
      description,
      categoryId,
      subcategoryName,
      cityId,
      localityName,
      addressLine,
      postcode,
      phone,
      whatsapp,
      email,
      website,
      openingHours,
      latitude: latitude.trim() ? Number(latitude) : null,
      longitude: longitude.trim() ? Number(longitude) : null,
      servicesText,
      logoUrl,
    };

    try {
      const endpoint = mode === "edit" && businessId ? `/api/businesses/${businessId}` : "/api/businesses";
      const method = mode === "edit" ? "PATCH" : "POST";
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg({ type: "err", text: data.error || "Failed to save business." });
        return;
      }

      setStatusMsg({
        type: "ok",
        text:
          mode === "edit"
            ? "Business profile updated!"
            : "Business submitted! Redirecting to your Owner Portal...",
      });
      router.push("/owner");
      router.refresh();
    } catch {
      setStatusMsg({ type: "err", text: "Network error while saving business." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
      <fieldset className="space-y-4">
        <legend className="text-lg font-bold text-slate-900">Core details</legend>
        <div>
          <label htmlFor="biz-name" className="block text-sm font-semibold text-slate-800">
            Business name <span aria-hidden="true">*</span>
          </label>
          <input
            id="biz-name"
            type="text"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="form-control mt-1"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="biz-cat" className="block text-sm font-semibold text-slate-800">
              Primary category <span aria-hidden="true">*</span>
            </label>
            <select
              id="biz-cat"
              required
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="form-control mt-1"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="biz-subcat" className="block text-sm font-semibold text-slate-800">
              Subcategory (optional)
            </label>
            <span id="biz-subcat-hint" className="block text-xs text-slate-500">
              Example: Dental Clinic, Bakery, Electrician
            </span>
            <input
              id="biz-subcat"
              type="text"
              aria-describedby="biz-subcat-hint"
              value={subcategoryName}
              onChange={(e) => setSubcategoryName(e.target.value)}
              className="form-control mt-1"
            />
          </div>
        </div>

        <div>
          <label htmlFor="biz-desc" className="block text-sm font-semibold text-slate-800">
            Description
          </label>
          <textarea
            id="biz-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="form-control mt-1"
          />
        </div>
      </fieldset>

      <fieldset className="space-y-4 border-t border-slate-200 pt-6">
        <legend className="text-lg font-bold text-slate-900">Location &amp; address</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="biz-city" className="block text-sm font-semibold text-slate-800">
              City <span aria-hidden="true">*</span>
            </label>
            <select
              id="biz-city"
              required
              value={cityId}
              onChange={(e) => setCityId(e.target.value)}
              className="form-control mt-1"
            >
              {cities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="biz-locality" className="block text-sm font-semibold text-slate-800">
              Area / locality
            </label>
            <span id="biz-locality-hint" className="block text-xs text-slate-500">
              Example: Sevoke Road, Pradhan Nagar, Hakim Para
            </span>
            <input
              id="biz-locality"
              type="text"
              aria-describedby="biz-locality-hint"
              value={localityName}
              onChange={(e) => setLocalityName(e.target.value)}
              className="form-control mt-1"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label htmlFor="biz-address" className="block text-sm font-semibold text-slate-800">
              Street address
            </label>
            <input
              id="biz-address"
              type="text"
              autoComplete="street-address"
              value={addressLine}
              onChange={(e) => setAddressLine(e.target.value)}
              className="form-control mt-1"
            />
          </div>
          <div>
            <label htmlFor="biz-postcode" className="block text-sm font-semibold text-slate-800">
              PIN code (optional)
            </label>
            <input
              id="biz-postcode"
              type="text"
              inputMode="numeric"
              autoComplete="postal-code"
              value={postcode}
              onChange={(e) => setPostcode(e.target.value)}
              className="form-control mt-1"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="biz-lat" className="block text-sm font-semibold text-slate-800">
              Latitude (optional)
            </label>
            <input
              id="biz-lat"
              type="text"
              inputMode="decimal"
              value={latitude}
              onChange={(e) => setLatitude(e.target.value)}
              className="form-control mt-1"
            />
          </div>
          <div>
            <label htmlFor="biz-lon" className="block text-sm font-semibold text-slate-800">
              Longitude (optional)
            </label>
            <input
              id="biz-lon"
              type="text"
              inputMode="decimal"
              value={longitude}
              onChange={(e) => setLongitude(e.target.value)}
              className="form-control mt-1"
            />
          </div>
        </div>
      </fieldset>

      <fieldset className="space-y-4 border-t border-slate-200 pt-6">
        <legend className="text-lg font-bold text-slate-900">Contact, hours &amp; services</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="biz-phone" className="block text-sm font-semibold text-slate-800">
              Phone number
            </label>
            <input
              id="biz-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="form-control mt-1"
            />
          </div>
          <div>
            <label htmlFor="biz-whatsapp" className="block text-sm font-semibold text-slate-800">
              WhatsApp number
            </label>
            <input
              id="biz-whatsapp"
              type="tel"
              inputMode="tel"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              className="form-control mt-1"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="biz-email" className="block text-sm font-semibold text-slate-800">
              Business email
            </label>
            <input
              id="biz-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="form-control mt-1"
            />
          </div>
          <div>
            <label htmlFor="biz-website" className="block text-sm font-semibold text-slate-800">
              Website URL
            </label>
            <span id="biz-web-hint" className="block text-xs text-slate-500">
              Include https:// (e.g., https://example.com)
            </span>
            <input
              id="biz-website"
              type="url"
              aria-describedby="biz-web-hint"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="form-control mt-1"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="biz-hours" className="block text-sm font-semibold text-slate-800">
              Opening hours
            </label>
            <span id="biz-hours-hint" className="block text-xs text-slate-500">
              Example: Mon-Sat 09:00 AM - 09:00 PM
            </span>
            <input
              id="biz-hours"
              type="text"
              aria-describedby="biz-hours-hint"
              value={openingHours}
              onChange={(e) => setOpeningHours(e.target.value)}
              className="form-control mt-1"
            />
          </div>
          <div>
            <label htmlFor="biz-logo" className="block text-sm font-semibold text-slate-800">
              Logo image URL (optional)
            </label>
            <input
              id="biz-logo"
              type="url"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              className="form-control mt-1"
            />
          </div>
        </div>

        <div>
          <label htmlFor="biz-services" className="block text-sm font-semibold text-slate-800">
            Services offered (comma or line separated)
          </label>
          <textarea
            id="biz-services"
            value={servicesText}
            onChange={(e) => setServicesText(e.target.value)}
            className="form-control mt-1"
          />
        </div>
      </fieldset>

      {statusMsg && (
        <div
          role="status"
          className={`rounded-lg p-3 text-sm ${
            statusMsg.type === "ok" ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      <div className="flex flex-wrap justify-end gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="min-h-11 rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="min-h-11 rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
        >
          {submitting
            ? "Saving..."
            : mode === "edit"
              ? "Save changes"
              : "Submit business listing"}
        </button>
      </div>
    </form>
  );
}
