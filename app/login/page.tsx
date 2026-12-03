"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

function destinationForRole(role: string): string {
  switch (role) {
    case "ADMIN":
    case "OWNER":
      return "/admin";
    case "INVESTOR":
      return "/investor";
    case "BORROWER":
      return "/borrower";
    case "STAFF":
    case "LOAN_OFFICER":
    case "UNDERWRITER":
    case "PROCESSOR":
    case "SERVICING":
      return "/pricing";
    default:
      return "/unauthorized";
  }
}

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
        cache: "no-store",
      });

      const data = await response.json().catch(() => null);

      if (!response.ok || data?.authenticated !== true) {
        setError(data?.error || "Unable to sign in. Check your credentials.");
        return;
      }

      if (typeof data.role !== "string") {
        setError("The authentication service returned an invalid account role.");
        return;
      }

      router.replace(destinationForRole(data.role));
      router.refresh();
    } catch {
      setError("The authentication service is unavailable. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md gx-card p-8 space-y-7">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-gx-accent-blue">
            GenXBaby OS
          </h1>
          <p className="text-gray-400">
            Sign in to your authorized workspace.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <label htmlFor="email" className="block text-sm font-medium">
              Email address
            </label>
            <input
              id="email"
              type="email"
              autoComplete="username"
              required
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-lg border border-gx-border bg-transparent px-4 py-3"
              placeholder="you@example.com"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="password" className="block text-sm font-medium">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              maxLength={128}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-lg border border-gx-border bg-transparent px-4 py-3"
              placeholder="Enter your password"
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-500">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="gx-btn w-full rounded-lg px-5 py-3 font-semibold disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="text-center text-sm text-gray-400">
          <Link href="/" className="underline hover:text-white">
            Return to home
          </Link>
        </p>
      </div>
    </div>
  );
}

