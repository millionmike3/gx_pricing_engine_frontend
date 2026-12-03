import { NextRequest, NextResponse } from "next/server";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  cookieOptions,
  getRequestSession,
} from "@/lib/server-auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const ALLOWED_DESTINATIONS = new Set([
  "/pricing",
  "/admin",
  "/investor",
  "/borrower",
]);

export async function GET(request: NextRequest) {
  const requestedPath = request.nextUrl.searchParams.get("next") ?? "/";
  const destination = ALLOWED_DESTINATIONS.has(requestedPath)
    ? requestedPath
    : "/";

  const session = await getRequestSession(request);

  if (!session.ok) {
    const loginUrl = new URL("/login", request.url);

    if (session.status === 401) {
      const response = NextResponse.redirect(loginUrl);
      response.cookies.delete(ACCESS_COOKIE);
      response.cookies.delete(REFRESH_COOKIE);
      return response;
    }

    if (session.status === 403) {
      const response = NextResponse.redirect(
        new URL("/unauthorized", request.url),
      );
      response.cookies.delete(ACCESS_COOKIE);
      response.cookies.delete(REFRESH_COOKIE);
      return response;
    }

    loginUrl.searchParams.set("error", "auth_unavailable");
    return NextResponse.redirect(loginUrl);
  }

  const response = NextResponse.redirect(
    new URL(destination, request.url),
  );

  response.cookies.set(
    ACCESS_COOKIE,
    session.accessToken,
    cookieOptions(15 * 60),
  );

  if (session.rotatedRefreshPair) {
    response.cookies.set(
      REFRESH_COOKIE,
      session.rotatedRefreshPair,
      cookieOptions(30 * 24 * 60 * 60),
    );
  }

  return response;
}

