import type { Metadata } from "next";
import SalesChat from "@/components/sales/chat";
import { serverCompany } from "@/lib/company";

export function generateMetadata(): Metadata {
  const company = serverCompany();
  return {
    title: `${company.name} Sales Assistant`,
    description: `An AI sales representative for ${company.name} that works the quote conversation: finds the ${company.itemNoun}, checks inventory, captures the lead and alerts the sales team.`,
  };
}

export default function SalesAgentPage() {
  const company = serverCompany();
  return (
    <div className="industrial min-h-screen">
      <SalesChat />
      <p className="pb-6 text-center text-[11px] text-zinc-500">
        Standalone demo. Not connected to the {company.name} website, quote form or production inventory.
      </p>
    </div>
  );
}
