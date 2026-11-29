"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, MessageSquare, ShieldCheck, Star } from "lucide-react";

interface BusinessActionsProps {
  businessId: string;
  businessName: string;
  isClaimed: boolean;
  isFavorited: boolean;
  user: { id: string; name: string; email: string } | null;
}

export function BusinessActionsClient({
  businessId,
  businessName,
  isClaimed,
  isFavorited: initialFavorited,
  user,
}: BusinessActionsProps) {
  const router = useRouter();
  const claimDialogRef = useRef<HTMLDialogElement>(null);

  const [favorited, setFavorited] = useState(initialFavorited);
  const [favMsg, setFavMsg] = useState("");

  // Review state
  const [reviewerName, setReviewerName] = useState(user?.name || "");
  const [rating, setRating] = useState("5");
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [reviewStatus, setReviewStatus] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [reviewBusy, setReviewBusy] = useState(false);

  // Enquiry state
  const [senderName, setSenderName] = useState(user?.name || "");
  const [senderPhone, setSenderPhone] = useState("");
  const [senderEmail, setSenderEmail] = useState(user?.email || "");
  const [enquiryMsg, setEnquiryMsg] = useState("");
  const [enquiryStatus, setEnquiryStatus] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [enquiryBusy, setEnquiryBusy] = useState(false);

  // Claim state
  const [proofContact, setProofContact] = useState("");
  const [verificationNotes, setVerificationNotes] = useState("");
  const [claimStatus, setClaimStatus] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [claimBusy, setClaimBusy] = useState(false);

  async function toggleFavorite() {
    setFavMsg("");
    const res = await fetch("/api/favorites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ businessId }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFavMsg(data.error || "Sign in to save favorites.");
      return;
    }
    setFavorited(Boolean(data.favorited));
  }

  async function submitReview(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setReviewStatus(null);
    setReviewBusy(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessId,
          reviewerName: user?.name || reviewerName,
          rating: Number(rating),
          title: reviewTitle,
          comment: reviewComment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReviewStatus({ type: "err", text: data.error || "Failed to post review." });
        return;
      }
      setReviewTitle("");
      setReviewComment("");
      setReviewStatus({ type: "ok", text: "Thank you! Your review is now live." });
      router.refresh();
    } finally {
      setReviewBusy(false);
    }
  }

  async function submitEnquiry(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setEnquiryStatus(null);
    setEnquiryBusy(true);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessId,
          senderName,
          senderPhone,
          senderEmail,
          message: enquiryMsg,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEnquiryStatus({ type: "err", text: data.error || "Failed to send enquiry." });
        return;
      }
      setEnquiryMsg("");
      setEnquiryStatus({ type: "ok", text: "Enquiry sent! The business owner can view it in their portal." });
    } finally {
      setEnquiryBusy(false);
    }
  }

  async function submitClaim(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setClaimStatus(null);
    setClaimBusy(true);
    try {
      const res = await fetch("/api/claims", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessId,
          proofContact,
          verificationNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setClaimStatus({ type: "err", text: data.error || "Failed to submit claim." });
        return;
      }
      setClaimStatus({
        type: "ok",
        text: "Claim submitted! An admin will verify your ownership shortly.",
      });
      setTimeout(() => {
        claimDialogRef.current?.close();
        router.refresh();
      }, 1200);
    } finally {
      setClaimBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Save & Claim action bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <button
          type="button"
          onClick={toggleFavorite}
          aria-pressed={favorited}
          className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold ${
            favorited
              ? "border-rose-300 bg-rose-50 text-rose-700"
              : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          <Heart className={`h-4 w-4 ${favorited ? "fill-rose-600" : ""}`} aria-hidden="true" />
          <span>{favorited ? "Saved" : "Save listing"}</span>
        </button>

        {!isClaimed && (
          <button
            type="button"
            onClick={() => claimDialogRef.current?.showModal()}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-blue-700 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-800 hover:bg-blue-100"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Is this your business? Claim listing</span>
          </button>
        )}

        {favMsg && (
          <span role="status" className="text-xs text-red-700">
            {favMsg}{" "}
            <Link href="/login" className="underline">
              Sign in
            </Link>
          </span>
        )}
      </div>

      {/* Send Enquiry Form */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <MessageSquare className="h-5 w-5 text-blue-700" aria-hidden="true" />
          Send an enquiry to {businessName}
        </h2>
        <form onSubmit={submitEnquiry} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="enq-name" className="block text-xs font-semibold text-slate-700">
                Your name <span aria-hidden="true">*</span>
              </label>
              <input
                id="enq-name"
                type="text"
                required
                autoComplete="name"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                className="form-control mt-1"
              />
            </div>
            <div>
              <label htmlFor="enq-phone" className="block text-xs font-semibold text-slate-700">
                Phone / WhatsApp <span aria-hidden="true">*</span>
              </label>
              <input
                id="enq-phone"
                type="tel"
                inputMode="tel"
                required
                autoComplete="tel"
                value={senderPhone}
                onChange={(e) => setSenderPhone(e.target.value)}
                className="form-control mt-1"
              />
            </div>
          </div>
          <div>
            <label htmlFor="enq-email" className="block text-xs font-semibold text-slate-700">
              Email (optional)
            </label>
            <input
              id="enq-email"
              type="email"
              autoComplete="email"
              value={senderEmail}
              onChange={(e) => setSenderEmail(e.target.value)}
              className="form-control mt-1"
            />
          </div>
          <div>
            <label htmlFor="enq-msg" className="block text-xs font-semibold text-slate-700">
              Message <span aria-hidden="true">*</span>
            </label>
            <textarea
              id="enq-msg"
              required
              minLength={5}
              placeholder="Ask about availability, pricing, or appointments..."
              value={enquiryMsg}
              onChange={(e) => setEnquiryMsg(e.target.value)}
              className="form-control mt-1"
            />
          </div>
          {enquiryStatus && (
            <div
              role="status"
              className={`rounded-lg p-3 text-sm ${
                enquiryStatus.type === "ok"
                  ? "bg-emerald-50 text-emerald-800"
                  : "bg-red-50 text-red-800"
              }`}
            >
              {enquiryStatus.text}
            </div>
          )}
          <button
            type="submit"
            disabled={enquiryBusy}
            className="inline-flex min-h-11 items-center rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
          >
            {enquiryBusy ? "Sending..." : "Send enquiry"}
          </button>
        </form>
      </section>

      {/* Write a Review Form */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <Star className="h-5 w-5 text-amber-500" aria-hidden="true" />
          Write a review
        </h2>
        <form onSubmit={submitReview} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="rev-name" className="block text-xs font-semibold text-slate-700">
                Your name <span aria-hidden="true">*</span>
              </label>
              <input
                id="rev-name"
                type="text"
                required
                value={user?.name || reviewerName}
                readOnly={Boolean(user)}
                onChange={(e) => setReviewerName(e.target.value)}
                className="form-control mt-1"
              />
            </div>
            <div>
              <label htmlFor="rev-rating" className="block text-xs font-semibold text-slate-700">
                Rating <span aria-hidden="true">*</span>
              </label>
              <select
                id="rev-rating"
                value={rating}
                onChange={(e) => setRating(e.target.value)}
                className="form-control mt-1"
              >
                <option value="5">5 - Excellent</option>
                <option value="4">4 - Good</option>
                <option value="3">3 - Average</option>
                <option value="2">2 - Below average</option>
                <option value="1">1 - Poor</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="rev-title" className="block text-xs font-semibold text-slate-700">
              Headline (optional)
            </label>
            <input
              id="rev-title"
              type="text"
              value={reviewTitle}
              onChange={(e) => setReviewTitle(e.target.value)}
              className="form-control mt-1"
            />
          </div>
          <div>
            <label htmlFor="rev-comment" className="block text-xs font-semibold text-slate-700">
              Review <span aria-hidden="true">*</span>
            </label>
            <textarea
              id="rev-comment"
              required
              minLength={5}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              className="form-control mt-1"
            />
          </div>
          {reviewStatus && (
            <div
              role="status"
              className={`rounded-lg p-3 text-sm ${
                reviewStatus.type === "ok"
                  ? "bg-emerald-50 text-emerald-800"
                  : "bg-red-50 text-red-800"
              }`}
            >
              {reviewStatus.text}
            </div>
          )}
          <button
            type="submit"
            disabled={reviewBusy}
            className="inline-flex min-h-11 items-center rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {reviewBusy ? "Submitting..." : "Post review"}
          </button>
        </form>
      </section>

      {/* Native <dialog> for Claim Business */}
      <dialog ref={claimDialogRef} aria-labelledby="claim-dialog-title">
        <div className="p-6">
          <h1 id="claim-dialog-title" className="text-xl font-bold text-slate-900">
            Claim {businessName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Verify ownership to update your contact details, opening hours, services, and reply to
            reviews.
          </p>

          {!user ? (
            <div className="mt-5 space-y-4">
              <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-900">
                Please sign in or register as a Business Owner first so we can link this listing to
                your account.
              </p>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  autoFocus
                  onClick={() => claimDialogRef.current?.close()}
                  className="min-h-10 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <Link
                  href="/login"
                  className="inline-flex min-h-10 items-center rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white"
                >
                  Sign in to claim
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={submitClaim} className="mt-4 space-y-4">
              <div>
                <label htmlFor="claim-proof" className="block text-xs font-semibold text-slate-700">
                  Business phone, email, or GST/trade license note <span aria-hidden="true">*</span>
                </label>
                <input
                  id="claim-proof"
                  type="text"
                  required
                  value={proofContact}
                  onChange={(e) => setProofContact(e.target.value)}
                  className="form-control mt-1"
                />
              </div>
              <div>
                <label htmlFor="claim-notes" className="block text-xs font-semibold text-slate-700">
                  How are you associated with this business? <span aria-hidden="true">*</span>
                </label>
                <textarea
                  id="claim-notes"
                  required
                  minLength={10}
                  value={verificationNotes}
                  onChange={(e) => setVerificationNotes(e.target.value)}
                  className="form-control mt-1"
                />
              </div>
              {claimStatus && (
                <div
                  role="status"
                  className={`rounded-lg p-3 text-sm ${
                    claimStatus.type === "ok"
                      ? "bg-emerald-50 text-emerald-800"
                      : "bg-red-50 text-red-800"
                  }`}
                >
                  {claimStatus.text}
                </div>
              )}
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  autoFocus
                  onClick={() => claimDialogRef.current?.close()}
                  className="min-h-10 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={claimBusy}
                  className="min-h-10 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
                >
                  {claimBusy ? "Submitting..." : "Submit claim"}
                </button>
              </div>
            </form>
          )}
        </div>
      </dialog>
    </div>
  );
}
