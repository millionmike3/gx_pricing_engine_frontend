"use client";

import { FormEvent, useState } from "react";

type BorrowerQuote = {
  quote?: {
    loanAmount: number;
    estimatedRate: number;
    estimatedMonthlyPrincipalAndInterest: number;
    termMonths: number;
    rateType: string;
  };
  disclaimer?: string;
  error?: string;
};

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const preciseMoney = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export default function BorrowerDashboard() {
  const [purpose, setPurpose] = useState("purchase");
  const [homeValue, setHomeValue] = useState("450000");
  const [downPayment, setDownPayment] = useState("90000");
  const [mortgageBalance, setMortgageBalance] = useState("300000");
  const [creditScore, setCreditScore] = useState("740");
  const [propertyType, setPropertyType] = useState("single_family");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<BorrowerQuote | null>(null);

  async function calculateEstimate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setResult(null);
    setLoading(true);

    try {
      const response = await fetch("/api/borrower/pricing/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          homeValue: Number(homeValue),
          ...(purpose === "purchase"
            ? { downPayment: Number(downPayment) }
            : { currentMortgageBalance: Number(mortgageBalance) }),
          creditScore: Number(creditScore),
          propertyType,
          purpose,
        }),
      });

      const data = (await response.json()) as BorrowerQuote;

      if (!response.ok) {
        throw new Error(data.error || "Unable to calculate your estimate.");
      }

      if (!data.quote) {
        throw new Error("The pricing service returned an incomplete estimate.");
      }

      setResult(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="bg-slate-950 px-6 py-7 text-white sm:px-8">
          <p className="text-sm font-medium tracking-wide text-emerald-300">
            SUBSTANTIAL FUNDING · BORROWER CENTER
          </p>
          <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">
            Explore your mortgage estimate.
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
            Get an initial view of a potential 30-year fixed-rate mortgage
            using your property and credit details.
          </p>
        </div>

        <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[1.1fr_0.9fr]">
          <form onSubmit={calculateEstimate} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-800">
                What are you looking to do?
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPurpose("purchase");
                    setResult(null);
                    setError("");
                  }}
                  aria-pressed={purpose === "purchase"}
                  className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                    purpose === "purchase"
                      ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  Buy a home
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPurpose("refinance");
                    setResult(null);
                    setError("");
                  }}
                  aria-pressed={purpose === "refinance"}
                  className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                    purpose === "refinance"
                      ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  Refinance
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="homeValue" className="mb-2 block text-sm font-medium text-slate-700">
                Estimated property value
              </label>
              <div className="flex items-center rounded-xl border border-slate-300 px-3 focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-100">
                <span className="text-slate-500">$</span>
                <input
                  id="homeValue"
                  type="number"
                  min="1"
                  step="1000"
                  required
                  value={homeValue}
                  onChange={(event) => setHomeValue(event.target.value)}
                  className="w-full rounded-xl px-2 py-3 text-slate-900 outline-none"
                />
              </div>
            </div>

            {purpose === "purchase" ? (
              <div>
                <label htmlFor="downPayment" className="mb-2 block text-sm font-medium text-slate-700">
                  Planned down payment
                </label>
                <div className="flex items-center rounded-xl border border-slate-300 px-3 focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-100">
                  <span className="text-slate-500">$</span>
                  <input
                    id="downPayment"
                    type="number"
                    min="0"
                    step="1000"
                    required
                    value={downPayment}
                    onChange={(event) => setDownPayment(event.target.value)}
                    className="w-full rounded-xl px-2 py-3 text-slate-900 outline-none"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label htmlFor="mortgageBalance" className="mb-2 block text-sm font-medium text-slate-700">
                  Current mortgage balance
                </label>
                <div className="flex items-center rounded-xl border border-slate-300 px-3 focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-100">
                  <span className="text-slate-500">$</span>
                  <input
                    id="mortgageBalance"
                    type="number"
                    min="1"
                    step="1000"
                    required
                    value={mortgageBalance}
                    onChange={(event) => setMortgageBalance(event.target.value)}
                    className="w-full rounded-xl px-2 py-3 text-slate-900 outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="creditScore" className="mb-2 block text-sm font-medium text-slate-700">
                Estimated credit score
              </label>
              <select
                id="creditScore"
                value={creditScore}
                onChange={(event) => setCreditScore(event.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              >
                <option value="800">800+</option>
                <option value="780">780–799</option>
                <option value="760">760–779</option>
                <option value="740">740–759</option>
                <option value="720">720–739</option>
                <option value="700">700–719</option>
                <option value="680">680–699</option>
                <option value="660">660–679</option>
                <option value="640">640–659</option>
                <option value="620">620–639</option>
                <option value="600">600–619</option>
                <option value="580">580–599</option>
                <option value="550">550–579</option>
                <option value="500">500–549</option>
                <option value="400">Below 500</option>
              </select>
              <p className="mt-1 text-xs text-slate-500">
                Choose the range closest to your estimate.
              </p>
            </div>

            <div>
              <label htmlFor="propertyType" className="mb-2 block text-sm font-medium text-slate-700">
                Property type
              </label>
              <select
                id="propertyType"
                value={propertyType}
                onChange={(event) => setPropertyType(event.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              >
                <option value="single_family">Single-family home</option>
                <option value="condo">Condominium</option>
                <option value="2_4_unit">2–4 unit property</option>
              </select>
            </div>

            {error && (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-emerald-700 px-5 py-3.5 font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Calculating estimate..." : "Calculate my estimate"}
            </button>
          </form>

          <aside className="rounded-2xl bg-slate-50 p-5 sm:p-6">
            <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              Your estimated results
            </p>

            {result?.quote ? (
              <div className="mt-5 space-y-5" aria-live="polite">
                <div>
                  <p className="text-sm text-slate-500">Estimated interest rate</p>
                  <p className="mt-1 text-4xl font-bold tracking-tight text-slate-950">
                    {result.quote.estimatedRate.toFixed(3)}%
                  </p>
                  <p className="mt-1 text-xs text-slate-500">30-year fixed · indicative estimate</p>
                </div>

                <div className="rounded-xl border border-emerald-100 bg-white p-4">
                  <p className="text-sm text-slate-500">
                    Estimated monthly principal & interest
                  </p>
                  <p className="mt-1 text-3xl font-bold text-emerald-800">
                    {preciseMoney.format(
                      result.quote.estimatedMonthlyPrincipalAndInterest,
                    )}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Principal and interest only
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">Estimated loan amount</p>
                  <p className="mt-1 text-xl font-semibold text-slate-900">
                    {money.format(result.quote.loanAmount)}
                  </p>
                </div>

                <p className="border-t border-slate-200 pt-4 text-xs leading-5 text-slate-500">
                  {result.disclaimer}
                </p>
              </div>
            ) : (
              <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-white p-5">
                <div className="text-3xl text-emerald-700">⌂</div>
                <p className="mt-3 font-semibold text-slate-800">
                  Your estimate starts here.
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Enter a few details to see an indicative rate and estimated
                  monthly principal-and-interest payment.
                </p>
              </div>
            )}

            <p className="mt-5 text-xs leading-5 text-slate-500">
              Estimates are subject to eligibility, property, loan, and
              underwriting review. No credit decision is made by this
              calculator.
            </p>
          </aside>
        </div>
      </section>
    </div>
  );
}
