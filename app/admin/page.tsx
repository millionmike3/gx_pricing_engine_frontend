import { requireRole, ADMIN_ROLES } from "@/lib/server-auth";
import AdminPageClient from "./AdminPageClient";

export default async function AdminPage() {
  await requireRole(ADMIN_ROLES, "/admin");
  return <AdminPageClient />;
}
