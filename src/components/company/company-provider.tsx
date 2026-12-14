"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import {
  COMPANY_STORAGE_KEY,
  DO_SUPPLY_PROFILE,
  normalizeCompany,
  type CompanyProfile,
} from "@/lib/company";

/**
 * The active company for this browser. Starts as the DO Supply example (so
 * server and first client render agree), then resolves to the profile saved
 * in localStorage, or the deployment default from /api/company when this
 * browser has never picked one.
 */

type CompanyState = {
  company: CompanyProfile;
  /** Where the active profile came from: a saved pick, or the deployment default. */
  source: "saved" | "deployment";
  setCompany: (profile: CompanyProfile) => void;
  resetCompany: () => void;
};

const CompanyContext = createContext<CompanyState>({
  company: DO_SUPPLY_PROFILE,
  source: "deployment",
  setCompany: () => {},
  resetCompany: () => {},
});

export function useCompany(): CompanyState {
  return useContext(CompanyContext);
}

/** The saved profile, for non-React callers (fetch helpers). Null when none. */
export function storedCompany(): CompanyProfile | null {
  try {
    const raw = localStorage.getItem(COMPANY_STORAGE_KEY);
    return raw ? normalizeCompany(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

/** Header value carrying the profile to routes that start from a GET. */
export function companyHeader(profile: CompanyProfile): string {
  const bytes = new TextEncoder().encode(JSON.stringify(profile));
  let binary = "";
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export default function CompanyProvider({
  children,
  initialCompany = DO_SUPPLY_PROFILE,
}: {
  children: ReactNode;
  /** Deployment default from the server, so SSR renders the right company. */
  initialCompany?: CompanyProfile;
}) {
  const [company, setCompanyState] = useState<CompanyProfile>(initialCompany);
  const [source, setSource] = useState<"saved" | "deployment">("deployment");

  useEffect(() => {
    let alive = true;
    // Deferred one tick: localStorage is an external system, and reading it
    // during render would mismatch the server-rendered preset.
    const t = window.setTimeout(() => {
      const saved = storedCompany();
      if (saved && alive) {
        setCompanyState(saved);
        setSource("saved");
      }
    }, 0);
    fetch("/api/company")
      .then((r) => r.json())
      .then((d: { company?: unknown }) => {
        const deployment = normalizeCompany(d.company);
        // A saved pick wins over the deployment default, whenever it lands.
        if (alive && deployment && !storedCompany()) setCompanyState(deployment);
      })
      .catch(() => {});
    return () => {
      alive = false;
      window.clearTimeout(t);
    };
  }, []);

  const setCompany = useCallback((profile: CompanyProfile) => {
    const normalized = normalizeCompany(profile) ?? profile;
    setCompanyState(normalized);
    setSource("saved");
    try {
      localStorage.setItem(COMPANY_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      /* private mode: the pick still applies for this session */
    }
  }, []);

  const resetCompany = useCallback(() => {
    try {
      localStorage.removeItem(COMPANY_STORAGE_KEY);
    } catch {
      /* ignore */
    }
    setSource("deployment");
    fetch("/api/company")
      .then((r) => r.json())
      .then((d: { company?: unknown }) => {
        const deployment = normalizeCompany(d.company);
        if (deployment) setCompanyState(deployment);
      })
      .catch(() => setCompanyState(DO_SUPPLY_PROFILE));
  }, []);

  return (
    <CompanyContext.Provider value={{ company, source, setCompany, resetCompany }}>
      {children}
    </CompanyContext.Provider>
  );
}
