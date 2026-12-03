"use client";

import ScenarioTester from "./components/ScenarioTester";
import MatrixUploader from "./components/MatrixUploader";
import AdminDashboard from "./components/AdminDashboard";
import BaseRateManager from "./components/BaseRateManager";

export default function AdminPage() {
  return (
    <div className="gx-admin-page space-y-6 p-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
        <p className="text-gray-600">
          Monitor the pricing engine, manage base rates, upload pricing matrices,
          and test borrower scenarios.
        </p>
      </header>

      <AdminDashboard />
      <BaseRateManager />
      <ScenarioTester />
      <MatrixUploader />
    </div>
  );
}
