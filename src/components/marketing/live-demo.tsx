"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { MultiplierOutput } from "@/app/api/generate/route";
import { postJson, ProvenanceBadge, McpStatusPill, useExampleInput } from "./shared";
import { motion } from "framer-motion";
import {
  Zap,
  RefreshCw,
  Terminal,
  Clapperboard,
  Image as ImageIcon,
} from "lucide-react";

/**
 * Live Demonstration — one product in, one full 10-format marketing package
 * out. Generated via the in-house AI content engine (/api/generate).
 * Real P&R MCP multimedia (ad creatives, multilanguage ads, voiced takes)
 * lives in the dedicated P&R Studio section below this one.
 */
export default function LiveDemo() {
  const { company, examples, input, setInput } = useExampleInput(0);
  const [pkgLoading, setPkgLoading] = useState(false);
  const [pkg, setPkg] = useState<MultiplierOutput | null>(null);
  const [pkgError, setPkgError] = useState<string | null>(null);

  /* Console quick-create — real P&R jobs, delivered to the studio phone. */
  const [command, setCommand] = useState("");
  const [consoleLines, setConsoleLines] = useState<string[]>([]);

  function pushLine(line: string) {
    setConsoleLines((prev) => [...prev.slice(-2), line]);
  }

  function quickCreate(kind: "video" | "meme") {
    const topic = command.trim();
    if (!topic) return;
    if (kind === "video") {
      window.dispatchEvent(
        new CustomEvent("pr-studio:quick-video", { detail: { topic } })
      );
      pushLine(`> pnr video "${topic.slice(0, 64)}" — job dispatched, rendering…`);
    } else {
      window.dispatchEvent(
        new CustomEvent("pr-studio:quick-creative", { detail: { input: topic } })
      );
      pushLine(`> pnr meme "${topic.slice(0, 64)}" — job dispatched, rendering…`);
    }
    setCommand("");
    window.setTimeout(() => {
      document
        .getElementById("pr-studio")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 120);
  }

  async function generatePackage() {
    setPkgLoading(true);
    setPkgError(null);
    setPkg(null);
    const { ok, data } = await postJson<{ data: MultiplierOutput }>("/api/generate", {
      mode: "package",
      input,
    });
    if (ok && data.data) setPkg(data.data);
    else setPkgError(data.error || "Generation failed.");
    setPkgLoading(false);
  }

  return (
    <section id="live-demo" className="relative py-20 sm:py-24">
      <div className="absolute inset-0 atmosphere-amber pointer-events-none" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <div className="flex items-center justify-center gap-3">
            <span className="kicker">The Live P&amp;R Demonstration</span>
            <McpStatusPill />
          </div>
          <h2 className="mt-4 text-3xl sm:text-4xl font-bold tracking-tight text-white">
            One product. <span className="text-teal-glow">Real engine calls.</span>
            <br />
            Zero fake success messages.
          </h2>
          <p className="mt-4 text-zinc-400 leading-relaxed">
            This section runs the AI content engine server-side — credentials never
            touch your browser. If an engine can&apos;t respond, you&apos;ll see the
            honest error and a clearly-labeled demonstration fallback instead.
          </p>
        </div>

        {/* Input console */}
        <div className="mx-auto mt-10 max-w-2xl">
          <div className="panel noise-overlay relative rounded-2xl p-5 sm:p-6">
            <div className="mb-3 flex items-center gap-2">
              <Terminal className="h-4 w-4 text-amber-300" />
              <span className="font-mono text-[10px] tracking-[0.22em] uppercase text-zinc-500">
                engine console · no login required
              </span>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Enter a product or topic…"
                className="h-12 flex-1 border-white/15 bg-black/50 font-mono text-sm text-zinc-100 placeholder:text-zinc-600 focus-visible:ring-amber-400/50"
                aria-label="Product or topic"
              />
              <Button
                onClick={generatePackage}
                disabled={pkgLoading || !input.trim()}
                className="h-12 bg-amber-400 px-6 font-bold text-black hover:bg-amber-300 glow-amber"
              >
                {pkgLoading ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Zap className="h-4 w-4 fill-current" />
                )}
                <span className="ml-2">Generate Package</span>
              </Button>
            </div>
            <p className="mt-2.5 text-[11px] text-zinc-500">
              Try: &ldquo;{examples[2] ?? examples[0]}&rdquo;, &ldquo;{examples[3] ?? examples[1] ?? examples[0]}
              &rdquo;, or any topic from {company.name}. For real multimedia output
              (ad creatives, multilanguage ads, voiced takes), head to{" "}
              <a
                href="#pr-studio"
                className="text-teal-300 underline decoration-dotted hover:text-teal-200"
              >
                the P&amp;R Studio below
              </a>
              .
            </p>

            {/* Console quick-create — content creation straight from the console */}
            <div className="mt-4 rounded-lg border border-white/10 bg-black/50 p-3">
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="flex flex-1 items-center gap-2 rounded-md border border-white/10 bg-black/60 px-3">
                  <span className="font-mono text-xs font-bold text-teal-300">pnr&gt;</span>
                  <input
                    value={command}
                    onChange={(e) => setCommand(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") quickCreate("video");
                    }}
                    placeholder={`create content — e.g. "${examples[0] ?? "your flagship offering"}"`}
                    aria-label="P&R console command"
                    className="h-9 min-w-0 flex-1 bg-transparent font-mono text-xs text-zinc-200 outline-none placeholder:text-zinc-600"
                  />
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button
                    size="sm"
                    disabled={!command.trim()}
                    onClick={() => quickCreate("video")}
                    className="h-9 bg-teal-400 font-bold text-black hover:bg-teal-300"
                  >
                    <Clapperboard className="h-3.5 w-3.5" />
                    <span className="ml-1.5">video</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!command.trim()}
                    onClick={() => quickCreate("meme")}
                    className="h-9 border-white/15 bg-white/5 hover:bg-white/10"
                  >
                    <ImageIcon className="h-3.5 w-3.5 text-teal-200" />
                    <span className="ml-1.5 font-mono text-xs text-teal-200">meme</span>
                  </Button>
                </div>
              </div>
              {consoleLines.map((l, i) => (
                <p
                  key={`${i}-${l}`}
                  className="mt-2 truncate font-mono text-[10px] text-teal-200/70"
                >
                  {l}
                </p>
              ))}
              <p className="mt-1.5 font-mono text-[9px] uppercase tracking-widest text-zinc-600">
                console commands run the real P&amp;R engine · output lands in the
                studio phone
              </p>
            </div>
          </div>
        </div>

        {/* Package results */}
        <div className="mx-auto mt-8 max-w-4xl">
          {pkgLoading && (
            <div className="grid gap-3 sm:grid-cols-2">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-36 rounded-xl bg-white/5" />
              ))}
            </div>
          )}
          {pkgError && (
            <p className="rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-300">
              {pkgError}
            </p>
          )}
          {pkg && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="panel rounded-2xl p-5 sm:p-6"
            >
              <div className="mb-4 flex items-center justify-between">
                <span className="font-mono text-[10px] tracking-[0.22em] uppercase text-zinc-500">
                  marketing package · {input}
                </span>
                <ProvenanceBadge kind="ai" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {(
                  [
                    ["LinkedIn", pkg.linkedin],
                    ["Facebook", pkg.facebook],
                    ["Instagram", pkg.instagram],
                    ["30s Video Script", pkg.videoScript],
                    ["YouTube", pkg.youtubeDescription],
                    ["Email", pkg.email],
                    ["SEO", pkg.seoDescription],
                    [
                      "FAQ",
                      `Q: ${pkg.faq?.q ?? ""}\nA: ${pkg.faq?.a ?? ""}`,
                    ],
                    ["Narration", pkg.narration],
                    ["Carousel", pkg.carousel?.map((s, i) => `${i + 1}. ${s}`).join("\n") ?? ""],
                  ] as [string, string][]
                ).map(([label, text], i) => (
                  <motion.div
                    key={label}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="rounded-xl border border-white/10 bg-black/30 p-3.5"
                  >
                    <p className="mb-1.5 font-mono text-[9px] uppercase tracking-[0.2em] text-amber-300/80">
                      {label}
                    </p>
                    <p className="scroll-slim max-h-32 overflow-y-auto whitespace-pre-wrap text-[11.5px] leading-relaxed text-zinc-300">
                      {text}
                    </p>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
}
