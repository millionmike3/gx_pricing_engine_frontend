"use client";

import { useState } from "react";

export type ScenarioPayload = {
  fico: number;
  ltv: number;
  loan_amount: number;
  property_type: string;
  occupancy: string;
  state: string;
};

export function useAdminAPI() {
  const [result, setResult] = useState<unknown>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function runScenario(payload: ScenarioPayload) {
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch("/api/admin/test-scenario", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        cache: "no-store",
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const message =
          data?.detail ||
          data?.error ||
          data?.message ||
          `Scenario test failed (${response.status}).`;
        throw new Error(
          typeof message === "string" ? message : JSON.stringify(message),
        );
      }

      setResult(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to run scenario test.",
      );
    } finally {
      setLoading(false);
    }
  }

  return { result, runScenario, loading, error };
}