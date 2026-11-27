"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Bookmark, CheckCircle2, MessageSquarePlus, ShieldCheck, Star } from "lucide-react";

interface ReviewItem {
  id: string;
  reviewerName: string;
  rating: number;
  title: string | null;
  comment: string;
  ownerReply: string | null;
  createdAt: string;
}

interface Props {
  businessId: string;
  businessName: string;
  verificationStatus: string;
  user: { id: string; name: string; email: string; role: string } | null;
  initialFavorited: boolean;
  userClaimStatus: string | null;
  reviews: ReviewItem[];
}

export function BusinessProfileClient({
  businessId,
  businessName,
  verificationStatus,
  user,
  initialFavorited,
  userClaimStatus,
  reviews,
}: Props) {
  const router = useRouter();
  const claimDialogRef = useRef<HTMLDialogElement>(null);
  const claimTitleId = useId();

  const [favorited, setFavorited] = useState(initialFavorited);
  const [claimStatus, setClaimStatus] = useState(userClaimStatus);

  // Review state
  const [reviewerName, setReviewerName] = useState(user?.name || "");
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [comment, setComment] = useState("");
  const [reviewMessage, setReviewMessage] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewLoading, setReviewLoading] = useState(false);

  // Enquiry state
  const [senderName, setSenderName] = useState(user?.name || "");
  const [senderPhone, setSenderPhone] = useState("");
  const [senderEmail, setSenderEmail] = useState(user?.email || "");
  const [enquiryText, setEnquiryText] = useState("");
  const [enquiryMessage, setEnquiryMessage] = useState<string | null>(null);
  const [enquiryError, setEnquiryError] = useState<string | null>(null);
  const [enquiryLoading, setEnquiryLoading] = useState(false);

  // Claim state
  const [proofContact, setProofContact] = useState("");
  const [verificationNotes, setVerificationNotes] = useState("");
  const [claimFeedback, setClaimFeedback] = useState<string | null>(null);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claimLoading, setClaimLoading] = useState(false);

  useEffect(() => {
    fetch(`/api/businesses/${businessId}/track`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event: "view" }),
    }).catch(() => {});

    const onTrackClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest?.("[data-track]");
      const ev = target?.getAttribute("data-track");
      if (ev === "call" || ev === "whatsapp") {
        fetch(`/api/businesses/${businessId}/track`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ event: ev }),
        }).catch(() => {});
      }
    };
    document.addEventListener("click", onTrackClick);
    return () => document.removeEventListener("click", onTrackClick);
  }, [businessId]);

  async function toggleFavorite() {
    if (!user) {
      router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    const res = await fetch("/api/favorites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ businessId }),
    });
    if (res.ok) {
      const data = await res.json();
      setFavorited(Boolean(data.saved));
    }
  }

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    setReviewLoading(true);
    setReviewError(null);
    setReviewMessage(null);
    try {
      const res = await fetch(`/api/businesses/${businessId}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reviewerName,
          rating,
          title: reviewTitle,
          comment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReviewError(data.error || "Could not submit review");
      } else {
        setReviewMessage("Thank you! Your review has been published.");
        setReviewTitle("");
        setComment("");
        router.refresh();
      }
    } finally {
      setReviewLoading(false);
    }
  }

  async function submitEnquiry(e: React.FormEvent) {
    e.preventDefault();
    setEnquiryLoading(true);
    setEnquiryError(null);
    setEnquiryMessage(null);
    try {
      const res = await fetch(`/api/businesses/${businessId}/enquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderName,
          senderPhone,
          senderEmail,
          message: enquiryText,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEnquiryError(data.error || "Could not send enquiry");
      } else {
        setEnquiryMessage("Enquiry sent! The business owner can view and respond to your lead.");
        setEnquiryText("");
      }
    } finally {
      setEnquiryLoading(false);
    }
  }

  async function submitClaim(e: React.FormEvent) {
    e.preventDefault();
    setClaimLoading(true);
    setClaimError(null);
    setClaimFeedback(null);
    try {
      const res = await fetch(`/api/businesses/${businessId}/claim`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proofContact, verificationNotes }),
      });
      const data = await res.json();
      if (!res.ok) {
        setClaimError(data.error || "Could not submit claim");
      } else {
        setClaimStatus("PENDING");
        setClaimFeedback("Claim submitted! Our admin team will verify your details shortly.");
      }
    } finally {
      setClaimLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Save & Claim Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleFavorite}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium ${
              favorited
                ? "border-teal-600 bg-teal-50 text-teal-800"
                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Bookmark className="h-4 w-4" aria-hidden="true" />
            {favorited ? "Saved" : "Save Business"}
          </button>
        </div>

        {verificationStatus !== "CLAIMED" && (
          <div>
            {claimStatus ? (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Claim status: {claimStatus}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
                    return;
                  }
                  claimDialogRef.current?.showModal();
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                Claim This Business
              </button>
            )}
          </div>
        )}
      </div>

      {/* Send Enquiry Form */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <MessageSquarePlus className="h-5 w-5 text-teal-700" aria-hidden="true" />
          Send an Enquiry to {businessName}
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Ask about availability, pricing, or book a callback.
        </p>

        <form onSubmit={submitEnquiry} className="mt-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="enq-name" className="block text-xs font-semibold text-slate-700">
                Your Name
              </label>
              <input
                id="enq-name"
                required
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="enq-phone" className="block text-xs font-semibold text-slate-700">
                Phone / WhatsApp
              </label>
              <input
                id="enq-phone"
                required
                type="tel"
                value={senderPhone}
                onChange={(e) => setSenderPhone(e.target.value)}
                placeholder="+91 98..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="enq-email" className="block text-xs font-semibold text-slate-700">
                Email (optional)
              </label>
              <input
                id="enq-email"
                type="email"
                value={senderEmail}
                onChange={(e) => setSenderEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="enq-msg" className="block text-xs font-semibold text-slate-700">
              Message
            </label>
            <textarea
              id="enq-msg"
              required
              rows={3}
              value={enquiryText}
              onChange={(e) => setEnquiryText(e.target.value)}
              placeholder="Hi, I'd like to know more about your services..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          {enquiryError && <p className="text-xs font-medium text-red-600">{enquiryError}</p>}
          {enquiryMessage && <p className="text-xs font-medium text-emerald-700">{enquiryMessage}</p>}

          <button
            type="submit"
            disabled={enquiryLoading}
            className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {enquiryLoading ? "Sending..." : "Send Enquiry"}
          </button>
        </form>
      </section>

      {/* Customer Reviews */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">
          Customer Reviews ({reviews.length})
        </h2>

        {reviews.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">
            No reviews yet. Be the first to share your experience.
          </p>
        ) : (
          <ul className="mt-4 space-y-4">
            {reviews.map((rev) => (
              <li key={rev.id} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900">{rev.reviewerName}</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                    <Star className="h-3 w-3 fill-amber-500 text-amber-600" aria-hidden="true" />
                    {rev.rating} / 5
                  </span>
                </div>
                {rev.title && (
                  <p className="mt-1 text-sm font-semibold text-slate-800">{rev.title}</p>
                )}
                <p className="mt-1 text-sm text-slate-700">{rev.comment}</p>
                {rev.ownerReply && (
                  <div className="mt-3 rounded-lg border-l-2 border-teal-600 bg-white p-3 text-xs text-slate-700">
                    <p className="font-semibold text-teal-800">Response from owner</p>
                    <p className="mt-0.5">{rev.ownerReply}</p>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        <form onSubmit={submitReview} className="mt-6 space-y-3 border-t border-slate-100 pt-5">
          <h3 className="text-sm font-bold text-slate-900">Write a Review</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="rev-name" className="block text-xs font-semibold text-slate-700">
                Your Name
              </label>
              <input
                id="rev-name"
                required
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="rev-rating" className="block text-xs font-semibold text-slate-700">
                Rating
              </label>
              <select
                id="rev-rating"
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value={5}>5 Stars - Excellent</option>
                <option value={4}>4 Stars - Very Good</option>
                <option value={3}>3 Stars - Average</option>
                <option value={2}>2 Stars - Poor</option>
                <option value={1}>1 Star - Very Poor</option>
              </select>
            </div>
            <div>
              <label htmlFor="rev-title" className="block text-xs font-semibold text-slate-700">
                Headline (optional)
              </label>
              <input
                id="rev-title"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="rev-comment" className="block text-xs font-semibold text-slate-700">
              Your Review
            </label>
            <textarea
              id="rev-comment"
              required
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share details about service quality, pricing, or location..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          {reviewError && <p className="text-xs font-medium text-red-600">{reviewError}</p>}
          {reviewMessage && <p className="text-xs font-medium text-emerald-700">{reviewMessage}</p>}

          <button
            type="submit"
            disabled={reviewLoading}
            className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {reviewLoading ? "Submitting..." : "Publish Review"}
          </button>
        </form>
      </section>

      {/* Native <dialog> for Claiming Business */}
      <dialog
        ref={claimDialogRef}
        aria-labelledby={claimTitleId}
        className="m-auto w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
      >
        <h1 id={claimTitleId} className="text-xl font-bold text-slate-900">
          Claim {businessName}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Verify your connection to manage this listing, upload photos, and reply to reviews.
        </p>

        {!user ? (
          <div className="mt-4">
            <Link
              href="/login"
              className="inline-block rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white"
            >
              Sign in to continue
            </Link>
          </div>
        ) : (
          <form onSubmit={submitClaim} className="mt-4 space-y-3">
            <div>
              <label htmlFor="claim-proof" className="block text-xs font-semibold text-slate-700">
                Business Phone or Official Email
              </label>
              <input
                id="claim-proof"
                required
                autoFocus
                value={proofContact}
                onChange={(e) => setProofContact(e.target.value)}
                placeholder="e.g. +91 98320 XXXXX or owner@business.in"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="claim-notes" className="block text-xs font-semibold text-slate-700">
                Verification Notes
              </label>
              <textarea
                id="claim-notes"
                required
                rows={3}
                value={verificationNotes}
                onChange={(e) => setVerificationNotes(e.target.value)}
                placeholder="Your role (Owner / Manager) and any GST, signage, or callback preference..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            {claimError && <p className="text-xs font-medium text-red-600">{claimError}</p>}
            {claimFeedback && <p className="text-xs font-medium text-emerald-700">{claimFeedback}</p>}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => claimDialogRef.current?.close()}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={claimLoading || claimStatus === "PENDING"}
                className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
              >
                {claimLoading ? "Submitting..." : "Submit Claim"}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </div>
  );
}
