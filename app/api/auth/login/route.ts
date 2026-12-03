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

function refreshCookiePair(headers: Headers): string | null {
  const extended = headers as Headers & { getSetCookie?: () => string[] };
  const values = extended.getSetCookie?.() ?? [
    headers.get("set-cookie") ?? "",
  ];

  const match = values.find((value) => /(?:^|;\s*)path=\/auth(?:;|$)/i.test(value));
  if (!match) return null;

  return match.split(";")[0]?.trim() || null;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!email || !password || email.length > 254 || password.length > 128) {
      return NextResponse.json(
        { error: "Enter a valid email address and password." },
        { status: 400 },
      );
    }

    const upstream = await fetch(`${authUrl()}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      cache: "no-store",
    });

    const data = await upstream.json().catch(() => null);

    if (!upstream.ok) {
      return NextResponse.json(
        { error: data?.message || "Unable to sign in." },
        { status: upstream.status },
      );
    }

    const diagnostics = {
      responseIsObject: !!data && typeof data === "object",
      accessTokenIsString: typeof data?.accessToken === "string" && data.accessToken.length > 0,
      roleIsString: typeof data?.role === "string",
      roleIsAllowed: typeof data?.role === "string" &&
        APP_ROLES.includes(data.role as (typeof APP_ROLES)[number]),
      userIsObject: !!data?.user && typeof data.user === "object",
      userIdIsPositiveInteger: Number.isInteger(data?.user?.id) && data.user.id > 0,
      userEmailIsValid: typeof data?.user?.email === "string" && !!data.user.email.trim(),
      userRoleIsString: typeof data?.user?.role === "string",
      userRoleMatches: typeof data?.user?.role === "string" && data.user.role === data?.role,
      usernameHasValidType: data?.user?.username === null ||
        data?.user?.username === undefined ||
        typeof data?.user?.username === "string",
    };

    if (Object.values(diagnostics).some((value) => value !== true)) {
      return NextResponse.json(
        {
          error: "Authentication service returned an invalid session.",
          diagnostics,
        },
        { status: 502 },
      );
    }

    const refreshPair = refreshCookiePair(upstream.headers);

    if (!refreshPair) {
      return NextResponse.json(
        { error: "Authentication service did not issue a refresh cookie." },
        { status: 502 },
      );
    }

    const response = NextResponse.json({
      authenticated: true,
      user: {
        id: data.user.id,
        email: data.user.email,
        username: data.user.username ?? null,
        role: data.user.role,
      },
      role: data.role,
    });

    response.cookies.set(ACCESS_COOKIE, data.accessToken, cookieOptions(15 * 60));
    response.cookies.set(REFRESH_COOKIE, refreshPair, cookieOptions(30 * 24 * 60 * 60));

    return response;
  } catch {
    return NextResponse.json(
      { error: "Authentication service is unavailable." },
      { status: 503 },
    );
  }
}


