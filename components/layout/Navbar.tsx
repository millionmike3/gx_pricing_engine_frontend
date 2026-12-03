"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type SessionUser = {
  id: number;
  email: string;
  username: string | null;
  role: string;
};

type NavItem = {
  name: string;
  href: string;
};

function navigationForRole(role: string | null): NavItem[] {
  const items: NavItem[] = [{ name: "Home", href: "/" }];

  switch (role) {
    case "ADMIN":
    case "OWNER":
      items.push(
        { name: "Pricing", href: "/pricing" },
        { name: "Admin", href: "/admin" },
      );
      break;

    case "INVESTOR":
      items.push(
        { name: "Pricing", href: "/pricing" },
        { name: "Investor", href: "/investor" },
      );
      break;

    case "STAFF":
    case "LOAN_OFFICER":
    case "UNDERWRITER":
      items.push({ name: "Pricing", href: "/pricing" });
      break;

    case "BORROWER":
      items.push({ name: "Borrower", href: "/borrower" });
      break;
  }

  return items;
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const [user, setUser] = useState<SessionUser | null>(null);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadSession() {
      try {
        const response = await fetch("/api/auth/session", {
          method: "GET",
          cache: "no-store",
          credentials: "same-origin",
        });

        const data = await response.json().catch(() => null);

        if (
          active &&
          response.ok &&
          data?.authenticated === true &&
          typeof data?.user?.role === "string"
        ) {
          setUser(data.user as SessionUser);
        } else if (active) {
          setUser(null);
        }
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setSessionChecked(true);
      }
    }

    void loadSession();

    return () => {
      active = false;
    };
  }, [pathname]);

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        cache: "no-store",
        credentials: "same-origin",
      });
    } finally {
      setUser(null);
      setLoggingOut(false);
      router.replace("/login");
      router.refresh();
    }
  }

  const navItems = navigationForRole(user?.role ?? null);

  return (
    <nav className="w-full bg-gx-bg-light border-b border-gx-border px-4 md:px-6 py-4 shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2 md:gap-4">
          {navItems.map((item) => {
            const isActive = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`
                  px-3 md:px-4 py-2 rounded-full font-semibold transition-colors
                  ${
                    isActive
                      ? "bg-gradient-to-r from-violet-500 to-blue-600 text-white shadow-md"
                      : "bg-gradient-to-r from-purple-600 to-indigo-700 text-white opacity-80 hover:opacity-100"
                  }
                `}
              >
                {item.name}
              </Link>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          {sessionChecked && user ? (
            <>
              <span className="hidden lg:inline text-sm text-gray-400">
                {user.username || user.email} · {user.role}
              </span>

              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="rounded-full border border-gx-border px-4 py-2 text-sm font-semibold hover:bg-white/10 disabled:opacity-60"
              >
                {loggingOut ? "Signing out..." : "Sign Out"}
              </button>
            </>
          ) : sessionChecked ? (
            <Link
              href="/login"
              className="rounded-full bg-gradient-to-r from-violet-500 to-blue-600 px-4 py-2 font-semibold text-white"
            >
              Sign In
            </Link>
          ) : (
            <span className="text-sm text-gray-400">Checking session...</span>
          )}
        </div>
      </div>
    </nav>
  );
}
