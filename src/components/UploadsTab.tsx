"use client";

import type { ExplorerProfile, PromptItem, UploadItem } from "@/types/journal";

interface UploadsTabProps {
  prompts: PromptItem[];
  uploads: UploadItem[];
  profilesById: Record<string, ExplorerProfile>;
  uploadFilter: string;
  uploadScope: "all" | "mine";
  onSetFilter: (promptId: string) => void;
  onSetScope: (scope: "all" | "mine") => void;
  onToggleLike: (uploadId: string) => void;
  onToggleDropVote: (uploadId: string) => void;
  onDownloadStoryCard: (upload: UploadItem) => void;
  onSendToMerch: (uploadId: string) => void;
  onOpenUploadModal: (promptId: string) => void;
  onOpenExplorerProfile: (upload: UploadItem) => void;
}

export function UploadsTab({
  prompts,
  uploads,
  profilesById,
  uploadFilter,
  uploadScope,
  onSetFilter,
  onSetScope,
  onToggleLike,
  onToggleDropVote,
  onDownloadStoryCard,
  onSendToMerch,
  onOpenUploadModal,
  onOpenExplorerProfile,
}: UploadsTabProps) {
  const topSpecimen =
    uploads.length > 0
      ? [...uploads].sort((a, b) => (b.likes || 0) - (a.likes || 0))[0]
      : null;

  const topPrompt = topSpecimen
    ? prompts.find((p) => p.id === topSpecimen.promptId) || prompts[0]
    : prompts[0];

  const filterOptions = [
    { id: "all", label: "ALL" },
    ...prompts.map((p) => ({
      id: p.id,
      label: `${p.code} ${p.title.split(" ").slice(0, 2).join(" ")}`,
    })),
  ];

  const filtered = uploads.filter((u) => {
    const matchPrompt = uploadFilter === "all" || u.promptId === uploadFilter;
    const matchScope = uploadScope === "all" || u.mine;
    return matchPrompt && matchScope;
  });

  return (
    <section className="tab-panel space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-cobalt pb-4">
        <div>
          <div className="inline-block bg-ice text-cobalt border border-cobalt rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold mb-2">
            SPECIMEN ARCHIVE
          </div>
          <h1 className="font-display text-3xl sm:text-4xl text-cobalt">Photo Journal</h1>
          <p className="text-xs sm:text-sm font-mono mt-1 text-cobalt/80">
            Browse community finds or put any photo onto a custom 27 Newton tee.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenUploadModal("p01")}
          className="pixel-btn bg-cobalt text-white font-mono text-xs font-bold px-5 py-2.5 self-start sm:self-auto hover:bg-white hover:text-cobalt"
        >
          + NEW UPLOAD
        </button>
      </div>

      {/* Weekly Specimen Spotlight */}
      {topSpecimen && (
        <div className="pixel-box-lg p-5 sm:p-6 bg-ice grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          <div className="md:col-span-4 aspect-square border-[1.5px] border-cobalt rounded-2xl overflow-hidden bg-white">
            <img
              src={topSpecimen.image}
              alt={topSpecimen.caption}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="md:col-span-8 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-cobalt text-white font-mono text-[10px] font-bold rounded-full px-3 py-1">
                ★ WEEKLY SPECIMEN
              </span>
              <span className="bg-white border border-cobalt font-mono text-[10px] font-bold rounded-full px-2.5 py-1">
                {topPrompt.code}
              </span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl text-cobalt leading-snug">
              {topSpecimen.caption}
            </h2>
            <p className="font-mono text-xs text-cobalt/75">
              ◎ {topSpecimen.location || "Outdoors"} • Spotted by{" "}
              <button
                type="button"
                onClick={() => onOpenExplorerProfile(topSpecimen)}
                className="underline decoration-1 font-bold hover:opacity-75"
              >
                {(topSpecimen.explorerId && profilesById[topSpecimen.explorerId]?.avatarEmoji) ||
                  topSpecimen.authorAvatar ||
                  "🌿"}{" "}
                {(topSpecimen.explorerId && profilesById[topSpecimen.explorerId]?.handle) ||
                  topSpecimen.author}
              </button>{" "}
              • {topSpecimen.likes} likes
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={() => onDownloadStoryCard(topSpecimen)}
                className="pixel-btn-sm bg-white text-cobalt font-mono text-[11px] font-bold px-3.5 py-1.5 hover:bg-cobalt hover:text-white"
              >
                ↓ STORY CARD
              </button>
              <button
                type="button"
                onClick={() => onSendToMerch(topSpecimen.id)}
                className="pixel-btn-sm bg-cobalt text-white font-mono text-[11px] font-bold px-3.5 py-1.5 hover:bg-white hover:text-cobalt"
              >
                PUT ON A TEE →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="pixel-box p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-ice">
        <div className="flex flex-wrap items-center gap-2">
          {filterOptions.map((f) => {
            const active = uploadFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => onSetFilter(f.id)}
                className={`pixel-btn-sm px-2.5 py-1 font-mono text-xs font-bold ${
                  active ? "bg-cobalt text-white" : "bg-white text-cobalt hover:bg-ice"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        {/* Community / My Uploads Toggle */}
        <div className="flex items-center border-[1.5px] border-cobalt rounded-full overflow-hidden bg-white shrink-0 self-start md:self-auto">
          <button
            type="button"
            onClick={() => onSetScope("all")}
            className={`px-3 py-1.5 font-mono text-xs font-bold transition-colors ${
              uploadScope === "all"
                ? "bg-cobalt text-white"
                : "bg-white text-cobalt hover:bg-ice"
            }`}
          >
            COMMUNITY
          </button>
          <button
            type="button"
            onClick={() => onSetScope("mine")}
            className={`px-3 py-1.5 font-mono text-xs font-bold transition-colors ${
              uploadScope === "mine"
                ? "bg-cobalt text-white"
                : "bg-white text-cobalt hover:bg-ice"
            }`}
          >
            MY UPLOADS
          </button>
        </div>
      </div>

      {/* Polaroid Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.length === 0 ? (
          <div className="col-span-full pixel-box-ice p-10 text-center">
            <div className="font-display text-2xl mb-2 text-cobalt">No Specimens Yet</div>
            <p className="font-mono text-xs mb-4 text-cobalt/80">
              Go outside, spot something cool, and log the first photo here!
            </p>
            <button
              type="button"
              onClick={() => onOpenUploadModal(uploadFilter === "all" ? "p01" : uploadFilter)}
              className="pixel-btn bg-white text-cobalt font-mono text-xs font-bold px-4 py-2.5 hover:bg-cobalt hover:text-white"
            >
              + UPLOAD FIRST PHOTO
            </button>
          </div>
        ) : (
          filtered.map((u) => {
            const prompt = prompts.find((p) => p.id === u.promptId) || prompts[0];
            return (
              <article
                key={u.id}
                className="pixel-box bg-white p-3 flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-square border-[1.5px] border-cobalt rounded-xl bg-ice overflow-hidden mb-3">
                    <img
                      src={u.image}
                      alt={u.caption}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-2 left-2 bg-cobalt text-white border border-white rounded-full px-2 py-0.5 font-mono text-[10px] font-bold">
                      {prompt.code}
                    </span>
                    {u.mine && (
                      <span className="absolute top-2 right-2 bg-ice text-cobalt border border-cobalt rounded-full px-2 py-0.5 font-mono text-[10px] font-bold">
                        MINE
                      </span>
                    )}
                  </div>

                  <div className="px-1">
                    <p className="font-display text-base sm:text-lg text-cobalt leading-snug mb-1.5">
                      {u.caption}
                    </p>
                    <div className="flex items-center justify-between font-mono text-[11px] text-cobalt/75 mb-2 gap-2">
                      <span className="truncate">◎ {u.location || "Outdoors"}</span>
                      <span className="shrink-0">
                        <button
                          type="button"
                          onClick={() => onOpenExplorerProfile(u)}
                          className="underline decoration-1 font-bold hover:opacity-75"
                        >
                          {(u.explorerId && profilesById[u.explorerId]?.avatarEmoji) ||
                            u.authorAvatar ||
                            "🌿"}{" "}
                          {(u.explorerId && profilesById[u.explorerId]?.handle) || u.author}
                        </button>{" "}
                        • {u.time}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      <span className="bg-ice border border-cobalt rounded-full px-2 py-0.5 font-mono text-[9px] font-bold">
                        {u.timeTag || "Golden Hour"}
                      </span>
                      <span className="bg-white border border-cobalt rounded-full px-2 py-0.5 font-mono text-[9px] font-bold">
                        {u.weatherTag || "Cloudy"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Action Bar */}
                <div className="pt-2.5 border-t border-cobalt border-dashed flex items-center justify-between gap-1.5 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onToggleLike(u.id)}
                      className={`pixel-btn-sm px-2 py-1 font-mono text-[10px] font-bold flex items-center gap-1 ${
                        u.liked
                          ? "bg-cobalt text-white"
                          : "bg-white text-cobalt hover:bg-ice"
                      }`}
                    >
                      <span>{u.liked ? "★" : "☆"}</span>
                      <span>{u.likes}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleDropVote(u.id)}
                      title="Upvote for Monthly Drop"
                      className={`pixel-btn-sm px-2 py-1 font-mono text-[10px] font-bold flex items-center gap-1 ${
                        u.dropVoted
                          ? "bg-cobalt text-white"
                          : "bg-ice text-cobalt hover:bg-white"
                      }`}
                    >
                      <span>▲</span>
                      <span>{u.dropVotes || 0}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDownloadStoryCard(u)}
                      title="Download 1080×1920 Story Card"
                      className="pixel-btn-sm bg-white text-cobalt font-mono text-[10px] font-bold px-2 py-1 hover:bg-ice"
                    >
                      CARD
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSendToMerch(u.id)}
                    className="pixel-btn-sm bg-cobalt text-white font-mono text-[10px] font-bold px-2.5 py-1 hover:bg-white hover:text-cobalt"
                  >
                    TEE →
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
