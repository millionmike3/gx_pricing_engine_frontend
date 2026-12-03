import { requireRole } from "@/lib/server-auth";
import InvestorPageClient from "./InvestorPageClient";

const INVESTOR_ROLES = ["INVESTOR"] as const;

export default async function InvestorPage() {
  await requireRole(INVESTOR_ROLES, "/investor");
  return <InvestorPageClient />;
}
