import { requireRole, BORROWER_ROLES } from "@/lib/server-auth";
import BorrowerDashboard from "./components/BorrowerDashboard";

export default async function BorrowerPage() {
  await requireRole(BORROWER_ROLES, "/borrower");

  return (
    <div className="p-6 space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">Borrower Portal</h1>
        <p className="text-gray-600">
          Loan application, eligibility, and document upload.
        </p>
      </div>

      <BorrowerDashboard />
    </div>
  );
}
