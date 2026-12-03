import { NextRequest } from "next/server";
import { forwardAdminRequest } from "@/lib/admin-proxy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  return forwardAdminRequest(request, "/admin/test-scenario", "POST");
}