"use client";

import { useEffect, useState } from "react";

type EngineSummary = {
  service?: string;
  matrix_file?: string;
  [key: string]: unknown;
};

export default function AdminDashboard() {
  const [summary, setSummary] = useState<EngineSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadSummary() {
      try {
        const response = await fetch("/api/admin/summary", {
          cache: "no-store",
        });
        const data = await response.json().catch(() => null);

        if (!response.ok) {
          throw new Error(
            data?.detail ||
              data?.error ||
              `Engine summary unavailable (${response.status}).`,
          );
        }

        if (active) setSummary(data);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load engine summary.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadSummary();

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="rounded-xl border border-slate-700 bg-slate-900 p-5 shadow-sm space-y-4">
      <div>
        <h2 className="text-xl font-semibold">Pricing Engine Overview</h2>
        <p className="mt-1 text-sm text-gray-500">
          Live status information returned by the pricing engine.
        </p>
      </div>

      {loading && <p className="text-sm text-gray-500">Loading engine summary...</p>}

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      )}

      {summary && (
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-lg bg-slate-800 p-4">
            <dt className="text-sm text-gray-500">Service</dt>
            <dd className="mt-1 font-semibold">
              {summary.service || "Pricing engine"}
            </dd>
          </div>
          <div className="rounded-lg bg-slate-800 p-4">
            <dt className="text-sm text-gray-500">Active matrix path</dt>
            <dd className="mt-1 break-all text-sm font-medium">
              {summary.matrix_file || "Not reported"}
            </dd>
          </div>
        </dl>
      )}
    </section>
  );
}