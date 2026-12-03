import { NextRequest, NextResponse } from "next/server";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  cookieOptions,
  getRequestSession,
} from "@/lib/server-auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const session = await getRequestSession(request);

  if (!session.ok) {
    const response = NextResponse.json(
      {
        authenticated: false,
        error: session.error,
      },
      { status: session.status },
    );

    if (session.status === 401 || session.status === 403) {
      response.cookies.delete(ACCESS_COOKIE);
      response.cookies.delete(REFRESH_COOKIE);
    }

    return response;
  }

  const response = NextResponse.json({
    authenticated: true,
    user: {
      id: session.user.id,
      email: session.user.email,
      username: session.user.username ?? null,
      role: session.user.role,
    },
  });

  // Persist rotated credentials only when a refresh actually occurred.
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