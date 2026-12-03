import Link from "next/link";

export default function UnauthorizedPage() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg gx-card p-8 text-center space-y-5">
        <h1 className="text-3xl font-bold text-gx-accent-blue">
          Access Restricted
        </h1>
        <p className="text-gray-400">
          Your account does not have permission to access this workspace.
          Sign in with an authorized account or return to the home page.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <Link href="/login" className="gx-btn rounded-lg px-5 py-3">
            Sign In
          </Link>
          <Link href="/" className="rounded-lg border border-gx-border px-5 py-3">
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
