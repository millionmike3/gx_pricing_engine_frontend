"use client";

import { useState } from "react";

export default function MatrixUploader() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function upload() {
    if (!file) {
      setError("Choose a pricing matrix JSON file first.");
      return;
    }

    if (!file.name.toLowerCase().endsWith(".json")) {
      setError("The pricing matrix must be a .json file.");
      return;
    }

    setLoading(true);
    setMessage("");
    setError("");

    try {
      const form = new FormData();
      form.append("file", file);

      const response = await fetch("/api/admin/matrix/upload", {
        method: "POST",
        body: form,
        cache: "no-store",
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const detail = data?.detail || data?.error || data?.message;
        throw new Error(
          typeof detail === "string"
            ? detail
            : `Matrix upload failed (${response.status}).`,
        );
      }

      setMessage(
        data?.message ||
          data?.detail ||
          "Matrix upload completed successfully.",
      );
      setFile(null);

      const input = document.getElementById(
        "pricing-matrix-file",
      ) as HTMLInputElement | null;
      if (input) input.value = "";
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to upload pricing matrix.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-xl border border-slate-700 bg-slate-900 p-5 shadow-sm space-y-4">
      <div>
        <h2 className="text-xl font-semibold">Pricing Matrix Upload</h2>
        <p className="mt-1 text-sm text-gray-500">
          Upload a JSON matrix. The pricing engine validates it before replacing the active matrix.
        </p>
      </div>

      <input
        id="pricing-matrix-file"
        type="file"
        accept=".json,application/json"
        onChange={(event) => {
          setFile(event.target.files?.[0] || null);
          setMessage("");
          setError("");
        }}
        className="block w-full text-sm"
      />

      {file && (
        <p className="text-sm text-gray-600">
          Selected: {file.name} ({Math.ceil(file.size / 1024)} KB)
        </p>
      )}

      <button
        type="button"
        onClick={upload}
        disabled={!file || loading}
        className="rounded-lg bg-blue-700 px-5 py-2.5 font-medium text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? "Uploading..." : "Upload Matrix"}
      </button>

      {message && (
        <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">
          {message}
        </p>
      )}

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      )}
    </section>
  );
}