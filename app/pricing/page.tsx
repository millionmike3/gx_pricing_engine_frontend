import { requireRole, PRICING_ROLES } from "@/lib/server-auth";
import PricingPageClient from "./PricingPageClient";

export default async function PricingPage() {
  await requireRole(PRICING_ROLES, "/pricing");
  return <PricingPageClient />;
}
