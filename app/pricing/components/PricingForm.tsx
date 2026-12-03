"use client";

import { FormEvent, useState } from "react";

type PricingPayload = {
  fico: number;
  ltv: number;
  loan_amount: number;
  investor: string;
  property_type: string;
  occupancy: string;
  purpose: string;
  product_type: string;
  rate_type: string;
  state?: string;
  dti?: number;
  dscr?: number;
  first_time_homebuyer: boolean;
  bankruptcy_seasoning_under_2_years: boolean;
  foreclosure_seasoning_under_3_years: boolean;
};

type PricingFormProps = {
  onSubmit: (payload: PricingPayload) => Promise<void>;
  loading: boolean;
};

const fieldClass =
  "mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20";

const labelClass = "block text-sm font-medium text-slate-300";

const sectionClass =
  "rounded-2xl border border-slate-800 bg-slate-900/80 p-5 sm:p-6";

export default function PricingForm({ onSubmit, loading }: PricingFormProps) {
  const [form, setForm] = useState({
    loanAmount: "300000",
    propertyValue: "400000",
    fico: "740",
    dti: "",
    dscr: "",
    propertyType: "single_family",
    occupancy: "primary",
    purpose: "purchase",
    productType: "standard",
    rateType: "30yr_fixed",
    investor: "SubstantialFunding",
    state: "",
    firstTimeHomebuyer: false,
    bankruptcySeasoningUnder2Years: false,
    foreclosureSeasoningUnder3Years: false,
  });

  const [formError, setFormError] = useState("");

  function update(field: keyof typeof form, value: string | boolean) {
    setForm((current) => ({ ...current, [field]: value }));
    setFormError("");
  }

  const loanAmount = Number(form.loanAmount);
  const propertyValue = Number(form.propertyValue);
  const calculatedLtv =
    loanAmount > 0 && propertyValue > 0
      ? (loanAmount / propertyValue) * 100
      : null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    const fico = Number(form.fico);
    const dti = form.dti === "" ? undefined : Number(form.dti);
    const dscr = form.dscr === "" ? undefined : Number(form.dscr);

    if (!Number.isFinite(loanAmount) || loanAmount < 50000 || loanAmount > 3000000) {
      setFormError("Loan amount must be between $50,000 and $3,000,000.");
      return;
    }

    if (!Number.isFinite(propertyValue) || propertyValue <= 0) {
      setFormError("Enter a valid property value.");
      return;
    }

    if (!Number.isInteger(fico) || fico < 580 || fico > 850) {
      setFormError("FICO must be a whole number from 580 to 850.");
      return;
    }

    if (calculatedLtv === null || calculatedLtv <= 0 || calculatedLtv > 100) {
      setFormError("Calculated LTV must be greater than 0% and no more than 100%.");
      return;
    }

    if (dti !== undefined && (!Number.isFinite(dti) || dti <= 0 || dti > 65)) {
      setFormError("DTI must be greater than 0% and no more than 65%, or left blank.");
      return;
    }

    if (form.productType === "dscr" && form.dscr !== "" &&
        (!Number.isFinite(dscr) || dscr! <= 0)) {
      setFormError("Enter a valid DSCR greater than zero.");
      return;
    }

    if (form.state.trim() && !/^[a-zA-Z]{2}$/.test(form.state.trim())) {
      setFormError("Enter a valid two-letter state abbreviation.");
      return;
    }

    const payload: PricingPayload = {
      fico,
      ltv: Number(calculatedLtv.toFixed(4)),
      loan_amount: loanAmount,
      investor: form.investor,
      property_type: form.propertyType,
      occupancy: form.occupancy,
      purpose: form.purpose,
      product_type: form.productType,
      rate_type: form.rateType,
      first_time_homebuyer: form.firstTimeHomebuyer,
      bankruptcy_seasoning_under_2_years: form.bankruptcySeasoningUnder2Years,
      foreclosure_seasoning_under_3_years: form.foreclosureSeasoningUnder3Years,
    };

    if (form.state.trim()) payload.state = form.state.trim().toUpperCase();
    if (dti !== undefined) payload.dti = dti;
    if (form.productType === "dscr" && form.dscr !== "" && dscr !== undefined) {
      payload.dscr = dscr;
    }

    await onSubmit(payload);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-4 sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-400">
              Scenario workspace
            </p>
            <h2 className="mt-1 text-lg font-semibold text-white">
              Loan scenario
            </h2>
          </div>
          <span className="rounded-full border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-400">
            Live LTV calculation
          </span>
        </div>

        <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
          <label className={labelClass}>
            Loan amount
            <span className="relative mt-2 block">
              <span className="pointer-events-none absolute left-3 top-3 text-slate-500">$</span>
              <input
                className={`${fieldClass} mt-0 pl-7`}
                type="number"
                min="50000"
                max="3000000"
                step="1"
                required
                value={form.loanAmount}
                onChange={(e) => update("loanAmount", e.target.value)}
              />
            </span>
            <span className="mt-1 block text-xs text-slate-500">$50K–$3M</span>
          </label>

          <label className={labelClass}>
            Property value
            <span className="relative mt-2 block">
              <span className="pointer-events-none absolute left-3 top-3 text-slate-500">$</span>
              <input
                className={`${fieldClass} mt-0 pl-7`}
                type="number"
                min="1"
                step="1"
                required
                value={form.propertyValue}
                onChange={(e) => update("propertyValue", e.target.value)}
              />
            </span>
            <span className="mt-1 block text-xs text-slate-500">Estimated value</span>
          </label>

          <div className="rounded-xl border border-cyan-900/70 bg-cyan-950/30 p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-cyan-300">
              Calculated LTV
            </p>
            <p className="mt-2 text-3xl font-semibold tabular-nums text-white">
              {calculatedLtv === null ? "—" : `${calculatedLtv.toFixed(2)}%`}
            </p>
            <p className="mt-1 text-xs text-slate-400">Loan ÷ property value</p>
          </div>

          <label className={labelClass}>
            Credit score (FICO)
            <input
              className={fieldClass}
              type="number"
              min="580"
              max="850"
              step="1"
              required
              value={form.fico}
              onChange={(e) => update("fico", e.target.value)}
            />
            <span className="mt-1 block text-xs text-slate-500">580–850</span>
          </label>
        </div>
      </section>

      <section className={sectionClass}>
        <div className="mb-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-400">
            Borrower and collateral
          </p>
          <h2 className="mt-1 text-lg font-semibold text-white">
            Eligibility characteristics
          </h2>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <label className={labelClass}>
            Debt-to-income ratio
            <input
              className={fieldClass}
              type="number"
              min="0.01"
              max="65"
              step="0.01"
              placeholder="Optional"
              value={form.dti}
              onChange={(e) => update("dti", e.target.value)}
            />
            <span className="mt-1 block text-xs text-slate-500">Enter as a percentage</span>
          </label>

          <label className={labelClass}>
            State
            <input
              className={fieldClass}
              type="text"
              maxLength={2}
              placeholder="NY"
              value={form.state}
              onChange={(e) => update("state", e.target.value.toUpperCase())}
            />
            <span className="mt-1 block text-xs text-slate-500">Two-letter abbreviation</span>
          </label>

          <label className={labelClass}>
            Property type
            <select className={fieldClass} value={form.propertyType}
              onChange={(e) => update("propertyType", e.target.value)}>
              <option value="single_family">Single-family</option>
              <option value="condo">Condominium</option>
              <option value="non_warrantable_condo">Non-warrantable condo</option>
              <option value="2_4_unit">2–4 unit</option>
            </select>
          </label>

          <label className={labelClass}>
            Occupancy
            <select className={fieldClass} value={form.occupancy}
              onChange={(e) => update("occupancy", e.target.value)}>
              <option value="primary">Primary residence</option>
              <option value="second_home">Second home</option>
              <option value="investment">Investment property</option>
            </select>
          </label>

          <label className={labelClass}>
            Loan purpose
            <select className={fieldClass} value={form.purpose}
              onChange={(e) => update("purpose", e.target.value)}>
              <option value="purchase">Purchase</option>
              <option value="rate_term">Rate-and-term refinance</option>
              <option value="cash_out">Cash-out refinance</option>
              <option value="delayed_financing">Delayed financing</option>
            </select>
          </label>

          <label className={labelClass}>
            Investor / funding source
            <select className={fieldClass} value={form.investor}
              onChange={(e) => update("investor", e.target.value)}>
              <option value="SubstantialFunding">Substantial Funding</option>
              <option value="Bayview">Bayview</option>
              <option value="AXA">AXA</option>
              <option value="Wealthfront">Wealthfront</option>
            </select>
          </label>
        </div>
      </section>

      <section className={sectionClass}>
        <div className="mb-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-400">
            Product configuration
          </p>
          <h2 className="mt-1 text-lg font-semibold text-white">
            Program and rate structure
          </h2>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <label className={labelClass}>
            Product program
            <select className={fieldClass} value={form.productType}
              onChange={(e) => update("productType", e.target.value)}>
              <option value="standard">Standard</option>
              <option value="jumbo">Jumbo</option>
              <option value="non_qm">Non-QM</option>
              <option value="dscr">DSCR</option>
              <option value="bank_statement">Bank statement</option>
              <option value="asset_qualifier">Asset qualifier</option>
            </select>
          </label>

          <label className={labelClass}>
            Rate term
            <select className={fieldClass} value={form.rateType}
              onChange={(e) => update("rateType", e.target.value)}>
              <option value="30yr_fixed">30-year fixed</option>
              <option value="15yr_fixed">15-year fixed</option>
              <option value="10yr_fixed">10-year fixed</option>
              <option value="7_1_arm">7/1 ARM</option>
              <option value="5_1_arm">5/1 ARM</option>
            </select>
            <span className="mt-1 block text-xs text-slate-500">
              Absolute FICO/LTV grid currently applies to 30-year fixed.
            </span>
          </label>

          {form.productType === "dscr" && (
            <label className={labelClass}>
              Debt service coverage ratio
              <input
                className={fieldClass}
                type="number"
                min="0.01"
                step="0.01"
                placeholder="e.g. 1.25"
                value={form.dscr}
                onChange={(e) => update("dscr", e.target.value)}
              />
              <span className="mt-1 block text-xs text-slate-500">
                Enter as a ratio, not a percentage.
              </span>
            </label>
          )}
        </div>
      </section>

      <section className={sectionClass}>
        <div className="mb-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-400">
            Additional adjustments
          </p>
          <h2 className="mt-1 text-lg font-semibold text-white">
            Borrower-level factors
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Select only conditions that apply to this scenario.
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {[
            {
              key: "firstTimeHomebuyer" as const,
              label: "First-time homebuyer",
            },
            {
              key: "bankruptcySeasoningUnder2Years" as const,
              label: "Bankruptcy within 2 years",
            },
            {
              key: "foreclosureSeasoningUnder3Years" as const,
              label: "Foreclosure within 3 years",
            },
          ].map((item) => (
            <label key={item.key}
              className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-700 bg-slate-950/60 p-4 text-sm text-slate-300 transition hover:border-slate-500">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 accent-cyan-400"
                checked={form[item.key]}
                onChange={(e) => update(item.key, e.target.checked)}
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>
      </section>

      {formError && (
        <p role="alert" className="rounded-xl border border-rose-800 bg-rose-950/50 p-4 text-sm text-rose-200">
          {formError}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900 p-5">
        <div>
          <p className="text-sm font-semibold text-white">Ready to price this scenario?</p>
          <p className="mt-1 text-xs text-slate-400">
            Both pricing engine versions will be evaluated using these inputs.
          </p>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex min-w-48 items-center justify-center rounded-xl bg-cyan-400 px-6 py-3 text-sm font-bold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Calculating…" : "Run pricing comparison"}
        </button>
      </div>
    </form>
  );
}
