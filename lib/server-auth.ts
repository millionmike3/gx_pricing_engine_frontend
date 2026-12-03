import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";

export const ACCESS_COOKIE = "gx_access_token";
export const REFRESH_COOKIE = "gx_refresh_cookie";

export const PRICING_ROLES = [
  "STAFF",
  "LOAN_OFFICER",
  "UNDERWRITER",
  "INVESTOR",
  "ADMIN",
  "OWNER",
] as const;

export const APP_ROLES = [
  ...PRICING_ROLES,
  "BORROWER",
  "PROCESSOR",
  "SERVICING",
] as const;

export const PROCESSOR_ROLES = ["PROCESSOR"] as const;
export const BORROWER_ROLES = ["BORROWER"] as const;

export const ADMIN_ROLES = ["ADMIN", "OWNER"] as const;

export type AppUser = {
  id: number;
  email: string;
  username?: string | null;
  role: string;
  status: string;
};

export type RequestSession =
  | {
      ok: true;
      user: AppUser;
      accessToken: string;
      rotatedRefreshPair?: string;
    }
  | {
      ok: false;
      status: number;
      error: string;
    };

export function authBackendUrl() {
  const value = process.env.AUTH_BACKEND_URL;
  if (!value) throw new Error("AUTH_BACKEND_URL is not configured.");
  return value.replace(/\/+$/, "");
}

export function cookieOptions(maxAge: number) {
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

  const match = values.find((value) =>
    /(?:^|;\s*)path=\/auth(?:;|$)/i.test(value),
  );

  return match?.split(";")[0]?.trim() || null;
}

async function fetchProfile(accessToken: string): Promise<{
  response: Response;
  user: AppUser | null;
}> {
  const response = await fetch(`${authBackendUrl()}/auth/me`, {
    method: "GET",
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });

  if (!response.ok) return { response, user: null };

  const data = await response.json().catch(() => null);
  const user = data?.user;

  if (
    !user ||
    !Number.isInteger(user.id) ||
    typeof user.role !== "string" ||
    typeof user.email !== "string" ||
    user.status !== "ACTIVE"
  ) {
    return { response, user: null };
  }

  return { response, user: user as AppUser };
}

export async function getRequestSession(
  request: NextRequest,
): Promise<RequestSession> {
  try {
    const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
    const refreshPair = request.cookies.get(REFRESH_COOKIE)?.value;

    if (accessToken) {
      const current = await fetchProfile(accessToken);

      if (current.user) {
        if (!APP_ROLES.includes(current.user.role as (typeof APP_ROLES)[number])) {
          return {
            ok: false,
            status: 403,
            error: "This account does not have an authorized application role.",
          };
        }

        return { ok: true, user: current.user, accessToken };
      }

      if (current.response.ok) {
        return {
          ok: false,
          status: 403,
          error: "The account is not active or its profile is invalid.",
        };
      }

      if (current.response.status !== 401) {
        return {
          ok: false,
          status: current.response.status || 502,
          error: "Unable to verify the current session.",
        };
      }
    }

    if (!refreshPair || !/^[^=;]+=.*/.test(refreshPair)) {
      return { ok: false, status: 401, error: "Session expired. Please sign in again." };
    }

    const refreshed = await fetch(`${authBackendUrl()}/auth/refresh`, {
      method: "POST",
      headers: { Cookie: refreshPair },
      cache: "no-store",
    });

    const refreshData = await refreshed.json().catch(() => null);

    if (!refreshed.ok) {
      if (refreshed.status === 401) {
        return {
          ok: false,
          status: 401,
          error: "Session expired. Please sign in again.",
        };
      }

      if (refreshed.status === 403) {
        return {
          ok: false,
          status: 403,
          error: "This account is not authorized.",
        };
      }

      return {
        ok: false,
        status: refreshed.status >= 500 ? 503 : 502,
        error: "The authentication service could not refresh this session.",
      };
    }

    if (typeof refreshData?.accessToken !== "string") {
      return {
        ok: false,
        status: 502,
        error: "The authentication service returned an invalid refresh response.",
      };
    }

    if (
      typeof refreshData.role !== "string" ||
      !APP_ROLES.includes(refreshData.role as (typeof APP_ROLES)[number])
    ) {
      return { ok: false, status: 403, error: "This account cannot access staff pricing." };
    }

    const rotatedRefreshPair = getRefreshPair(refreshed.headers);

    if (!rotatedRefreshPair) {
      return {
        ok: false,
        status: 502,
        error: "Authentication service did not rotate the refresh cookie.",
      };
    }

    const nextToken = refreshData.accessToken;
    const verified = await fetchProfile(nextToken);

    if (!verified.user) {
      const status = verified.response.ok
        ? 403
        : verified.response.status === 401
          ? 401
          : verified.response.status >= 500
            ? 503
            : 502;

      return {
        ok: false,
        status,
        error: "The refreshed session could not be verified.",
      };
    }

    if (
      verified.user.role !== refreshData.role ||
      !APP_ROLES.includes(verified.user.role as (typeof APP_ROLES)[number])
    ) {
      return {
        ok: false,
        status: 403,
        error: "The refreshed account role could not be authorized.",
      };
    }

    return {
      ok: true,
      user: verified.user,
      accessToken: nextToken,
      rotatedRefreshPair,
    };
  } catch {
    return {
      ok: false,
      status: 503,
      error: "Authentication service is unavailable.",
    };
  }
}

export async function getCurrentUser(): Promise<AppUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ACCESS_COOKIE)?.value;

  if (!token) return null;

  try {
    const { user } = await fetchProfile(token);
    return user;
  } catch {
    return null;
  }
}

export async function requireRole(
  roles: readonly string[],
  returnTo: string,
) {
  const user = await getCurrentUser();

  if (!user) {
    const allowedPaths = ["/pricing", "/admin", "/investor", "/borrower"];
    const safeReturnTo = allowedPaths.includes(returnTo) ? returnTo : "/";

    redirect(
      `/auth/continue?next=${encodeURIComponent(safeReturnTo)}`,
    );
  }

  if (!roles.includes(user.role)) redirect("/unauthorized");

  return user;
}







