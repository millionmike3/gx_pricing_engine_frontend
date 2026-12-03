"use client";

import { useState } from "react";
import { ScenarioPayload, useAdminAPI } from "../hooks/useAdminAPI";

const initialScenario: ScenarioPayload = {
  fico: 740,
  ltv: 75,
  loan_amount: 400000,
  property_type: "single_family",
  occupancy: "primary",
  state: "NY",
};

export default function ScenarioTester() {
  const { runScenario, result, loading, error } = useAdminAPI();
  const [scenario, setScenario] = useState(initialScenario);

  function update<K extends keyof ScenarioPayload>(
    key: K,
    value: ScenarioPayload[K],
  ) {
    setScenario((current) => ({ ...current, [key]: value }));
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void runScenario(scenario);
  }

  return (
    <section className="rounded-xl border border-slate-700 bg-slate-900 p-5 shadow-sm space-y-5">
      <div>
        <h2 className="text-xl font-semibold">Pricing Scenario Tester</h2>
        <p className="mt-1 text-sm text-gray-500">
          Test borrower eligibility and pricing against the active engine matrix.
        </p>
      </div>

      <form onSubmit={submit} className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <label className="space-y-1 text-sm">
          <span className="font-medium">FICO score</span>
          <input
            type="number"
            min="300"
            max="850"
            step="1"
            required
            value={scenario.fico}
            onChange={(e) => update("fico", Number(e.target.value))}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 text-slate-100 px-3 py-2"
          />
        </label>

        <label className="space-y-1 text-sm">
          <span className="font-medium">LTV (%)</span>
          <input
            type="number"
            min="0.01"
            max="100"
            step="0.01"
            required
            value={scenario.ltv}
            onChange={(e) => update("ltv", Number(e.target.value))}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 text-slate-100 px-3 py-2"
          />
        </label>

        <label className="space-y-1 text-sm">
          <span className="font-medium">Loan amount ($)</span>
          <input
            type="number"
            min="50000"
            max="3000000"
            step="1000"
            required
            value={scenario.loan_amount}
            onChange={(e) => update("loan_amount", Number(e.target.value))}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 text-slate-100 px-3 py-2"
          />
        </label>

        <label className="space-y-1 text-sm">
          <span className="font-medium">Property type</span>
          <select
            value={scenario.property_type}
            onChange={(e) => update("property_type", e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 text-slate-100 px-3 py-2"
          >
            <option value="single_family">Single family</option>
            <option value="condo">Condo</option>
            <option value="non_warrantable_condo">Non-warrantable condo</option>
            <option value="2_4_unit">2–4 unit</option>
          </select>
        </label>

        <label className="space-y-1 text-sm">
          <span className="font-medium">Occupancy</span>
          <select
            value={scenario.occupancy}
            onChange={(e) => update("occupancy", e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 text-slate-100 px-3 py-2"
          >
            <option value="primary">Primary residence</option>
            <option value="second_home">Second home</option>
            <option value="investment">Investment</option>
          </select>
        </label>

        <label className="space-y-1 text-sm">
          <span className="font-medium">Property state</span>
          <input
            type="text"
            maxLength={2}
            pattern="[A-Za-z]{2}"
            required
            value={scenario.state}
            onChange={(e) => update("state", e.target.value.toUpperCase())}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 text-slate-100 px-3 py-2 uppercase"
          />
        </label>

        <div className="md:col-span-3">
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-green-700 px-5 py-2.5 font-medium text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Running scenario..." : "Run Scenario Test"}
          </button>
        </div>
      </form>

      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {result !== null && (
        <div>
          <h3 className="mb-2 font-semibold">Engine response</h3>
          <pre className="max-h-[480px] overflow-auto rounded-lg bg-gray-950 p-4 text-xs text-green-300">
            {JSON.stringify(result, null, 2)}
          </pre>
        </div>
      )}
    </section>
  );
}