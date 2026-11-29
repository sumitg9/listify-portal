"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, Upload, X } from "lucide-react";

export function BusinessAdminControls({
  businessId,
  listingStatus,
  verificationStatus,
  planTier,
}: {
  businessId: string;
  listingStatus: string;
  verificationStatus: string;
  planTier: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function patchBusiness(updates: Record<string, unknown>) {
    setBusy(true);
    try {
      await fetch(`/api/admin/businesses/${businessId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      <select
        aria-label="Listing status"
        value={listingStatus}
        disabled={busy}
        onChange={(e) => patchBusiness({ listingStatus: e.target.value })}
        className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800"
      >
        <option value="APPROVED">Approved</option>
        <option value="PENDING">Pending</option>
        <option value="REJECTED">Rejected</option>
        <option value="SUSPENDED">Suspended</option>
      </select>
      <select
        aria-label="Verification status"
        value={verificationStatus}
        disabled={busy}
        onChange={(e) => patchBusiness({ verificationStatus: e.target.value })}
        className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800"
      >
        <option value="IMPORTED">Imported</option>
        <option value="VERIFIED">Verified</option>
        <option value="CLAIMED">Claimed</option>
      </select>
      <select
        aria-label="Subscription plan"
        value={planTier}
        disabled={busy}
        onChange={(e) => patchBusiness({ planTier: e.target.value })}
        className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800"
      >
        <option value="FREE">Free</option>
        <option value="PREMIUM">Premium (₹999)</option>
        <option value="FEATURED">Featured (₹2,499)</option>
      </select>
    </div>
  );
}

export function ClaimDecisionButtons({ claimId }: { claimId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function decide(decision: "APPROVED" | "REJECTED") {
    setBusy(true);
    try {
      await fetch(`/api/admin/claims/${claimId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={() => decide("APPROVED")}
        className="min-h-9 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
      >
        Approve
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => decide("REJECTED")}
        className="min-h-9 rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60"
      >
        Reject
      </button>
    </div>
  );
}

type ProgressState = {
  mode: "indeterminate" | "determinate";
  label: string;
  detail: string;
  value: number;
  max: number;
};

type ImportJobSummary = {
  insertedRows: number;
  updatedRows: number;
  skippedRows: number;
  duplicateFlags: number;
};

type DialogResult =
  | {
      kind: "success";
      operation: "import";
      fileName: string;
      insertedRows: number;
      updatedRows: number;
      skippedRows: number;
      duplicateFlags: number;
      totalInFile: number;
      truncated: boolean;
      publishedImmediately: boolean;
    }
  | {
      kind: "success";
      operation: "export";
      fileName: string;
      totalRecords: number;
      byteLength: number;
      csvContent: string;
    }
  | {
      kind: "error";
      operation: "import" | "export";
      title: string;
      message: string;
      hint?: string;
    };

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function triggerCsvDownload(csv: string, fileName: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function readNdjsonStream<T extends { type: string; error?: string }>(
  res: Response,
  onEvent: (event: T) => void
) {
  const contentType = res.headers.get("content-type") || "";
  if (!res.ok || !contentType.includes("application/x-ndjson")) {
    let errorMsg = `Request failed (${res.status}).`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data?.error) errorMsg = data.error;
    } catch {
      // Ignore non-JSON error body
    }
    throw new Error(errorMsg);
  }

  if (!res.body) {
    throw new Error("Streaming response body is unavailable.");
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      const event = JSON.parse(trimmed) as T;
      if (event.type === "error") {
        throw new Error(event.error || "Operation failed.");
      }
      onEvent(event);
    }
  }

  const trailing = buffer.trim();
  if (trailing) {
    const event = JSON.parse(trailing) as T;
    if (event.type === "error") {
      throw new Error(event.error || "Operation failed.");
    }
    onEvent(event);
  }
}

export function BulkImportForm() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const progressId = useId();
  const dialogTitleId = useId();

  const [file, setFile] = useState<File | null>(null);
  const [publishImmediately, setPublishImmediately] = useState(false);
  const [activeOp, setActiveOp] = useState<"import" | "export" | null>(null);
  const [progress, setProgress] = useState<ProgressState | null>(null);
  const [dialogResult, setDialogResult] = useState<DialogResult | null>(null);
  const [statusAnnouncement, setStatusAnnouncement] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    // Fallback for browsers without native <dialog closedby="any"> light-dismiss
    if ("closedBy" in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialogResult && dialog && !dialog.open) {
      dialog.showModal();
    }
  }, [dialogResult]);

  function closeResultDialog() {
    dialogRef.current?.close();
  }

  function handleDialogClose() {
    if (dialogRef.current) {
      dialogRef.current.returnValue = "";
    }
    setDialogResult(null);
  }

  async function handleImport(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!file) {
      const msg = "Please choose a .csv or .xlsx file before running bulk import.";
      setStatusAnnouncement(msg);
      setDialogResult({
        kind: "error",
        operation: "import",
        title: "No file selected",
        message: msg,
        hint: "Select a CSV or Excel (.xlsx) export from LocalBusinessCollector V1 and try again.",
      });
      return;
    }

    setActiveOp("import");
    setStatusAnnouncement(`Starting import for ${file.name}.`);
    setProgress({
      mode: "indeterminate",
      label: `Uploading & parsing ${file.name}...`,
      detail: "Validating file headers and preparing records",
      value: 0,
      max: 1,
    });

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("publishImmediately", String(publishImmediately));

      const res = await fetch("/api/admin/import", {
        method: "POST",
        headers: { Accept: "application/x-ndjson" },
        body: formData,
      });

      type ImportEvent =
        | {
            type: "progress";
            processed: number;
            total: number;
            insertedRows: number;
            updatedRows: number;
            skippedRows: number;
            duplicateFlags: number;
          }
        | {
            type: "complete";
            job: ImportJobSummary;
            truncated: boolean;
            totalInFile: number;
          }
        | { type: "error"; error: string };

      let completedEvent: Extract<ImportEvent, { type: "complete" }> | null = null;

      await readNdjsonStream<ImportEvent>(res, (event) => {
        if (event.type === "progress") {
          const safeMax = Math.max(event.total, 1);
          setProgress({
            mode: "determinate",
            label: `Importing ${file.name}...`,
            detail: `${event.processed} of ${event.total} rows processed (${event.insertedRows} inserted, ${event.updatedRows} updated, ${event.skippedRows} skipped)`,
            value: event.processed,
            max: safeMax,
          });
        } else if (event.type === "complete") {
          completedEvent = event;
        }
      });

      if (!completedEvent) {
        throw new Error("Import ended unexpectedly without a summary.");
      }

      const finalEvent = completedEvent as Extract<ImportEvent, { type: "complete" }>;
      const job = finalEvent.job;

      setStatusAnnouncement(
        `Import complete: ${job.insertedRows} inserted, ${job.updatedRows} updated, ${job.skippedRows} skipped.`
      );
      setDialogResult({
        kind: "success",
        operation: "import",
        fileName: file.name,
        insertedRows: job.insertedRows,
        updatedRows: job.updatedRows,
        skippedRows: job.skippedRows,
        duplicateFlags: job.duplicateFlags,
        totalInFile: finalEvent.totalInFile,
        truncated: finalEvent.truncated,
        publishedImmediately: publishImmediately,
      });
      setFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Network error during import.";
      setStatusAnnouncement(`Import failed: ${message}`);
      setDialogResult({
        kind: "error",
        operation: "import",
        title: "Bulk import failed",
        message,
        hint: "Verify the file is a valid .csv or .xlsx with a business_name or name column.",
      });
    } finally {
      setActiveOp(null);
      setProgress(null);
    }
  }

  async function handleExport() {
    setActiveOp("export");
    setStatusAnnouncement("Starting directory CSV export.");
    setProgress({
      mode: "indeterminate",
      label: "Preparing directory export...",
      detail: "Counting records in the directory",
      value: 0,
      max: 1,
    });

    try {
      const res = await fetch("/api/admin/export", {
        method: "GET",
        headers: { Accept: "application/x-ndjson" },
      });

      type ExportEvent =
        | { type: "progress"; processed: number; total: number }
        | {
            type: "complete";
            totalRecords: number;
            fileName: string;
            byteLength: number;
            csv: string;
          }
        | { type: "error"; error: string };

      let completedEvent: Extract<ExportEvent, { type: "complete" }> | null = null;

      await readNdjsonStream<ExportEvent>(res, (event) => {
        if (event.type === "progress") {
          const safeMax = Math.max(event.total, 1);
          const safeVal = event.total === 0 ? 1 : event.processed;
          setProgress({
            mode: "determinate",
            label: "Exporting directory records...",
            detail: `${event.processed.toLocaleString()} of ${event.total.toLocaleString()} records formatted`,
            value: safeVal,
            max: safeMax,
          });
        } else if (event.type === "complete") {
          completedEvent = event;
        }
      });

      if (!completedEvent) {
        throw new Error("Export ended unexpectedly without file data.");
      }

      const finalEvent = completedEvent as Extract<ExportEvent, { type: "complete" }>;
      triggerCsvDownload(finalEvent.csv, finalEvent.fileName);

      setStatusAnnouncement(
        `Export complete: ${finalEvent.totalRecords} records saved to ${finalEvent.fileName}.`
      );
      setDialogResult({
        kind: "success",
        operation: "export",
        fileName: finalEvent.fileName,
        totalRecords: finalEvent.totalRecords,
        byteLength: finalEvent.byteLength,
        csvContent: finalEvent.csv,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Network error during export.";
      setStatusAnnouncement(`Export failed: ${message}`);
      setDialogResult({
        kind: "error",
        operation: "export",
        title: "CSV export failed",
        message,
        hint: "Ensure you are signed in as an administrator and try again.",
      });
    } finally {
      setActiveOp(null);
      setProgress(null);
    }
  }

  const busy = activeOp !== null;
  const percent =
    progress && progress.mode === "determinate"
      ? Math.round((progress.value / Math.max(progress.max, 1)) * 100)
      : null;

  return (
    <>
      <form onSubmit={handleImport} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <div>
          <label htmlFor="import-file" className="block text-sm font-semibold text-slate-800">
            Upload CSV or Excel (.xlsx) business file
          </label>
          <span id="import-hint" className="block text-xs text-slate-500">
            Supports exports from LocalBusinessCollector V1 (columns: business_name, category,
            address, locality, city, postcode, phone, email, website, latitude, longitude, osm_type,
            osm_id).
          </span>
          <input
            ref={fileInputRef}
            id="import-file"
            type="file"
            accept=".csv,.xlsx"
            disabled={busy}
            aria-describedby="import-hint"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="mt-2 block w-full text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-blue-700 hover:file:bg-blue-100 disabled:opacity-60"
          />
        </div>

        <div className="flex items-center gap-2">
          <input
            id="import-publish"
            type="checkbox"
            checked={publishImmediately}
            disabled={busy}
            onChange={(e) => setPublishImmediately(e.target.checked)}
            className="h-5 w-5 accent-blue-700"
          />
          <label htmlFor="import-publish" className="text-sm font-medium text-slate-800">
            Publish imported rows immediately (otherwise hold in Pending verification queue)
          </label>
        </div>

        {progress && (
          <div className="space-y-2 rounded-lg border border-blue-200 bg-blue-50/70 p-4">
            <div className="flex items-center justify-between gap-2 text-sm">
              <label htmlFor={progressId} className="font-semibold text-slate-900">
                {progress.label}
              </label>
              <span className="font-mono text-xs font-semibold text-blue-800">
                {percent !== null ? `${percent}%` : "Working..."}
              </span>
            </div>
            {progress.mode === "indeterminate" ? (
              <progress id={progressId} className="transfer-progress" />
            ) : (
              <progress
                id={progressId}
                className="transfer-progress"
                value={progress.value}
                max={progress.max}
              />
            )}
            <p className="text-xs text-slate-600">{progress.detail}</p>
          </div>
        )}

        <div role="status" aria-live="polite" className="visually-hidden">
          {statusAnnouncement}
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={busy}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>{activeOp === "import" ? "Importing..." : "Run bulk import"}</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleExport}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{activeOp === "export" ? "Exporting..." : "Export all records (CSV)"}</span>
          </button>
        </div>
      </form>

      {/* Native <dialog> for Import / Export Result */}
      <dialog
        ref={dialogRef}
        aria-labelledby={dialogTitleId}
        onClose={handleDialogClose}
        {...({ closedby: "any" } as Record<string, string>)}
      >
        {dialogResult && (
          <div className="bg-white p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                {dialogResult.kind === "success" ? (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                    <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                  </div>
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700">
                    <AlertCircle className="h-6 w-6" aria-hidden="true" />
                  </div>
                )}
                <div>
                  <h1 id={dialogTitleId} className="text-lg font-bold text-slate-900">
                    {dialogResult.kind === "success"
                      ? dialogResult.operation === "import"
                        ? "Bulk import completed"
                        : "CSV export completed"
                      : dialogResult.title}
                  </h1>
                  <p className="mt-0.5 text-xs font-medium uppercase tracking-wide text-slate-500">
                    {dialogResult.operation === "import" ? "Data Import" : "Directory Export"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeResultDialog}
                aria-label="Close dialog"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {dialogResult.kind === "success" && dialogResult.operation === "import" && (
              <div className="mt-5 space-y-4">
                <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
                  <FileSpreadsheet className="h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
                  <span className="truncate font-semibold">{dialogResult.fileName}</span>
                </div>

                <dl className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                    <dt className="text-xs font-medium text-emerald-800">Inserted</dt>
                    <dd className="mt-0.5 text-2xl font-extrabold text-emerald-950">
                      {dialogResult.insertedRows.toLocaleString()}
                    </dd>
                  </div>
                  <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
                    <dt className="text-xs font-medium text-blue-800">Updated</dt>
                    <dd className="mt-0.5 text-2xl font-extrabold text-blue-950">
                      {dialogResult.updatedRows.toLocaleString()}
                    </dd>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <dt className="text-xs font-medium text-slate-600">Skipped</dt>
                    <dd className="mt-0.5 text-2xl font-extrabold text-slate-900">
                      {dialogResult.skippedRows.toLocaleString()}
                    </dd>
                  </div>
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                    <dt className="text-xs font-medium text-amber-800">Duplicates flagged</dt>
                    <dd className="mt-0.5 text-2xl font-extrabold text-amber-950">
                      {dialogResult.duplicateFlags.toLocaleString()}
                    </dd>
                  </div>
                </dl>

                <p className="text-xs text-slate-600">
                  Status:{" "}
                  <span className="font-semibold text-slate-800">
                    {dialogResult.publishedImmediately
                      ? "Published immediately (Approved)"
                      : "Held in Pending verification queue"}
                  </span>
                  .
                  {dialogResult.truncated
                    ? ` Processed the first 500 of ${dialogResult.totalInFile.toLocaleString()} rows in this batch.`
                    : ""}
                </p>
              </div>
            )}

            {dialogResult.kind === "success" && dialogResult.operation === "export" && (
              <div className="mt-5 space-y-4">
                <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
                  <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                  <span className="truncate font-semibold">{dialogResult.fileName}</span>
                </div>

                <dl className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                    <dt className="text-xs font-medium text-emerald-800">Records exported</dt>
                    <dd className="mt-0.5 text-2xl font-extrabold text-emerald-950">
                      {dialogResult.totalRecords.toLocaleString()}
                    </dd>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <dt className="text-xs font-medium text-slate-600">File size</dt>
                    <dd className="mt-0.5 text-2xl font-extrabold text-slate-900">
                      {formatBytes(dialogResult.byteLength)}
                    </dd>
                  </div>
                </dl>

                <p className="text-xs text-slate-600">
                  Your CSV download has started automatically. If it did not appear, use the
                  &ldquo;Download again&rdquo; button below.
                </p>
              </div>
            )}

            {dialogResult.kind === "error" && (
              <div className="mt-5 space-y-3">
                <div className="rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-900">
                  {dialogResult.message}
                </div>
                {dialogResult.hint && <p className="text-xs text-slate-600">{dialogResult.hint}</p>}
              </div>
            )}

            <div className="mt-6 flex flex-wrap justify-end gap-2.5">
              {dialogResult.kind === "success" && dialogResult.operation === "export" && (
                <button
                  type="button"
                  onClick={() =>
                    triggerCsvDownload(dialogResult.csvContent, dialogResult.fileName)
                  }
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Download again</span>
                </button>
              )}
              <button
                type="button"
                autoFocus
                onClick={closeResultDialog}
                className={`min-h-10 rounded-lg px-5 py-2 text-sm font-semibold text-white ${
                  dialogResult.kind === "success"
                    ? "bg-slate-900 hover:bg-blue-700"
                    : "bg-red-700 hover:bg-red-800"
                }`}
              >
                {dialogResult.kind === "success" ? "Done" : "Close"}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}

export function AddCityForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [state, setState] = useState("West Bengal");
  const [launchStage, setLaunchStage] = useState("2");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/cities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, state, launchStage: Number(launchStage) }),
      });
      if (res.ok) {
        setName("");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-4">
      <div>
        <label htmlFor="city-name" className="block text-xs font-semibold text-slate-700">
          City name
        </label>
        <input
          id="city-name"
          type="text"
          required
          placeholder="e.g., Darjeeling"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="form-control mt-1"
        />
      </div>
      <div>
        <label htmlFor="city-state" className="block text-xs font-semibold text-slate-700">
          State
        </label>
        <input
          id="city-state"
          type="text"
          required
          value={state}
          onChange={(e) => setState(e.target.value)}
          className="form-control mt-1"
        />
      </div>
      <div>
        <label htmlFor="city-stage" className="block text-xs font-semibold text-slate-700">
          Launch stage
        </label>
        <select
          id="city-stage"
          value={launchStage}
          onChange={(e) => setLaunchStage(e.target.value)}
          className="form-control mt-1"
        >
          <option value="1">Stage 1 (Siliguri)</option>
          <option value="2">Stage 2 (Surrounding)</option>
          <option value="3">Stage 3 (Hills)</option>
          <option value="4">Stage 4 (North Bengal)</option>
          <option value="5">Stage 5 (West Bengal)</option>
          <option value="6">Stage 6 (All India)</option>
        </select>
      </div>
      <div className="flex items-end">
        <button
          type="submit"
          disabled={busy}
          className="min-h-12 w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {busy ? "Adding..." : "Add city"}
        </button>
      </div>
    </form>
  );
}

export function ReviewModerationButton({
  reviewId,
  currentStatus,
}: {
  reviewId: string;
  currentStatus: string;
}) {
  const router = useRouter();
  const nextStatus = currentStatus === "PUBLISHED" ? "HIDDEN" : "PUBLISHED";

  async function toggle() {
    await fetch("/api/reviews", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reviewId, status: nextStatus }),
    });
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="rounded border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
    >
      {currentStatus === "PUBLISHED" ? "Hide" : "Publish"}
    </button>
  );
}
