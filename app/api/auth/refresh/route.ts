import { NextRequest, NextResponse } from "next/server";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  APP_ROLES,
} from "@/lib/server-auth";

export const runtime = "nodejs";

function authUrl() {
  const value = process.env.AUTH_BACKEND_URL;
  if (!value) throw new Error("Authentication service is not configured.");
  return value.replace(/\/+$/, "");
}

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

function getRefreshPair(headers: Headers): string | null {
  const extended = headers as Headers & { getSetCookie?: () => string[] };
  const values = extended.getSetCookie?.() ?? [
    headers.get("set-cookie") ?? "",
  ];

  const match = values.find((value) => /(?:^|;\s*)path=\/auth(?:;|$)/i.test(value));
  return match?.split(";")[0]?.trim() || null;
}

export async function POST(request: NextRequest) {
  const refreshPair = request.cookies.get(REFRESH_COOKIE)?.value;

  if (!refreshPair || !/^[^=;]+=.*/.test(refreshPair)) {
    return NextResponse.json({ error: "Session expired." }, { status: 401 });
  }

  try {
    const upstream = await fetch(`${authUrl()}/auth/refresh`, {
      method: "POST",
      headers: { Cookie: refreshPair },
      cache: "no-store",
    });

    const data = await upstream.json().catch(() => null);

    if (!upstream.ok) {
      const status =
        upstream.status === 401
          ? 401
          : upstream.status === 403
            ? 403
            : upstream.status >= 500
              ? 503
              : 502;

      const response = NextResponse.json(
        {
          error:
            status === 401
              ? "Session expired. Please sign in again."
              : status === 403
                ? "This account is not authorized."
                : "The authentication service could not refresh this session.",
        },
        { status },
      );

      if (status === 401 || status === 403) {
        response.cookies.delete(ACCESS_COOKIE);
        response.cookies.delete(REFRESH_COOKIE);
      }

      return response;
    }

    if (typeof data?.accessToken !== "string") {
      return NextResponse.json(
        { error: "Authentication service returned an invalid refresh response." },
        { status: 502 },
      );
    }

    if (
      typeof data.role !== "string" ||
      !APP_ROLES.includes(data.role as (typeof APP_ROLES)[number])
    ) {
      const response = NextResponse.json(
        { error: "Invalid account role." },
        { status: 403 },
      );
      response.cookies.delete(ACCESS_COOKIE);
      response.cookies.delete(REFRESH_COOKIE);
      return response;
    }

    const nextRefreshPair = getRefreshPair(upstream.headers);

    if (!nextRefreshPair) {
      return NextResponse.json(
        { error: "Authentication service did not rotate the refresh cookie." },
        { status: 502 },
      );
    }

    const response = NextResponse.json({
      authenticated: true,
      role: data.role,
    });

    response.cookies.set(ACCESS_COOKIE, data.accessToken, cookieOptions(15 * 60));
    response.cookies.set(REFRESH_COOKIE, nextRefreshPair, cookieOptions(30 * 24 * 60 * 60));

    return response;
  } catch {
    return NextResponse.json(
      { error: "Authentication service is unavailable." },
      { status: 503 },
    );
  }
}

