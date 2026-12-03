import { NextRequest, NextResponse } from "next/server";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "@/lib/server-auth";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const refreshPair = request.cookies.get(REFRESH_COOKIE)?.value;
  const base = process.env.AUTH_BACKEND_URL?.replace(/\/+$/, "");

  try {
    if (refreshPair && base) {
      await fetch(`${base}/auth/logout`, {
        method: "POST",
        headers: { Cookie: refreshPair },
        cache: "no-store",
      });
    }
  } catch {
    // Local cookies are cleared even if the upstream service is unavailable.
  }

  const response = NextResponse.json({ loggedOut: true });
  response.cookies.delete(ACCESS_COOKIE);
  response.cookies.delete(REFRESH_COOKIE);

  return response;
}