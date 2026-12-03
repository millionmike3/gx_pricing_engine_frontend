"use client";

import type { PricingComparison, PricingResult } from "../hooks/usePricingEngine";
import ComparisonTable from "./ComparisonTable";

type PricingResultsProps = {
  result: PricingComparison | null;
  loading: boolean;
  error: string;
};

function RateCard({
  title,
  result,
}: {
  title: string;
  result: PricingResult;
}) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold">{title}</h3>
          {result.pricing_model && (
            <p className="text-xs text-gray-500">{result.pricing_model}</p>
          )}
        </div>
        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800">
          Version {result.version ?? (title.includes("1") ? 1 : 2)}
        </span>
      </div>

      <p className="mt-5 text-sm text-gray-500">Final note rate</p>
      <p className="text-4xl font-bold tracking-tight">
        {Number(result.final_rate).toFixed(3)}%
      </p>

      <div className="mt-5">
        <ComparisonTable data={result} />
      </div>
    </section>
  );
}

export default function PricingResults({
  result,
  loading,
  error,
}: PricingResultsProps) {
  if (loading) {
    return (
      <div className="rounded-lg border border-gray-200 p-5 text-sm text-gray-600">
        Calculating both pricing models…
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
        <strong>Pricing could not be calculated.</strong>
        <p className="mt-1">{error}</p>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="rounded-lg border border-dashed border-gray-300 p-6 text-center text-sm text-gray-500">
        Complete the calculator and select Compare pricing to see the engine results.
      </div>
    );
  }

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold">Pricing comparison</h2>
        <p className="text-sm text-gray-500">
          Results returned by the pricing engine. These are indicative note
          rates, not an APR or a loan approval.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <RateCard title="Engine Version 1" result={result.v1} />
        <RateCard title="Engine Version 2" result={result.v2} />
      </div>

      <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
        <p className="text-sm font-medium text-gray-600">
          Version 2 minus Version 1
        </p>
        <p className="mt-1 text-2xl font-bold">
          {result.delta.final_rate_diff > 0 ? "+" : ""}
          {Number(result.delta.final_rate_diff).toFixed(4)} percentage points
        </p>
      </div>
    </section>
  );
}
