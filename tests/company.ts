#!/usr/bin/env bun
/**
 * Any-company test: the engine must work for a company that is not DO
 * Supply, and DO Supply must keep working as the example preset.
 * No server, no credentials.
 *
 *   bun run tests/company.ts
 */
import { mkdtempSync } from "fs";
import { tmpdir } from "os";
import path from "path";

process.chdir(mkdtempSync(path.join(tmpdir(), "company-")));
for (const key of Object.keys(process.env)) {
  if (key.startsWith("COMPANY_") || key.includes("CATALOG_API") || key === "INVENTORY_CSV_PATH") {
    delete process.env[key];
  }
}
delete process.env.TELEGRAM_BOT_TOKEN;
delete process.env.TELEGRAM_CHAT_ID;
delete process.env.PLUNDER_RIFFLE_BRAND;

const {
  DO_SUPPLY_PROFILE,
  companyContext,
  normalizeCompany,
  resolveCompany,
  serverCompany,
} = await import("../src/lib/company");
const { exampleTopics } = await import("../src/lib/demo-content");
const { engineBrand } = await import("../src/lib/mcp/brand");
const { greetingFor, startersFor, newSession } = await import("../src/lib/sales/engine");
const { searchInventory, inventoryMode } = await import("../src/lib/sales/inventory");
const { processMessage } = await import("../src/lib/sales/conversation");
const { listLeads } = await import("../src/lib/sales/store");

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? `\n        ${detail}` : ""}`);
}

const acme = normalizeCompany({
  name: "Acme Roofing Co.",
  tagline: "The roof over Raleigh, done right.",
  industry: "residential roofing",
  description: "Family-owned since 2009. 25 employees. Licensed and insured.",
  website: "https://acmeroofing.example",
  location: "Raleigh, NC",
  offerings: "roof replacement, roof repair, gutters, inspections",
  audience: "homeowners within 50 miles",
  voice: "Straightforward and neighbourly.",
  itemNoun: "service",
})!;

// --- Profile normalization -------------------------------------------------
check("custom profile keeps its name and slug", acme.name === "Acme Roofing Co." && acme.id === "acme-roofing-co");
check("offer is derived from offerings + website", acme.offer.includes("acmeroofing.example"), acme.offer);
check("no engine brand is invented for a custom company", acme.engineBrand === "" && engineBrand(acme) === undefined);
check("preset keeps its engine brand", engineBrand(DO_SUPPLY_PROFILE) === "dosupply");
check(
  "a client cannot claim the preset by copying its id",
  normalizeCompany({ id: "dosupply", name: "Not DO Supply" })!.engineBrand === ""
);
check("nameless input is not a company", normalizeCompany({ industry: "roofing" }) === null);
check(
  "oversized fields are capped before they reach a prompt",
  normalizeCompany({ name: "X", description: "y".repeat(5000) })!.description.length === 2000
);

// --- Grounding context -----------------------------------------------------
const acmeContext = companyContext(acme);
check("custom context names the custom company", acmeContext.includes("Acme Roofing Co."));
check("custom context carries no DO Supply facts", !/DO Supply|Allen-Bradley|dosupply\.com/.test(acmeContext));
check("custom context still forbids invention", acmeContext.includes("NEVER invent"));
const presetContext = companyContext(DO_SUPPLY_PROFILE);
check("preset context keeps its verified facts", presetContext.includes("Allen-Bradley ControlLogix"));

// --- Resolution order ------------------------------------------------------
check("no profile anywhere falls back to the preset", resolveCompany(undefined).id === "dosupply");
check("a sent profile wins over the default", resolveCompany(acme).name === "Acme Roofing Co.");
process.env.COMPANY_NAME = "Env Widgets Inc";
process.env.COMPANY_INDUSTRY = "widget manufacturing";
process.env.COMPANY_ITEM_NOUN = "widget";
check("COMPANY_* env vars set the deployment default", serverCompany().name === "Env Widgets Inc");
check("a sent profile still wins over env", resolveCompany(acme).name === "Acme Roofing Co.");
delete process.env.COMPANY_NAME;
delete process.env.COMPANY_INDUSTRY;
delete process.env.COMPANY_ITEM_NOUN;
process.env.COMPANY_PROFILE_JSON = JSON.stringify({ name: "JSON Co", offerings: "things" });
check("COMPANY_PROFILE_JSON sets the deployment default", serverCompany().name === "JSON Co");
delete process.env.COMPANY_PROFILE_JSON;

// --- Example topics --------------------------------------------------------
check("preset examples are its verified platforms", exampleTopics(DO_SUPPLY_PROFILE)[0] === "Allen-Bradley ControlLogix");
check(
  "custom examples come from its own offerings",
  exampleTopics(acme).join() === "roof replacement,roof repair,gutters,inspections",
  exampleTopics(acme).join()
);

// --- Sales agent -----------------------------------------------------------
check("greeting welcomes people to the custom company", greetingFor(acme).includes("Welcome to Acme Roofing Co."));
check("starters use the company's item noun", startersFor(acme)[0] === "Find a service");
check("preset greeting is unchanged in substance", greetingFor(DO_SUPPLY_PROFILE).includes("Welcome to DO Supply"));
const session = newSession(acme);
check("session snapshots its company", session.company?.name === "Acme Roofing Co.");

const demoForAcme = await searchInventory({ partNumber: "1756-L83E" }, acme);
check(
  "another company never searches DO Supply's demo catalog",
  demoForAcme.matchType === "none" && demoForAcme.products.length === 0
);
check("inventory mode is honestly 'none' with no catalog", inventoryMode(acme) === "none");
check("preset inventory mode stays demo", inventoryMode(DO_SUPPLY_PROFILE) === "demo");

// A full custom-company conversation creates a lead in that company's name.
let sessionId: string | undefined;
const replies: string[] = [];
for (const line of [
  "Find a service",
  "I need a roof replacement for my house",
  "One",
  "pat@homeowner.example",
  "Pat Lee, Homeowner",
]) {
  const out = await processMessage(sessionId, line, "test", acme);
  sessionId = out.sessionId;
  replies.push(out.messages.map((m) => m.text).join("\n"));
}
const leads = await listLeads();
const lead = leads.find((l) => l.sessionId === sessionId);
check("custom conversation creates a lead", Boolean(lead), replies.join(" | "));
check("lead is stamped with the custom company", lead?.company === "Acme Roofing Co." && lead?.companyId === "acme-roofing-co");
check("lead id is not DO Supply-prefixed", Boolean(lead && !lead.id.startsWith("DOS-")), lead?.id);
check(
  "alert text names the custom company",
  Boolean(lead?.telegram.message.includes("ACME ROOFING CO.")),
  lead?.telegram.message.split("\n")[0]
);
check("no reply mentions DO Supply", !replies.join("\n").includes("DO Supply"));

// Switching company mid-session starts a fresh session for the new company.
const presetTurn = await processMessage(undefined, "Find a part", "test", DO_SUPPLY_PROFILE);
const switched = await processMessage(presetTurn.sessionId, "I need an Allen-Bradley PLC", "test", acme);
check("company switch starts a new session", switched.sessionId !== presetTurn.sessionId);
check(
  "switched session does not answer from the preset demo catalog",
  !switched.messages.map((m) => m.text).join("\n").includes("demo catalog"),
  switched.messages.map((m) => m.text).join(" | ")
);
const kept = await processMessage(switched.sessionId, "roof replacement", "test");
check("omitting the company keeps the existing session", kept.sessionId === switched.sessionId);

console.log(failures ? `\n${failures} failure(s)` : "\nAll company checks passed");
process.exit(failures ? 1 : 0);
