import type { PricingResult } from "../hooks/usePricingEngine";

function formatPoints(value: number) {
  const amount = Number(value);
  return `${amount > 0 ? "+" : ""}${amount.toFixed(4)} pts`;
}

function formatLabel(value: string) {
  return value
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function ComparisonTable({
  data,
}: {
  data: PricingResult;
}) {
  const adjustments = data.adjustments ?? {};

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-lg bg-gray-50 p-3">
          <p className="text-gray-500">
            {data.adjustment_source === "absoluteRateGrids"
              ? "Absolute FICO / LTV grid rate"
              : "Base rate"}
          </p>
          <p className="mt-1 font-semibold">{Number(data.base_rate).toFixed(4)}%</p>
        </div>

        <div className="rounded-lg bg-gray-50 p-3">
          <p className="text-gray-500">FICO / LTV adjustment</p>
          <p className="mt-1 font-semibold">
            {formatPoints(data.fico_ltv_adjustment)}
          </p>
        </div>

        <div className="rounded-lg bg-gray-50 p-3">
          <p className="text-gray-500">Other matrix adjustments</p>
          <p className="mt-1 font-semibold">
            {formatPoints(
              Object.values(adjustments).reduce(
                (total, value) => total + Number(value),
                0
              )
            )}
          </p>
        </div>

        <div className="rounded-lg bg-gray-50 p-3">
          <p className="text-gray-500">Investor adjustment</p>
          <p className="mt-1 font-semibold">
            {formatPoints(data.investor_adjustment)}
          </p>
        </div>
      </div>

      <div>
        <h4 className="mb-2 text-sm font-semibold">Pricing methodology</h4>
        <p className="text-xs text-gray-600">
          {data.adjustment_source || "Pricing source not specified"}
        </p>
        {data.adjustment_source === "absoluteRateGrids" && (
          <p className="mt-1 text-xs text-gray-500">
            The absolute FICO/LTV grid supplies the starting rate; legacy
            FICO/LTV tier adjustments are not added on top.
          </p>
        )}
      </div>

      <div>
        <h4 className="mb-2 text-sm font-semibold">Adjustment breakdown</h4>
        {Object.keys(adjustments).length === 0 ? (
          <p className="text-sm text-gray-500">
            No additional matrix adjustments were returned.
          </p>
        ) : (
          <div className="divide-y divide-gray-100 rounded-lg border border-gray-200">
            {Object.entries(adjustments).map(([name, value]) => (
              <div
                key={name}
                className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
              >
                <span className="text-gray-700">{formatLabel(name)}</span>
                <span className="font-medium tabular-nums">
                  {formatPoints(value)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <p className="text-xs text-gray-500">
        Adjustment values are displayed in percentage points, as returned by
        the pricing engine. This result does not calculate APR, fees, points,
        or a monthly payment.
      </p>
    </div>
  );
}
