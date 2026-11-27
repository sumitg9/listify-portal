"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  BarChart3,
  Bookmark,
  CheckCircle2,
  Crown,
  ExternalLink,
  MessageSquare,
  PlusCircle,
  Star,
  Store,
} from "lucide-react";
import { PLAN_TIERS } from "@/lib/constants";

interface OwnerBusiness {
  id: string;
  name: string;
  slug: string;
  description: string;
  listingStatus: string;
  verificationStatus: string;
  planTier: string;
  viewCount: number;
  callCount: number;
  whatsappCount: number;
  categoryName: string;
  cityName: string;
  localityName: string;
  addressLine: string;
  postcode: string;
  phone: string;
  whatsapp: string;
  email: string;
  website: string;
  openingHours: string;
  services: { name: string; priceLabel: string }[];
  enquiries: {
    id: string;
    senderName: string;
    senderPhone: string;
    senderEmail: string | null;
    message: string;
    status: string;
    createdAt: string;
  }[];
  reviews: {
    id: string;
    reviewerName: string;
    rating: number;
    comment: string;
    ownerReply: string | null;
    createdAt: string;
  }[];
}

interface Props {
  user: { id: string; name: string; email: string; role: string };
  initialTab: string;
  cities: { id: string; name: string; slug: string }[];
  categories: { id: string; name: string; slug: string }[];
  ownerships: { id: string; claimStatus: string; business: OwnerBusiness }[];
  favorites: { id: string; businessName: string; slug: string; cityName: string }[];
}

export function OwnerPortalClient({
  user,
  initialTab,
  cities,
  categories,
  ownerships,
  favorites,
}: Props) {
  const router = useRouter();
  const [tab, setTab] = useState(initialTab);
  const [editingId, setEditingId] = useState<string | null>(
    ownerships[0]?.business.id || null
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Add business form state
  const [newName, setNewName] = useState("");
  const [newCatId, setNewCatId] = useState(categories[0]?.id || "");
  const [newCityId, setNewCityId] = useState(
    cities.find((c) => c.slug === "siliguri")?.id || cities[0]?.id || ""
  );
  const [newLocality, setNewLocality] = useState("");
  const [newAddress, setNewAddress] = useState("");
  const [newPostcode, setNewPostcode] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newWhatsapp, setNewWhatsapp] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newWebsite, setNewWebsite] = useState("");
  const [newHours, setNewHours] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newService, setNewService] = useState("");
  const [creating, setCreating] = useState(false);

  // Edit business form state
  const selectedOwnership = ownerships.find((o) => o.business.id === editingId);
  const [editDesc, setEditDesc] = useState(selectedOwnership?.business.description || "");
  const [editAddr, setEditAddr] = useState(selectedOwnership?.business.addressLine || "");
  const [editPhone, setEditPhone] = useState(selectedOwnership?.business.phone || "");
  const [editWhatsapp, setEditWhatsapp] = useState(selectedOwnership?.business.whatsapp || "");
  const [editWebsite, setEditWebsite] = useState(selectedOwnership?.business.website || "");
  const [editHours, setEditHours] = useState(selectedOwnership?.business.openingHours || "");
  const [editPhotoUrl, setEditPhotoUrl] = useState("");
  const [replyText, setReplyText] = useState<Record<string, string>>({});

  function selectBusinessForEdit(biz: OwnerBusiness) {
    setEditingId(biz.id);
    setEditDesc(biz.description);
    setEditAddr(biz.addressLine);
    setEditPhone(biz.phone);
    setEditWhatsapp(biz.whatsapp);
    setEditWebsite(biz.website);
    setEditHours(biz.openingHours);
    setEditPhotoUrl("");
    setFeedback(null);
    setErrorMsg(null);
  }

  async function handleCreateBusiness(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setFeedback(null);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/businesses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName,
          categoryId: newCatId,
          cityId: newCityId,
          localityName: newLocality,
          addressLine: newAddress,
          postcode: newPostcode,
          phone: newPhone,
          whatsapp: newWhatsapp || newPhone,
          email: newEmail,
          website: newWebsite,
          openingHours: newHours,
          description: newDesc,
          services: newService ? [{ name: newService }] : [],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Could not submit listing");
        return;
      }
      setFeedback(
        user.role === "ADMIN"
          ? `Published "${data.business.name}" immediately.`
          : `Submitted "${data.business.name}"! It is now in the Admin Verification Queue.`
      );
      setNewName("");
      setNewLocality("");
      setNewAddress("");
      setNewDesc("");
      setNewPhone("");
      setNewWhatsapp("");
      setNewService("");
      setTab("businesses");
      router.refresh();
    } finally {
      setCreating(false);
    }
  }

  async function handleUpdateBusiness(e: React.FormEvent) {
    e.preventDefault();
    if (!editingId) return;
    setFeedback(null);
    setErrorMsg(null);
    const res = await fetch(`/api/businesses/${editingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        description: editDesc,
        addressLine: editAddr,
        phone: editPhone,
        whatsapp: editWhatsapp,
        website: editWebsite,
        openingHours: editHours,
        photoUrl: editPhotoUrl || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Update failed");
      return;
    }
    setEditPhotoUrl("");
    setFeedback("Business profile updated successfully.");
    router.refresh();
  }

  async function handlePlanUpgrade(businessId: string, planTier: "FREE" | "PREMIUM" | "FEATURED") {
    setFeedback(null);
    setErrorMsg(null);
    const res = await fetch("/api/owner/subscription", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ businessId, planTier }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Plan update failed");
      return;
    }
    setFeedback(`Plan updated to ${planTier}!`);
    router.refresh();
  }

  async function handleEnquiryStatus(businessId: string, enquiryId: string, status: string) {
    await fetch(`/api/businesses/${businessId}/enquiries`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enquiryId, status }),
    });
    router.refresh();
  }

  async function handleReplyReview(businessId: string, reviewId: string) {
    const ownerReply = replyText[reviewId];
    if (!ownerReply?.trim()) return;
    const res = await fetch(`/api/businesses/${businessId}/reviews`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reviewId, ownerReply }),
    });
    if (res.ok) {
      setReplyText((prev) => ({ ...prev, [reviewId]: "" }));
      setFeedback("Review reply posted.");
      router.refresh();
    }
  }

  const allEnquiries = ownerships.flatMap((o) =>
    o.business.enquiries.map((e) => ({ ...e, businessName: o.business.name, businessId: o.business.id }))
  );
  const allReviews = ownerships.flatMap((o) =>
    o.business.reviews.map((r) => ({ ...r, businessName: o.business.name, businessId: o.business.id }))
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 tabIndex={-1} className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Business Owner Portal
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Signed in as <strong>{user.name}</strong> ({user.email})
          </p>
        </div>
        <Link
          href="/search"
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Search Directory to Claim Listing
        </Link>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: "businesses", label: `My Businesses (${ownerships.length})`, icon: Store },
          { id: "add", label: "Add New Business", icon: PlusCircle },
          { id: "enquiries", label: `Enquiries (${allEnquiries.length})`, icon: MessageSquare },
          { id: "reviews", label: `Reviews (${allReviews.length})`, icon: Star },
          { id: "favorites", label: `Saved (${favorites.length})`, icon: Bookmark },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                active
                  ? "bg-teal-700 text-white"
                  : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {t.label}
            </button>
          );
        })}
      </div>

      {feedback && (
        <div role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          {feedback}
        </div>
      )}
      {errorMsg && (
        <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
          {errorMsg}
        </div>
      )}

      {/* TAB: MY BUSINESSES */}
      {tab === "businesses" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            {ownerships.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center">
                <p className="text-sm font-semibold text-slate-800">
                  You don&apos;t manage any business listings yet.
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Add a new business or claim an existing Siliguri listing.
                </p>
                <button
                  type="button"
                  onClick={() => setTab("add")}
                  className="mt-4 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white"
                >
                  + Add New Business
                </button>
              </div>
            ) : (
              ownerships.map((o) => {
                const b = o.business;
                const isSelected = b.id === editingId;
                return (
                  <div
                    key={o.id}
                    className={`rounded-2xl border bg-white p-5 shadow-sm ${
                      isSelected ? "border-teal-600 ring-1 ring-teal-500" : "border-slate-200"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                        Listing: {b.listingStatus}
                      </span>
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                        {b.planTier} Plan
                      </span>
                    </div>

                    <h2 className="mt-2.5 text-lg font-bold text-slate-900">{b.name}</h2>
                    <p className="text-xs text-slate-500">
                      {b.categoryName} &middot; {b.localityName ? `${b.localityName}, ` : ""}
                      {b.cityName}
                    </p>

                    <dl className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center text-xs">
                      <div>
                        <dt className="text-slate-500">Views</dt>
                        <dd className="font-bold text-slate-900">{b.viewCount}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Calls</dt>
                        <dd className="font-bold text-slate-900">{b.callCount}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">WhatsApp</dt>
                        <dd className="font-bold text-slate-900">{b.whatsappCount}</dd>
                      </div>
                    </dl>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                      {o.claimStatus === "APPROVED" ? (
                        <button
                          type="button"
                          onClick={() => selectBusinessForEdit(b)}
                          className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                          Manage &amp; Edit
                        </button>
                      ) : (
                        <span className="text-xs font-semibold text-amber-700">
                          Claim {o.claimStatus}
                        </span>
                      )}

                      <Link
                        href={`/business/${b.slug}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
                      >
                        Public Profile <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Right side: Edit + Plan Upgrade */}
          {selectedOwnership && selectedOwnership.claimStatus === "APPROVED" && (
            <div className="space-y-6 lg:col-span-7">
              <form
                onSubmit={handleUpdateBusiness}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                  <BarChart3 className="h-5 w-5 text-teal-700" aria-hidden="true" />
                  Edit {selectedOwnership.business.name}
                </h2>

                <div className="mt-4 space-y-3">
                  <div>
                    <label htmlFor="ed-desc" className="block text-xs font-semibold text-slate-700">
                      Description
                    </label>
                    <textarea
                      id="ed-desc"
                      rows={3}
                      value={editDesc}
                      onChange={(e) => setEditDesc(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="ed-addr" className="block text-xs font-semibold text-slate-700">
                        Address
                      </label>
                      <input
                        id="ed-addr"
                        value={editAddr}
                        onChange={(e) => setEditAddr(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="ed-hours" className="block text-xs font-semibold text-slate-700">
                        Opening Hours
                      </label>
                      <input
                        id="ed-hours"
                        value={editHours}
                        onChange={(e) => setEditHours(e.target.value)}
                        placeholder="e.g. 9:00 AM - 9:00 PM"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="ed-phone" className="block text-xs font-semibold text-slate-700">
                        Phone
                      </label>
                      <input
                        id="ed-phone"
                        value={editPhone}
                        onChange={(e) => setEditPhone(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="ed-wa" className="block text-xs font-semibold text-slate-700">
                        WhatsApp
                      </label>
                      <input
                        id="ed-wa"
                        value={editWhatsapp}
                        onChange={(e) => setEditWhatsapp(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="ed-web" className="block text-xs font-semibold text-slate-700">
                        Website URL
                      </label>
                      <input
                        id="ed-web"
                        type="url"
                        value={editWebsite}
                        onChange={(e) => setEditWebsite(e.target.value)}
                        placeholder="https://..."
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="ed-photo" className="block text-xs font-semibold text-slate-700">
                        Add Photo URL (optional)
                      </label>
                      <input
                        id="ed-photo"
                        type="url"
                        value={editPhotoUrl}
                        onChange={(e) => setEditPhotoUrl(e.target.value)}
                        placeholder="https://..."
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  className="mt-5 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
                >
                  Save Changes
                </button>
              </form>

              {/* Subscription Upgrade */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                  <Crown className="h-5 w-5 text-amber-500" aria-hidden="true" />
                  Listing Plan ({selectedOwnership.business.planTier})
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Upgrade to unlock Verified badge, gallery showcase, or Featured homepage placement.
                </p>

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  {Object.values(PLAN_TIERS).map((plan) => {
                    const current = selectedOwnership.business.planTier === plan.key;
                    return (
                      <div
                        key={plan.key}
                        className={`rounded-xl border p-4 ${
                          current ? "border-teal-600 bg-teal-50/40" : "border-slate-200"
                        }`}
                      >
                        <p className="text-sm font-bold text-slate-900">{plan.name}</p>
                        <p className="mt-1 text-xl font-extrabold text-slate-900">
                          ₹{plan.priceInr.toLocaleString("en-IN")}
                        </p>
                        <p className="text-[11px] text-slate-500">{plan.period}</p>
                        <button
                          type="button"
                          disabled={current}
                          onClick={() =>
                            handlePlanUpgrade(
                              selectedOwnership.business.id,
                              plan.key as "FREE" | "PREMIUM" | "FEATURED"
                            )
                          }
                          className={`mt-3 w-full rounded-lg px-3 py-1.5 text-xs font-semibold ${
                            current
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-900 text-white hover:bg-slate-800"
                          }`}
                        >
                          {current ? "Current Plan" : `Activate ${plan.name}`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: ADD NEW BUSINESS */}
      {tab === "add" && (
        <form
          onSubmit={handleCreateBusiness}
          className="mt-6 max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
        >
          <h2 className="text-xl font-bold text-slate-900">List a New Business</h2>
          <p className="mt-1 text-xs text-slate-500">
            Free basic listing. Owner submissions go through quick admin approval before going live.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="new-name" className="block text-xs font-semibold text-slate-700">
                Business Name *
              </label>
              <input
                id="new-name"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Himalayan Coffee Roasters"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="new-cat" className="block text-xs font-semibold text-slate-700">
                Category *
              </label>
              <select
                id="new-cat"
                value={newCatId}
                onChange={(e) => setNewCatId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="new-city" className="block text-xs font-semibold text-slate-700">
                City *
              </label>
              <select
                id="new-city"
                value={newCityId}
                onChange={(e) => setNewCityId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="new-loc" className="block text-xs font-semibold text-slate-700">
                Locality / Area
              </label>
              <input
                id="new-loc"
                value={newLocality}
                onChange={(e) => setNewLocality(e.target.value)}
                placeholder="e.g. Sevoke Road, Pradhan Nagar"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="new-pin" className="block text-xs font-semibold text-slate-700">
                PIN Code
              </label>
              <input
                id="new-pin"
                value={newPostcode}
                onChange={(e) => setNewPostcode(e.target.value)}
                placeholder="734001"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="new-addr" className="block text-xs font-semibold text-slate-700">
                Street Address *
              </label>
              <input
                id="new-addr"
                required
                value={newAddress}
                onChange={(e) => setNewAddress(e.target.value)}
                placeholder="Shop No, Building, Street, Landmark"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="new-phone" className="block text-xs font-semibold text-slate-700">
                Phone Number *
              </label>
              <input
                id="new-phone"
                required
                type="tel"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="+91 98320 XXXXX"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="new-wa" className="block text-xs font-semibold text-slate-700">
                WhatsApp Number
              </label>
              <input
                id="new-wa"
                type="tel"
                value={newWhatsapp}
                onChange={(e) => setNewWhatsapp(e.target.value)}
                placeholder="Same as phone if blank"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="new-email" className="block text-xs font-semibold text-slate-700">
                Business Email
              </label>
              <input
                id="new-email"
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="new-web" className="block text-xs font-semibold text-slate-700">
                Website
              </label>
              <input
                id="new-web"
                type="url"
                value={newWebsite}
                onChange={(e) => setNewWebsite(e.target.value)}
                placeholder="https://..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="new-hours" className="block text-xs font-semibold text-slate-700">
                Opening Hours
              </label>
              <input
                id="new-hours"
                value={newHours}
                onChange={(e) => setNewHours(e.target.value)}
                placeholder="10:00 AM - 9:00 PM (Mon-Sat)"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="new-srv" className="block text-xs font-semibold text-slate-700">
                Key Service (optional)
              </label>
              <input
                id="new-srv"
                value={newService}
                onChange={(e) => setNewService(e.target.value)}
                placeholder="e.g. Home Delivery / Consultation"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="new-desc" className="block text-xs font-semibold text-slate-700">
                Business Description *
              </label>
              <textarea
                id="new-desc"
                required
                rows={3}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Describe what your business offers..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="mt-6 rounded-xl bg-teal-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {creating ? "Submitting..." : "Submit Business Listing"}
          </button>
        </form>
      )}

      {/* TAB: ENQUIRIES */}
      {tab === "enquiries" && (
        <div className="mt-6 space-y-4">
          {allEnquiries.length === 0 ? (
            <p className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No customer enquiries received yet.
            </p>
          ) : (
            allEnquiries.map((enq) => (
              <div key={enq.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {enq.senderName} &middot; {enq.senderPhone}
                    </p>
                    <p className="text-xs text-slate-500">For {enq.businessName}</p>
                  </div>
                  <select
                    aria-label="Enquiry status"
                    value={enq.status}
                    onChange={(e) =>
                      handleEnquiryStatus(enq.businessId, enq.id, e.target.value)
                    }
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold"
                  >
                    <option value="NEW">NEW</option>
                    <option value="CONTACTED">CONTACTED</option>
                    <option value="CLOSED">CLOSED</option>
                  </select>
                </div>
                <p className="mt-3 text-sm text-slate-700">{enq.message}</p>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: REVIEWS */}
      {tab === "reviews" && (
        <div className="mt-6 space-y-4">
          {allReviews.length === 0 ? (
            <p className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No customer reviews on your listings yet.
            </p>
          ) : (
            allReviews.map((rev) => (
              <div key={rev.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-slate-900">
                    {rev.reviewerName} on {rev.businessName}
                  </p>
                  <span className="text-xs font-semibold text-amber-700">
                    {rev.rating} / 5 Stars
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-700">{rev.comment}</p>
                {rev.ownerReply ? (
                  <p className="mt-3 rounded-lg bg-teal-50 p-3 text-xs text-teal-900">
                    <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                    Replied: {rev.ownerReply}
                  </p>
                ) : (
                  <div className="mt-3 flex gap-2">
                    <input
                      aria-label={`Reply to ${rev.reviewerName}`}
                      value={replyText[rev.id] || ""}
                      onChange={(e) =>
                        setReplyText((prev) => ({ ...prev, [rev.id]: e.target.value }))
                      }
                      placeholder="Write a thank-you or response..."
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleReplyReview(rev.businessId, rev.id)}
                      className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Post Reply
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: FAVORITES */}
      {tab === "favorites" && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {favorites.length === 0 ? (
            <p className="col-span-full rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No saved businesses yet.
            </p>
          ) : (
            favorites.map((f) => (
              <Link
                key={f.id}
                href={`/business/${f.slug}`}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-teal-400"
              >
                <p className="font-bold text-slate-900">{f.businessName}</p>
                <p className="mt-1 text-xs text-slate-500">{f.cityName}</p>
              </Link>
            ))
          )}
        </div>
      )}
    </div>
  );
}
