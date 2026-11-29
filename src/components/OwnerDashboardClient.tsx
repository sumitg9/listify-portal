"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function EnquiryStatusControl({
  enquiryId,
  initialStatus,
}: {
  enquiryId: string;
  initialStatus: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [saving, setSaving] = useState(false);

  async function updateStatus(next: string) {
    setStatus(next);
    setSaving(true);
    try {
      await fetch("/api/enquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enquiryId, status: next }),
      });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <select
      aria-label="Enquiry status"
      value={status}
      disabled={saving}
      onChange={(e) => updateStatus(e.target.value)}
      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
    >
      <option value="NEW">New</option>
      <option value="CONTACTED">Contacted</option>
      <option value="CLOSED">Closed</option>
    </select>
  );
}

export function ReviewReplyForm({
  reviewId,
  existingReply,
}: {
  reviewId: string;
  existingReply: string | null;
}) {
  const router = useRouter();
  const [reply, setReply] = useState(existingReply || "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function submitReply(e: React.FormEvent) {
    e.preventDefault();
    if (!reply.trim()) return;
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch("/api/reviews", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewId, ownerReply: reply }),
      });
      if (res.ok) {
        setMsg("Reply saved.");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submitReply} className="mt-3 flex flex-wrap gap-2">
      <input
        type="text"
        aria-label="Reply to customer review"
        placeholder="Write an owner response..."
        value={reply}
        onChange={(e) => setReply(e.target.value)}
        className="min-h-10 flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
      />
      <button
        type="submit"
        disabled={busy}
        className="min-h-10 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
      >
        {busy ? "Saving..." : existingReply ? "Update reply" : "Reply"}
      </button>
      {msg && <span className="self-center text-xs text-emerald-700">{msg}</span>}
    </form>
  );
}
