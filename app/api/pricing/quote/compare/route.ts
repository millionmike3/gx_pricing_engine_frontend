import { NextRequest, NextResponse } from "next/server";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  PRICING_ROLES,
  cookieOptions,
  getRequestSession,
} from "@/lib/server-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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

export async function POST(request: NextRequest) {
  const session = await getRequestSession(request);

  if (!session.ok) {
    const response = NextResponse.json(
      { error: session.error },
      { status: session.status },
    );

    if (session.status === 401) {
      response.cookies.delete(ACCESS_COOKIE);
      response.cookies.delete(REFRESH_COOKIE);
    }

    return response;
  }

  if (!PRICING_ROLES.includes(session.user.role as (typeof PRICING_ROLES)[number])) {
    const response = NextResponse.json(
      { error: "Your account is not authorized to use pricing." },
      { status: 403 },
    );

    if (session.rotatedRefreshPair) {
      response.cookies.set(
        ACCESS_COOKIE,
        session.accessToken,
        cookieOptions(15 * 60),
      );
      response.cookies.set(
        REFRESH_COOKIE,
        session.rotatedRefreshPair,
        cookieOptions(30 * 24 * 60 * 60),
      );
    }

    return response;
  }

  const engineUrl = process.env.PRICING_ENGINE_URL;

  if (!engineUrl) {
    return applyRotatedCookies(
      NextResponse.json(
        { error: "Pricing engine is not configured on the server." },
        { status: 503 },
      ),
      session.accessToken,
      session.rotatedRefreshPair,
    );
  }

  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return applyRotatedCookies(
      NextResponse.json({ error: "Invalid JSON request." }, { status: 400 }),
      session.accessToken,
      session.rotatedRefreshPair,
    );
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return applyRotatedCookies(
      NextResponse.json(
        { error: "A pricing request object is required." },
        { status: 400 },
      ),
      session.accessToken,
      session.rotatedRefreshPair,
    );
  }

  try {
    const upstream = await fetch(
      `${engineUrl.replace(/\/+$/, "")}/pricing/quote/compare`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.accessToken}`,
        },
        body: JSON.stringify(payload),
        cache: "no-store",
      },
    );

    const responseBody = await upstream.text();
    const response = new NextResponse(responseBody, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("content-type") || "application/json",
        "Cache-Control": "no-store",
      },
    });

    if (session.rotatedRefreshPair) {
      response.cookies.set(
        ACCESS_COOKIE,
        session.accessToken,
        cookieOptions(15 * 60),
      );
      response.cookies.set(
        REFRESH_COOKIE,
        session.rotatedRefreshPair,
        cookieOptions(30 * 24 * 60 * 60),
      );
    }

    return response;
  } catch {
    return applyRotatedCookies(
      NextResponse.json(
        { error: "Pricing engine is unavailable. Please try again." },
        { status: 502 },
      ),
      session.accessToken,
      session.rotatedRefreshPair,
    );
  }
}