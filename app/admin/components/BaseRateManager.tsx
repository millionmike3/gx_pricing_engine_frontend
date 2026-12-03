"use client";

import { useEffect, useState } from "react";

type BaseRate = {
  product_type: string;
  base_rate: number;
};

export default function BaseRateManager() {
  const [rates, setRates] = useState<BaseRate[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadRates() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/base-rates", {
        cache: "no-store",
      });
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const detail = data?.detail || data?.error;
        throw new Error(
          typeof detail === "string"
            ? detail
            : `Unable to load base rates (${response.status}).`,
        );
      }

      if (!Array.isArray(data)) {
        throw new Error("The engine returned an unexpected base-rate response.");
      }

      setRates(data);
      setDrafts(
        Object.fromEntries(
          data.map((rate: BaseRate) => [
            rate.product_type,
            String(rate.base_rate),
          ]),
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load base rates.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadRates();
  }, []);

  async function saveRate(productType: string) {
    const rawRate = drafts[productType];
    const numericRate = Number(rawRate);

    if (!rawRate || !Number.isFinite(numericRate) || numericRate <= 0) {
      setError("Enter a valid positive base rate.");
      return;
    }

    setSaving(productType);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/admin/base-rates", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_type: productType,
          base_rate: numericRate,
        }),
        cache: "no-store",
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const detail = data?.detail || data?.error;
        throw new Error(
          typeof detail === "string"
            ? detail
            : `Base-rate update failed (${response.status}).`,
        );
      }

      setMessage(`${productType} base rate updated.`);
      await loadRates();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update base rate.");
    } finally {
      setSaving(null);
    }
  }

  return (
    <section className="rounded-xl border border-slate-700 bg-slate-900 p-5 shadow-sm space-y-4">
      <div>
        <h2 className="text-xl font-semibold">Base Rate Management</h2>
        <p className="mt-1 text-sm text-gray-500">
          View and update existing product base rates in the active pricing matrix.
          Values are percentage rates, not decimal fractions.
        </p>
      </div>

      {loading && <p className="text-sm text-gray-500">Loading base rates...</p>}

      {!loading && rates.length > 0 && (
        <div className="space-y-3">
          {rates.map((rate) => (
            <div
              key={rate.product_type}
              className="grid grid-cols-1 items-end gap-3 rounded-lg bg-slate-800 p-3 sm:grid-cols-[1fr_160px_auto]"
            >
              <div>
                <p className="font-medium">{rate.product_type}</p>
                <p className="text-xs text-gray-500">
                  Current: {rate.base_rate}%
                </p>
              </div>

              <label className="space-y-1 text-sm">
                <span className="font-medium">New rate (%)</span>
                <input
                  type="number"
                  min="0.001"
                  max="100"
                  step="0.001"
                  value={drafts[rate.product_type] ?? ""}
                  onChange={(event) =>
                    setDrafts((current) => ({
                      ...current,
                      [rate.product_type]: event.target.value,
                    }))
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 text-slate-100 px-3 py-2"
                />
              </label>

              <button
                type="button"
                onClick={() => void saveRate(rate.product_type)}
                disabled={saving !== null}
                className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 disabled:opacity-60"
              >
                {saving === rate.product_type ? "Saving..." : "Save rate"}
              </button>
            </div>
          ))}
        </div>
      )}

      {!loading && rates.length === 0 && !error && (
        <p className="text-sm text-gray-500">No base rates were returned.</p>
      )}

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

      <button
        type="button"
        onClick={() => void loadRates()}
        disabled={loading || saving !== null}
        className="text-sm font-medium text-blue-700 hover:underline disabled:opacity-50"
      >
        Refresh base rates
      </button>
    </section>
  );
}