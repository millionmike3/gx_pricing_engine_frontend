import { NextRequest, NextResponse } from "next/server";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  cookieOptions,
  getRequestSession,
} from "@/lib/server-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type BorrowerQuoteInput = {
  homeValue?: unknown;
  downPayment?: unknown;
  currentMortgageBalance?: unknown;
  creditScore?: unknown;
  propertyType?: unknown;
  purpose?: unknown;
  state?: unknown;
};

function clearSession(response: NextResponse) {
  response.cookies.delete(ACCESS_COOKIE);
  response.cookies.delete(REFRESH_COOKIE);
  return response;
}

function applyRotatedCookies(
  response: NextResponse,
  accessToken: string,
  refreshPair?: string,
) {
  response.cookies.set(ACCESS_COOKIE, accessToken, cookieOptions(15 * 60));

  if (refreshPair) {
    response.cookies.set(
      REFRESH_COOKIE,
      refreshPair,
      cookieOptions(30 * 24 * 60 * 60),
    );
  }

  return response;
}

function money(value: number) {
  return Math.round(value * 100) / 100;
}

function monthlyPrincipalAndInterest(
  principal: number,
  annualRate: number,
  months: number,
) {
  const monthlyRate = annualRate / 100 / 12;

  if (monthlyRate === 0) return money(principal / months);

  const payment =
    (principal * monthlyRate) /
    (1 - Math.pow(1 + monthlyRate, -months));

  return money(payment);
}

export async function POST(request: NextRequest) {
  const session = await getRequestSession(request);

  if (!session.ok) {
    const response = NextResponse.json(
      { error: session.error },
      { status: session.status },
    );

    if (session.status === 401) clearSession(response);
    return response;
  }

  if (session.user.role !== "BORROWER") {
    return applyRotatedCookies(
      NextResponse.json(
        { error: "Borrower account access is required." },
        { status: 403 },
      ),
      session.accessToken,
      session.rotatedRefreshPair,
    );
  }

  let body: BorrowerQuoteInput;

  try {
    const parsed: unknown = await request.json();

    if (
      !parsed ||
      typeof parsed !== "object" ||
      Array.isArray(parsed)
    ) {
      return applyRotatedCookies(
        NextResponse.json({ error: "Invalid request body." }, { status: 400 }),
        session.accessToken,
        session.rotatedRefreshPair,
      );
    }

    body = parsed as BorrowerQuoteInput;
  } catch {
    return applyRotatedCookies(
      NextResponse.json({ error: "Invalid request body." }, { status: 400 }),
      session.accessToken,
      session.rotatedRefreshPair,
    );
  }

  const homeValue = Number(body.homeValue);
  const creditScore = Number(body.creditScore);

  const purpose =
    typeof body.purpose === "string" ? body.purpose : "purchase";

  if (!["purchase", "refinance"].includes(purpose)) {
    return applyRotatedCookies(
      NextResponse.json(
        { error: "Choose purchase or refinance." },
        { status: 400 },
      ),
      session.accessToken,
      session.rotatedRefreshPair,
    );
  }

  const requestedAmount =
    purpose === "refinance"
      ? Number(body.currentMortgageBalance)
      : Number(body.downPayment);

  const validAmount =
    purpose === "refinance"
      ? requestedAmount > 0 && requestedAmount < homeValue
      : requestedAmount >= 0 && requestedAmount < homeValue;

  if (
    !Number.isFinite(homeValue) ||
    !Number.isFinite(requestedAmount) ||
    !Number.isInteger(creditScore) ||
    homeValue <= 0 ||
    !validAmount ||
    creditScore < 580 ||
    creditScore > 850
  ) {
    return applyRotatedCookies(
      NextResponse.json(
        {
          error:
            purpose === "refinance"
              ? "Enter a valid home value and current mortgage balance below the home value, plus a credit score between 580 and 850."
              : "Enter a valid home value and down payment, plus a credit score between 580 and 850.",
        },
        { status: 400 },
      ),
      session.accessToken,
      session.rotatedRefreshPair,
    );
  }

  const loanAmount = money(
    purpose === "refinance"
      ? requestedAmount
      : homeValue - requestedAmount,
  );
  const ltv = (loanAmount / homeValue) * 100;

  if (loanAmount < 50000 || loanAmount > 3000000 || ltv > 95) {
    return applyRotatedCookies(
      NextResponse.json(
        {
          error:
            "This estimate supports loan amounts from $50,000 to $3,000,000.",
        },
        { status: 400 },
      ),
      session.accessToken,
      session.rotatedRefreshPair,
    );
  }

  const propertyType =
    typeof body.propertyType === "string" ? body.propertyType : "single_family";

  const allowedPropertyTypes = [
    "single_family",
    "condo",
    "2_4_unit",
  ];

  if (!allowedPropertyTypes.includes(propertyType)) {
    return applyRotatedCookies(
      NextResponse.json(
        { error: "Choose a supported property type." },
        { status: 400 },
      ),
      session.accessToken,
      session.rotatedRefreshPair,
    );
  }


  const state =
    typeof body.state === "string" ? body.state.trim().toUpperCase() : "";

  if (state && !/^[A-Z]{2}$/.test(state)) {
    return applyRotatedCookies(
      NextResponse.json(
        { error: "Enter a valid two-letter state abbreviation." },
        { status: 400 },
      ),
      session.accessToken,
      session.rotatedRefreshPair,
    );
  }

  const engineUrl = process.env.PRICING_ENGINE_URL?.replace(/\/+$/, "");

  if (!engineUrl) {
    return applyRotatedCookies(
      NextResponse.json(
        { error: "Pricing service is not configured." },
        { status: 503 },
      ),
      session.accessToken,
      session.rotatedRefreshPair,
    );
  }

  try {
    const engineResponse = await fetch(`${engineUrl}/pricing/borrower/quote`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.accessToken}`,
        Accept: "application/json",
      },
      body: JSON.stringify({
        fico: creditScore,
        ltv,
        loan_amount: loanAmount,
        property_type: propertyType,
        purpose,
        ...(state ? { state } : {}),
      }),
      cache: "no-store",
    });

    const engineData: unknown = await engineResponse.json().catch(() => null);

    if (!engineResponse.ok) {
      const detail =
        typeof engineData === "object" &&
        engineData !== null &&
        "detail" in engineData &&
        typeof engineData.detail === "string"
          ? engineData.detail
          : "We could not calculate an estimate with those details.";

      return applyRotatedCookies(
        NextResponse.json({ error: detail }, { status: engineResponse.status }),
        session.accessToken,
        session.rotatedRefreshPair,
      );
    }

    const result =
      typeof engineData === "object" &&
      engineData !== null &&
      "result" in engineData
        ? engineData.result
        : null;

    const rate =
      typeof result === "object" &&
      result !== null &&
      "final_rate" in result
        ? Number(result.final_rate)
        : NaN;

    if (!Number.isFinite(rate) || rate <= 0 || rate >= 100) {
      return applyRotatedCookies(
        NextResponse.json(
          { error: "The pricing service returned an invalid rate." },
          { status: 502 },
        ),
        session.accessToken,
        session.rotatedRefreshPair,
      );
    }

    const response = NextResponse.json({
      quote: {
        loanAmount,
        estimatedRate: rate,
        estimatedMonthlyPrincipalAndInterest:
          monthlyPrincipalAndInterest(loanAmount, rate, 360),
        termMonths: 360,
        rateType: "30yr_fixed",
      },
      disclaimer:
        "Illustrative estimate only. Not an APR, loan approval, commitment to lend, or locked rate. Monthly payment excludes taxes, insurance, mortgage insurance, HOA fees, and other costs.",
    });

    return applyRotatedCookies(
      response,
      session.accessToken,
      session.rotatedRefreshPair,
    );
  } catch {
    return applyRotatedCookies(
      NextResponse.json(
        { error: "The pricing service is temporarily unavailable." },
        { status: 502 },
      ),
      session.accessToken,
      session.rotatedRefreshPair,
    );
  }
}



