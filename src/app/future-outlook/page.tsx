import type { Metadata } from "next";
import Deck from "@/components/outlook/deck";
import { isPreset, serverCompany } from "@/lib/company";

export function generateMetadata(): Metadata {
  const company = serverCompany();
  return {
    title: `Future Outlook — ${company.name} growth opportunity`,
    description: `The AI-assisted growth opportunity for ${company.name}: a market view, a search-led strategy, a five-year scenario range and a 90-day pilot.`,
  };
}

export default function FutureOutlookPage() {
  const company = serverCompany();
  // The deck is a researched analysis of the DO Supply example. Rather than
  // re-skinning its numbers with another company's name, say so plainly.
  if (!isPreset(company)) {
    return (
      <main className="industrial flex min-h-screen items-center justify-center px-6">
        <div className="max-w-xl text-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-zinc-500">
            Future Outlook
          </p>
          <h1 className="mt-4 text-3xl font-bold text-white">
            No outlook deck for {company.name} yet.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-zinc-400">
            The built-in deck is a researched analysis of the DO Supply example
            company. Its market numbers are specific to that business, so they are
            not re-labelled for {company.name}. The content engine and sales agent
            already work from {company.name}&apos;s profile — a researched outlook
            is a separate piece of work.
          </p>
          <a
            href="/"
            className="mt-8 inline-block rounded-full border border-white/15 px-5 py-2.5 text-sm font-semibold text-zinc-100 hover:border-amber-400/50 hover:text-amber-300"
          >
            ← Back to the engine
          </a>
        </div>
      </main>
    );
  }
  return <Deck />;
}
