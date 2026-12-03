import { NextRequest } from "next/server";
import { forwardAdminRequest } from "@/lib/admin-proxy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return forwardAdminRequest(request, "/pricing/base-rates", "GET");
}

export async function PUT(request: NextRequest) {
  return forwardAdminRequest(request, "/pricing/base-rates", "PUT");
}