"use client";

import { usePricingEngine } from "./hooks/usePricingEngine";
import PricingForm from "./components/PricingForm";
import PricingResults from "./components/PricingResults";

export default function PricingPage() {
  const { getQuote, result, loading, error } = usePricingEngine();

  return (
    <main className="mx-auto max-w-6xl space-y-8 p-6">
      <header className="space-y-2">
        <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">
          Substantial Funding
        </p>
        <h1 className="text-3xl font-bold">Mortgage Pricing Calculator</h1>
        <p className="max-w-3xl text-sm text-gray-600">
          Enter the loan, borrower, property, and program details to compare
          pricing from both active pricing-engine versions.
        </p>
      </header>

      <PricingForm onSubmit={getQuote} loading={loading} />

      <PricingResults result={result} loading={loading} error={error} />
    </main>
  );
}
