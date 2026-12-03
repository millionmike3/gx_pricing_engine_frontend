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
  "mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100";

const labelClass = "block text-sm font-medium text-gray-800";

export default function PricingForm({
  onSubmit,
  loading,
}: PricingFormProps) {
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
    state: "",
    firstTimeHomebuyer: false,
    bankruptcySeasoningUnder2Years: false,
    foreclosureSeasoningUnder3Years: false,
  });

  const [formError, setFormError] = useState("");

  function update(
    field: keyof typeof form,
    value: string | boolean
  ) {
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
      setFormError("The calculated LTV must be greater than 0% and no more than 100%.");
      return;
    }

    if (dti !== undefined && (!Number.isFinite(dti) || dti <= 0 || dti > 65)) {
      setFormError("DTI must be greater than 0% and no more than 65%, or left blank.");
      return;
    }

    if (
      form.productType === "dscr" &&
      form.dscr !== "" &&
      (!Number.isFinite(dscr) || dscr! <= 0)
    ) {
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
      investor: "SubstantialFunding",
      property_type: form.propertyType,
      occupancy: form.occupancy,
      purpose: form.purpose,
      product_type: form.productType,
      rate_type: form.rateType,
      first_time_homebuyer: form.firstTimeHomebuyer,
      bankruptcy_seasoning_under_2_years:
        form.bankruptcySeasoningUnder2Years,
      foreclosure_seasoning_under_3_years:
        form.foreclosureSeasoningUnder3Years,
    };

    if (form.state.trim()) {
      payload.state = form.state.trim().toUpperCase();
    }

    if (dti !== undefined) {
      payload.dti = dti;
    }

    if (form.productType === "dscr" && form.dscr !== "") {
      payload.dscr = dscr;
    }

    await onSubmit(payload);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-7 rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
    >
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold">Loan details</h2>
          <p className="text-sm text-gray-500">
            LTV is calculated from the loan amount and property value.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <label className={labelClass}>
            Loan amount ($)
            <input
              className={fieldClass}
              type="number"
              min="50000"
              max="3000000"
              step="1000"
              required
              value={form.loanAmount}
              onChange={(e) => update("loanAmount", e.target.value)}
            />
          </label>

          <label className={labelClass}>
            Property value ($)
            <input
              className={fieldClass}
              type="number"
              min="1"
              step="1000"
              required
              value={form.propertyValue}
              onChange={(e) => update("propertyValue", e.target.value)}
            />
          </label>

          <div className="rounded-lg bg-blue-50 p-3">
            <p className="text-sm font-medium text-gray-700">Calculated LTV</p>
            <p className="mt-1 text-2xl font-bold text-blue-800">
              {calculatedLtv === null ? "—" : `${calculatedLtv.toFixed(2)}%`}
            </p>
            <p className="text-xs text-gray-500">
              Loan amount ÷ property value
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Borrower and property</h2>

        <div className="grid gap-4 md:grid-cols-3">
          <label className={labelClass}>
            FICO score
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
          </label>

          <label className={labelClass}>
            Debt-to-income ratio (%)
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
            <span className="mt-1 block text-xs font-normal text-gray-500">
              Leave blank if not available.
            </span>
          </label>

          <label className={labelClass}>
            State
            <input
              className={fieldClass}
              type="text"
              maxLength={2}
              placeholder="e.g. NY"
              value={form.state}
              onChange={(e) => update("state", e.target.value.toUpperCase())}
            />
          </label>

          <label className={labelClass}>
            Property type
            <select
              className={fieldClass}
              value={form.propertyType}
              onChange={(e) => update("propertyType", e.target.value)}
            >
              <option value="single_family">Single-family</option>
              <option value="condo">Condominium</option>
              <option value="non_warrantable_condo">Non-warrantable condo</option>
              <option value="2_4_unit">2–4 unit</option>
            </select>
          </label>

          <label className={labelClass}>
            Occupancy
            <select
              className={fieldClass}
              value={form.occupancy}
              onChange={(e) => update("occupancy", e.target.value)}
            >
              <option value="primary">Primary residence</option>
              <option value="second_home">Second home</option>
              <option value="investment">Investment property</option>
            </select>
          </label>

          <label className={labelClass}>
            Loan purpose
            <select
              className={fieldClass}
              value={form.purpose}
              onChange={(e) => update("purpose", e.target.value)}
            >
              <option value="purchase">Purchase</option>
              <option value="rate_term">Rate-and-term refinance</option>
              <option value="cash_out">Cash-out refinance</option>
              <option value="delayed_financing">Delayed financing</option>
            </select>
          </label>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Loan program and rate term</h2>

        <div className="grid gap-4 md:grid-cols-2">
          <label className={labelClass}>
            Product program
            <select
              className={fieldClass}
              value={form.productType}
              onChange={(e) => update("productType", e.target.value)}
            >
              <option value="standard">Standard / conventional</option>
              <option value="jumbo">Jumbo</option>
              <option value="non_qm">Non-QM</option>
              <option value="dscr">DSCR</option>
              <option value="bank_statement">Bank statement</option>
              <option value="asset_qualifier">Asset qualifier</option>
            </select>
          </label>

          <label className={labelClass}>
            Rate term
            <select
              className={fieldClass}
              value={form.rateType}
              onChange={(e) => update("rateType", e.target.value)}
            >
              <option value="30yr_fixed">30-year fixed</option>
              <option value="15yr_fixed">15-year fixed</option>
              <option value="10yr_fixed">10-year fixed</option>
              <option value="7_1_arm">7/1 ARM</option>
              <option value="5_1_arm">5/1 ARM</option>
            </select>
          </label>
        </div>

        {form.productType === "dscr" && (
          <label className={`${labelClass} max-w-sm`}>
            Debt service coverage ratio (DSCR)
            <input
              className={fieldClass}
              type="number"
              min="0.01"
              step="0.01"
              placeholder="Optional, e.g. 1.25"
              value={form.dscr}
              onChange={(e) => update("dscr", e.target.value)}
            />
            <span className="mt-1 block text-xs font-normal text-gray-500">
              Enter the ratio as a number, such as 1.25.
            </span>
          </label>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Additional borrower factors</h2>
        <p className="text-sm text-gray-500">
          These optional factors can affect matrix pricing. Only select a
          condition when it applies.
        </p>

        <div className="grid gap-3 md:grid-cols-2">
          <label className="flex items-start gap-3 rounded-lg border border-gray-200 p-3 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={form.firstTimeHomebuyer}
              onChange={(e) => update("firstTimeHomebuyer", e.target.checked)}
            />
            <span>First-time homebuyer</span>
          </label>

          <label className="flex items-start gap-3 rounded-lg border border-gray-200 p-3 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={form.bankruptcySeasoningUnder2Years}
              onChange={(e) =>
                update("bankruptcySeasoningUnder2Years", e.target.checked)
              }
            />
            <span>Bankruptcy seasoning under 2 years</span>
          </label>

          <label className="flex items-start gap-3 rounded-lg border border-gray-200 p-3 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={form.foreclosureSeasoningUnder3Years}
              onChange={(e) =>
                update("foreclosureSeasoningUnder3Years", e.target.checked)
              }
            />
            <span>Foreclosure seasoning under 3 years</span>
          </label>
        </div>
      </section>

      {formError && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {formError}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="rounded-lg bg-blue-700 px-6 py-3 font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? "Calculating pricing..." : "Compare pricing"}
      </button>
    </form>
  );
}
