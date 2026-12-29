"use client";

import { useEffect, useState } from "react";
import type { PromptItem, PromptVibe, UploadItem } from "@/types/journal";

interface PromptsTabProps {
  prompts: PromptItem[];
  uploads: UploadItem[];
  xp: number;
  onOpenUploadModal: (promptId: string) => void;
  onShufflePrompt: () => void;
  onViewGallery: () => void;
  onFilterByPrompt: (promptId: string) => void;
}

export function PromptsTab({
  prompts,
  uploads,
  xp,
  onOpenUploadModal,
  onShufflePrompt,
  onViewGallery,
  onFilterByPrompt,
}: PromptsTabProps) {
  const [countdown, setCountdown] = useState("14:22:09 LEFT");
  const [vibeFilter, setVibeFilter] = useState<"ALL" | PromptVibe>("ALL");

  useEffect(() => {
    function updateTimer() {
      const now = new Date();
      const midnight = new Date(now);
      midnight.setHours(24, 0, 0, 0);
      const diff = Math.max(0, Math.floor((midnight.getTime() - now.getTime()) / 1000));
      const hrs = String(Math.floor(diff / 3600)).padStart(2, "0");
      const mins = String(Math.floor((diff % 3600) / 60)).padStart(2, "0");
      const secs = String(diff % 60).padStart(2, "0");
      setCountdown(`${hrs}:${mins}:${secs} LEFT`);
    }

    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, []);

  const featuredPrompt = prompts.find((p) => p.isFeatured) || prompts[0];
  const potdCount = uploads.filter((u) => u.promptId === featuredPrompt.id).length;
  const filteredPrompts =
    vibeFilter === "ALL" ? prompts : prompts.filter((p) => p.vibe === vibeFilter);

  return (
    <section className="tab-panel space-y-8 sm:space-y-10">
      {/* Hero Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 pixel-box-lg p-6 sm:p-8 flex flex-col justify-between bg-white relative overflow-hidden">
          <div className="flex items-center justify-between gap-2 mb-4">
            <span className="bg-ice text-cobalt border border-cobalt rounded-full px-3 py-1 text-[10px] font-mono font-bold inline-flex items-center gap-1.5">
              ● FIELD JOURNAL ACTIVE
            </span>
            <span className="text-xs font-mono font-bold border border-cobalt rounded-full px-2.5 py-0.5 bg-white">
              XP: {xp}
            </span>
          </div>

          <div>
            <h1 className="font-display text-3xl sm:text-5xl leading-tight text-cobalt mb-4">
              Notice the weird &amp; wonderful outside.
            </h1>
            <p className="text-sm sm:text-base font-mono text-cobalt/80 max-w-xl leading-relaxed mb-6">
              Find the item, snap a photo, save it to your journal, or wear it on a tee. 27 Newton
              turns everyday walks into a low-stakes nature scavenger hunt.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onOpenUploadModal(featuredPrompt.id)}
              className="pixel-btn bg-cobalt text-white font-mono text-xs sm:text-sm font-bold px-6 py-3 hover:bg-white hover:text-cobalt"
            >
              ★ SNAP &amp; UPLOAD
            </button>
            <button
              type="button"
              onClick={onShufflePrompt}
              className="pixel-btn bg-ice text-cobalt font-mono text-xs sm:text-sm font-bold px-5 py-3 hover:bg-cobalt hover:text-white"
            >
              ⇄ SHUFFLE PROMPT
            </button>
            <button
              type="button"
              onClick={onViewGallery}
              className="pixel-btn bg-white text-cobalt font-mono text-xs sm:text-sm font-bold px-6 py-3 hover:bg-ice"
            >
              VIEW GALLERY →
            </button>
          </div>
        </div>

        {/* Featured Prompt of the Day Card */}
        <div className="lg:col-span-5 pixel-box-lg bg-ice p-6 flex flex-col justify-between relative">
          <div className="flex items-center justify-between mb-3 gap-2">
            <span className="bg-cobalt text-white font-mono text-[10px] rounded-full px-3 py-1">
              ★ PROMPT OF THE DAY
            </span>
            <span className="bg-white border border-cobalt rounded-full text-cobalt font-mono text-xs font-bold px-2.5 py-0.5">
              {countdown}
            </span>
          </div>

          <div className="my-3">
            <div className="text-xs font-mono font-bold text-cobalt/70 mb-1">
              {featuredPrompt.code} // {featuredPrompt.vibe} •{" "}
              {(featuredPrompt.cadence || "daily").toUpperCase()}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl text-cobalt leading-snug mb-3">
              {featuredPrompt.title}
            </h2>
            <p className="text-xs sm:text-sm font-mono text-cobalt/80 leading-relaxed">
              {featuredPrompt.desc}
            </p>
          </div>

          <div className="pt-4 border-t border-cobalt border-dashed flex items-center justify-between gap-3">
            <div className="text-xs font-mono font-bold">{potdCount} uploads today</div>
            <button
              type="button"
              onClick={() => onOpenUploadModal(featuredPrompt.id)}
              className="pixel-btn bg-white text-cobalt font-mono text-xs font-bold px-4 py-2.5 hover:bg-cobalt hover:text-white"
            >
              + LOG THIS FIND
            </button>
          </div>
        </div>
      </div>

      {/* Prompt Grid Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-cobalt pb-3">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl text-cobalt">Current Prompts</h2>
          <p className="text-xs sm:text-sm font-mono mt-1 text-cobalt/80">
            Pick one on your next walk. Upload a photo to earn +10 XP.
          </p>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-mono font-bold">
          {(["ALL", "EASY", "CHILL", "RARE"] as const).map((vibe) => {
            const active = vibeFilter === vibe;
            return (
              <button
                key={vibe}
                type="button"
                onClick={() =>
                  setVibeFilter((prev) => (prev === vibe && vibe !== "ALL" ? "ALL" : vibe))
                }
                aria-pressed={active}
                className={`border border-cobalt rounded-full px-3 py-1 transition-colors cursor-pointer ${
                  active
                    ? "bg-cobalt text-white"
                    : "bg-white text-cobalt hover:bg-ice"
                }`}
              >
                {vibe}
              </button>
            );
          })}
        </div>
      </div>

      {/* Prompts Grid */}
      {filteredPrompts.length === 0 ? (
        <div className="pixel-box p-8 bg-white text-center space-y-3">
          <p className="font-mono text-xs text-cobalt/80">
            No {vibeFilter} prompts right now.
          </p>
          <button
            type="button"
            onClick={() => setVibeFilter("ALL")}
            className="pixel-btn-sm bg-cobalt text-white font-mono text-xs font-bold px-4 py-2 hover:bg-white hover:text-cobalt"
          >
            SHOW ALL PROMPTS
          </button>
        </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredPrompts.map((p) => {
          const count = uploads.filter((u) => u.promptId === p.id).length;
          const badgeClass =
            p.vibe === "EASY"
              ? "bg-white text-cobalt"
              : p.vibe === "RARE"
                ? "bg-cobalt text-white"
                : "bg-ice text-cobalt";

          return (
            <article
              key={p.id}
              className="pixel-box p-5 flex flex-col justify-between bg-white hover:-translate-y-0.5 transition-transform"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="font-mono text-xs font-bold text-cobalt/70">{p.code}</span>
                  <div className="flex items-center gap-1.5">
                    {p.cadence === "weekly" && (
                      <span className="bg-white text-cobalt border border-cobalt rounded-full px-2 py-0.5 font-mono text-[10px] font-bold">
                        WEEKLY
                      </span>
                    )}
                    <span
                      className={`${badgeClass} border border-cobalt rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold`}
                    >
                      {p.vibe}
                    </span>
                  </div>
                </div>
                <h3 className="font-display text-xl sm:text-2xl leading-snug text-cobalt mb-2">
                  {p.title}
                </h3>
                <p className="text-xs font-mono text-cobalt/80 leading-relaxed mb-5">{p.desc}</p>
              </div>
              <div className="pt-3 border-t border-cobalt border-dashed flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onFilterByPrompt(p.id)}
                  className="text-xs font-mono font-bold underline decoration-1 hover:opacity-70"
                >
                  {count} upload{count === 1 ? "" : "s"}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenUploadModal(p.id)}
                  className="pixel-btn-sm bg-cobalt text-white font-mono text-[11px] font-bold px-3.5 py-1.5 hover:bg-white hover:text-cobalt"
                >
                  + UPLOAD
                </button>
              </div>
            </article>
          );
        })}
      </div>
      )}
    </section>
  );
}
