"use client";

import { useEffect, useState } from "react";
import { Building2, RotateCcw, X } from "lucide-react";
import { BLANK_PROFILE, DO_SUPPLY_PROFILE, slugify, type CompanyProfile } from "@/lib/company";
import { useCompany } from "./company-provider";

/**
 * Company switcher: pick the DO Supply example, start from a blank profile,
 * or edit the active company's facts. Everything the engine generates —
 * posts, scripts, emails, SEO, creatives, the sales agent — is grounded in
 * this profile, and it is saved in this browser only.
 */

const FIELDS: {
  key: keyof CompanyProfile;
  label: string;
  placeholder: string;
  area?: boolean;
}[] = [
  { key: "name", label: "Company name *", placeholder: "Acme Roofing Co." },
  { key: "tagline", label: "Tagline / positioning", placeholder: "The roof over Raleigh, done right." },
  { key: "industry", label: "Industry", placeholder: "residential and commercial roofing" },
  { key: "website", label: "Website", placeholder: "https://acmeroofing.example" },
  { key: "location", label: "Location / service area", placeholder: "Raleigh, NC" },
  {
    key: "description",
    label: "About the company (facts only — the engine will not invent beyond this)",
    placeholder: "Founded 2009. Family-owned. 25 employees. Licensed and insured…",
    area: true,
  },
  {
    key: "offerings",
    label: "Products / services",
    placeholder: "roof replacement, roof repair, gutters, inspections",
    area: true,
  },
  {
    key: "audience",
    label: "Who buys from you",
    placeholder: "homeowners and property managers within 50 miles",
    area: true,
  },
  {
    key: "differentiators",
    label: "Why customers choose you",
    placeholder: "same-week estimates, 25-year workmanship warranty, local crews",
    area: true,
  },
  {
    key: "voice",
    label: "Brand voice",
    placeholder: "Straightforward, neighbourly, no scare tactics.",
    area: true,
  },
  { key: "offer", label: "Call to action (offer line on creatives)", placeholder: "Get a free roof inspection at acmeroofing.example" },
  { key: "itemNoun", label: "Sales agent helps people find a…", placeholder: "service (or product, part, plan…)" },
  {
    key: "engineBrand",
    label: "P&R engine brand key (optional, if this company has one)",
    placeholder: "leave blank for no brand key",
  },
];

export default function CompanySwitcher({ compact = false }: { compact?: boolean }) {
  const { company, source, setCompany, resetCompany } = useCompany();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<CompanyProfile>(company);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    if (open) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const save = () => {
    if (!draft.name.trim()) return;
    const isPreset = draft.id === DO_SUPPLY_PROFILE.id && draft.name === DO_SUPPLY_PROFILE.name;
    setCompany({ ...draft, id: isPreset ? draft.id : slugify(draft.name) });
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => { setDraft(company); setOpen(true); }}
        className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-amber-400/40 hover:text-white"
        title="Switch the company this engine works for"
      >
        <Building2 className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
        <span className={compact ? "hidden sm:inline" : undefined}>{company.name}</span>
        <span className="font-mono text-[9px] uppercase tracking-widest text-zinc-500">switch</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Company profile"
          onClick={() => setOpen(false)}
        >
          <div
            className="my-8 w-full max-w-2xl rounded-2xl border border-white/10 bg-[#101114] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-white">Which company is this engine for?</h2>
                <p className="mt-1 text-sm text-zinc-400">
                  Every post, script, email, creative and sales reply is grounded in this
                  profile. Saved in this browser; a deployment can also set its company with{" "}
                  <span className="font-mono text-xs">COMPANY_*</span> environment variables.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg border border-white/10 p-1.5 text-zinc-400 hover:text-white"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setDraft({ ...DO_SUPPLY_PROFILE })}
                className="rounded-full border border-white/15 px-3 py-1.5 text-xs text-zinc-200 hover:border-amber-400/50"
              >
                DO Supply (example)
              </button>
              <button
                type="button"
                onClick={() => setDraft({ ...BLANK_PROFILE, name: "" })}
                className="rounded-full border border-white/15 px-3 py-1.5 text-xs text-zinc-200 hover:border-amber-400/50"
              >
                Blank — my company
              </button>
              {source === "saved" && (
                <button
                  type="button"
                  onClick={() => {
                    resetCompany();
                    setOpen(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-xs text-zinc-400 hover:text-white"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Reset to deployment default
                </button>
              )}
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {FIELDS.map((f) => (
                <label key={f.key} className={f.area ? "sm:col-span-2" : undefined}>
                  <span className="mb-1 block text-xs font-medium text-zinc-400">{f.label}</span>
                  {f.area ? (
                    <textarea
                      value={draft[f.key]}
                      placeholder={f.placeholder}
                      rows={2}
                      onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-amber-400/50 focus:outline-none"
                    />
                  ) : (
                    <input
                      value={draft[f.key]}
                      placeholder={f.placeholder}
                      onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-amber-400/50 focus:outline-none"
                    />
                  )}
                </label>
              ))}
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg border border-white/15 px-4 py-2 text-sm text-zinc-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={save}
                disabled={!draft.name.trim()}
                className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-black hover:bg-amber-300 disabled:opacity-40"
              >
                Use this company
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
