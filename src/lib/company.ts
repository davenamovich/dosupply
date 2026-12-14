/**
 * Company profiles — the one place that decides whose business this engine
 * is working for.
 *
 * The app originally hard-coded DO Supply into every prompt, page and sales
 * reply. Now DO Supply is simply the built-in example preset: any company
 * can be described with the same fields and every surface (content
 * generation, P&R creatives, research, the sales agent, page branding)
 * reads from the active profile instead of a baked-in name.
 *
 * Resolution order for a request:
 *   1. A profile sent with the request (the in-app Company switcher stores
 *      it in localStorage and attaches it to every API call).
 *   2. The deployment default from the environment (COMPANY_PROFILE_JSON,
 *      or the individual COMPANY_* variables) — this is how one deployment
 *      serves one client company with no code change.
 *   3. The DO Supply example preset, so existing deployments behave
 *      exactly as before until somebody configures a company.
 */

export type CompanyProfile = {
  /** Stable slug, e.g. "dosupply". The preset id unlocks its verified facts. */
  id: string;
  name: string;
  tagline: string;
  industry: string;
  /** What the company does, in its own words. The grounding description. */
  description: string;
  website: string;
  location: string;
  /** Products / services / categories offered, comma-separated free text. */
  offerings: string;
  /** Who buys from them. */
  audience: string;
  /** Brand voice guidance for generated copy. */
  voice: string;
  differentiators: string;
  channels: string;
  /** Call-to-action line used as the offer on creatives. Derived if empty. */
  offer: string;
  /** What the sales agent helps people find: "part", "product", "service"… */
  itemNoun: string;
  /**
   * P&R engine brand key (from list_ad_options), if this company has one.
   * Empty means creatives are generated without a brand key rather than
   * silently wearing another company's brand.
   */
  engineBrand: string;
};

export const COMPANY_STORAGE_KEY = "company-profile-v1";

/**
 * The original tenant, kept as the worked example. Facts verified from DO
 * Supply's own first-party sources (official LinkedIn company page +
 * SilkRoad job postings, 2026-10-29).
 */
export const DO_SUPPLY_PROFILE: CompanyProfile = {
  id: "dosupply",
  name: "DO Supply",
  tagline: "Your Source for Need-it-Now Automation Parts.",
  industry: "industrial automation replacement parts",
  description:
    "DO Supply, LLC is a global supplier of replacement parts for industrial automation equipment: buying, selling, testing, repairing, refurbishing and calibrating components. Founded 2015. HQ: 6305 Lake Wheeler Rd, Raleigh, NC. Marketing office: 1652 Old Apex Rd, Cary, NC. Privately held, 11-50 employees.",
  website: "https://dosupply.com",
  location: "Raleigh, NC",
  offerings:
    "PLCs, HMIs (operator terminals), AC/DC/servo drives and VFDs, motors, power supplies, industrial circuit boards, robotics and related control devices. Verified manufacturer platforms: Allen-Bradley ControlLogix, CompactLogix, PowerFlex drives, PanelView HMI terminals, SLC 500 (legacy migration), Eaton PanelMate — platform/series names, NOT specific SKUs.",
  audience:
    "manufacturers and maintenance teams worldwide who need parts fast to keep lines running and minimize downtime",
  voice:
    "Confident, technical, plain-spoken. Talks like a knowledgeable parts specialist, not a generic AI. Speed and downtime-urgency matter: \"need-it-now\", \"keep your line running\", \"minimize downtime\". Expert but never hypey. No exclamation mark spam.",
  differentiators: "speed, expert support and reliability for critical operations",
  channels:
    "LinkedIn, Facebook, Instagram, X, YouTube, email, website blog (dosupply.com/tech), Google Business Profile and Review.io reviews",
  offer: "Explore tested industrial automation parts at dosupply.com",
  itemNoun: "part",
  engineBrand: "dosupply",
};

/** Starting point for a company that has not filled anything in yet. */
export const BLANK_PROFILE: CompanyProfile = {
  id: "custom",
  name: "Your Company",
  tagline: "",
  industry: "",
  description: "",
  website: "",
  location: "",
  offerings: "",
  audience: "",
  voice: "Clear, confident and plain-spoken. Expert but never hypey.",
  differentiators: "",
  channels: "LinkedIn, Facebook, Instagram, X, YouTube, email, website",
  offer: "",
  itemNoun: "product",
  engineBrand: "",
};

export const COMPANY_PRESETS: CompanyProfile[] = [DO_SUPPLY_PROFILE, BLANK_PROFILE];

const LIMITS: Record<keyof CompanyProfile, number> = {
  id: 64,
  name: 120,
  tagline: 200,
  industry: 200,
  description: 2000,
  website: 300,
  location: 200,
  offerings: 2000,
  audience: 1000,
  voice: 1000,
  differentiators: 1000,
  channels: 500,
  offer: 300,
  itemNoun: 40,
  engineBrand: 64,
};

export function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64) || "custom"
  );
}

/**
 * Coerce untrusted input (request body, localStorage, env JSON) into a
 * profile, or return null when there is no usable company name. Every field
 * is length-capped because the profile is interpolated into LLM prompts.
 */
export function normalizeCompany(input: unknown): CompanyProfile | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Record<string, unknown>;
  const field = (key: keyof CompanyProfile): string =>
    typeof raw[key] === "string" ? (raw[key] as string).trim().slice(0, LIMITS[key]) : "";

  const name = field("name");
  if (!name) return null;

  // The preset's verified facts and engine brand are only honoured for the
  // preset itself; a client cannot claim them by copying the id.
  if (field("id") === DO_SUPPLY_PROFILE.id && name === DO_SUPPLY_PROFILE.name) {
    return { ...DO_SUPPLY_PROFILE };
  }

  const profile: CompanyProfile = {
    id: slugify(field("id") || name),
    name,
    tagline: field("tagline"),
    industry: field("industry"),
    description: field("description"),
    website: field("website"),
    location: field("location"),
    offerings: field("offerings"),
    audience: field("audience"),
    voice: field("voice") || BLANK_PROFILE.voice,
    differentiators: field("differentiators"),
    channels: field("channels") || BLANK_PROFILE.channels,
    offer: field("offer"),
    itemNoun: field("itemNoun") || "product",
    engineBrand: field("engineBrand"),
  };
  if (!profile.offer) profile.offer = defaultOffer(profile);
  return profile;
}

export function websiteHost(profile: CompanyProfile): string {
  return profile.website.replace(/^https?:\/\//i, "").replace(/\/.*$/, "");
}

export function defaultOffer(profile: CompanyProfile): string {
  const host = websiteHost(profile);
  const what = profile.offerings.split(",")[0]?.trim() || profile.industry;
  if (host && what) return `Explore ${what} at ${host}`;
  if (host) return `Learn more at ${host}`;
  return `Contact ${profile.name} to get started`;
}

/**
 * The deployment default, from the environment. Server-side only in
 * practice: in the browser bundle these variables are undefined, so this
 * returns the preset there and the client asks /api/company instead.
 */
export function serverCompany(): CompanyProfile {
  const env: Record<string, string | undefined> =
    typeof process !== "undefined" ? process.env : {};
  const json = (env.COMPANY_PROFILE_JSON || "").trim();
  if (json) {
    try {
      const parsed = normalizeCompany(JSON.parse(json));
      if (parsed) return parsed;
      console.error("[company] COMPANY_PROFILE_JSON has no usable company name; ignoring it.");
    } catch {
      console.error("[company] COMPANY_PROFILE_JSON is not valid JSON; ignoring it.");
    }
  }
  if ((env.COMPANY_NAME || "").trim()) {
    const fromEnv = normalizeCompany({
      name: env.COMPANY_NAME,
      tagline: env.COMPANY_TAGLINE,
      industry: env.COMPANY_INDUSTRY,
      description: env.COMPANY_DESCRIPTION,
      website: env.COMPANY_WEBSITE,
      location: env.COMPANY_LOCATION,
      offerings: env.COMPANY_OFFERINGS,
      audience: env.COMPANY_AUDIENCE,
      voice: env.COMPANY_VOICE,
      differentiators: env.COMPANY_DIFFERENTIATORS,
      channels: env.COMPANY_CHANNELS,
      offer: env.COMPANY_OFFER,
      itemNoun: env.COMPANY_ITEM_NOUN,
      engineBrand: env.COMPANY_ENGINE_BRAND,
    });
    if (fromEnv) return fromEnv;
  }
  return { ...DO_SUPPLY_PROFILE };
}

/** Profile for one request: the caller's profile wins, else the deployment default. */
export function resolveCompany(input: unknown): CompanyProfile {
  return normalizeCompany(input) ?? serverCompany();
}

export function isPreset(profile: CompanyProfile): boolean {
  return profile.id === DO_SUPPLY_PROFILE.id;
}

/**
 * Grounding block injected into every generation prompt. Only facts the
 * profile actually states are presented as facts; everything else is
 * explicitly off-limits to invent, for any company.
 */
export function companyContext(profile: CompanyProfile): string {
  const lines: string[] = [
    `COMPANY GROUNDING (use exactly — do not invent beyond this):`,
    `- Company: ${profile.name}${profile.industry ? ` — ${profile.industry}` : ""}.`,
  ];
  if (profile.tagline) lines.push(`- Tagline / positioning: "${profile.tagline}"`);
  if (profile.description) lines.push(`- About: ${profile.description}`);
  if (profile.location) lines.push(`- Location: ${profile.location}.`);
  if (profile.website) lines.push(`- Website: ${profile.website}`);
  if (profile.offerings) lines.push(`- Products / services: ${profile.offerings}`);
  if (profile.audience) lines.push(`- Customers: ${profile.audience}.`);
  if (profile.differentiators) lines.push(`- Differentiators: ${profile.differentiators}.`);
  if (profile.channels) lines.push(`- Channels they market on: ${profile.channels}.`);
  if (!profile.description && !profile.offerings) {
    lines.push(
      `- No further verified facts about ${profile.name} are on file. Write only from the topic the user gives you and the positioning above; do not fill gaps with invented company history, size, locations or capabilities.`
    );
  }
  lines.push(
    ``,
    `BRAND VOICE:`,
    `- ${profile.voice}`,
    `- No invented specs, pricing, compatibility or availability claims.`,
    ``,
    `HARD RULES (violating these fails the demo):`,
    `- NEVER invent technical specifications, part numbers, certifications, compatibility claims, prices or stock availability.`,
    `- NEVER invent customer names, testimonials or statistics presented as real.`,
    `- When writing marketing copy, speak AS ${profile.name}'s marketing voice; the reader is ${profile.audience || "a prospective customer"}.`
  );
  return lines.join("\n");
}

/** One-line identity used in system prompts: `Acme Roofing (roofing contractor)`. */
export function companyLabel(profile: CompanyProfile): string {
  return profile.industry ? `${profile.name} (${profile.industry})` : profile.name;
}
