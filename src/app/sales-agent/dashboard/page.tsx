import type { Metadata } from "next";
import Dashboard from "@/components/sales/dashboard";
import { serverCompany } from "@/lib/company";

export function generateMetadata(): Metadata {
  return { title: `${serverCompany().name} Sales Dashboard` };
}

export default function DashboardPage() {
  return (
    <div className="min-h-screen bg-black/30 text-zinc-100">
      <Dashboard />
    </div>
  );
}
