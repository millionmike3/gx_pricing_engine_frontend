import "server-only";

import { NextRequest, NextResponse } from "next/server";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  ADMIN_ROLES,
  cookieOptions,
  getRequestSession,
} from "@/lib/server-auth";

type AdminMethod = "GET" | "POST" | "PUT";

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

export async function forwardAdminRequest(
  request: NextRequest,
  upstreamPath: string,
  method: AdminMethod,
): Promise<NextResponse> {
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

  if (!ADMIN_ROLES.includes(session.user.role as (typeof ADMIN_ROLES)[number])) {
    const response = NextResponse.json(
      { error: "Administrator access is required for this operation." },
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

  try {
    const headers = new Headers({
      Authorization: `Bearer ${session.accessToken}`,
      Accept: "application/json",
    });

    const contentType = request.headers.get("content-type");
    if (contentType) headers.set("Content-Type", contentType);

    const body =
      method === "GET" ? undefined : await request.arrayBuffer();

    const upstream = await fetch(
      `${engineUrl.replace(/\/+$/, "")}${upstreamPath}`,
      {
        method,
        headers,
        body,
        cache: "no-store",
      },
    );

    const response = new NextResponse(await upstream.text(), {
      status: upstream.status,
      headers: {
        "Content-Type":
          upstream.headers.get("content-type") || "application/json",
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