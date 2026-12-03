"use client";

import { useState } from "react";

export type PricingPayload = Record<string, string | number | boolean>;

export type PricingResult = {
  base_rate: number;
  fico_ltv_adjustment: number;
  adjustment_source?: string;
  adjustments: Record<string, number>;
  investor_adjustment: number;
  adjusted_rate: number;
  final_rate: number;
  investor?: string;
  rate_type?: string;
  pricing_model?: string;
  version?: number;
  inputs?: Record<string, unknown>;
};

export type PricingComparison = {
  v1: PricingResult;
  v2: PricingResult;
  delta: {
    final_rate_diff: number;
  };
};

export function usePricingEngine() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PricingComparison | null>(null);
  const [error, setError] = useState("");

  async function getQuote(payload: PricingPayload): Promise<void> {
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/pricing/quote/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        cache: "no-store",
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        const detail =
          typeof data?.detail === "string"
            ? data.detail
            : typeof data?.error === "string"
              ? data.error
              : `Pricing request failed (${res.status}).`;

        throw new Error(detail);
      }

      if (!data?.v1 || !data?.v2 || !data?.delta) {
        throw new Error("The pricing service returned an unexpected response.");
      }

      setResult(data as PricingComparison);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to retrieve pricing. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return { loading, result, error, getQuote };
}