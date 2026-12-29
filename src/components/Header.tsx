"use client";

import type { AuthUserSummary, ExplorerProfile, TabName } from "@/types/journal";

interface HeaderProps {
  activeTab: TabName;
  uploadCount: number;
  myProfile: ExplorerProfile | null;
  authUser: AuthUserSummary | null;
  onSwitchTab: (tab: TabName) => void;
  onOpenProfileTab: () => void;
}

export function Header({
  activeTab,
  uploadCount,
  myProfile,
  authUser,
  onSwitchTab,
  onOpenProfileTab,
}: HeaderProps) {
  return (
    <>
      {/* TOP TICKER MARQUEE */}
      <div className="bg-cobalt text-white border-b border-cobalt overflow-hidden py-1.5 text-[11px] font-mono tracking-wider select-none">
        <div className="marquee-track">
          <span className="mx-6">● 27 NEWTON PHOTO JOURNAL</span>
          <span className="mx-6">★ TOUCH GRASS +10 XP</span>
          <span className="mx-6">● NOTICE THE WEIRD &amp; WONDERFUL</span>
          <span className="mx-6">★ PUT ANY PHOTO ON A TEE</span>
          <span className="mx-6">● 27 NEWTON PHOTO JOURNAL</span>
          <span className="mx-6">★ TOUCH GRASS +10 XP</span>
          <span className="mx-6">● NOTICE THE WEIRD &amp; WONDERFUL</span>
          <span className="mx-6">★ PUT ANY PHOTO ON A TEE</span>
        </div>
      </div>

      {/* HEADER / NAVIGATION */}
      <header className="sticky top-0 z-40 bg-white border-b-[1.5px] border-cobalt">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          {/* Left: Brand Logo (Micro 5 exclusively) */}
          <button
            type="button"
            onClick={() => onSwitchTab("prompts")}
            className="flex items-center gap-3 text-left group focus:outline-none"
          >
            <div className="leading-none">
              <div className="font-pixel font-bold text-3xl sm:text-4xl tracking-tighter text-cobalt transition-opacity group-hover:opacity-75">
                27
              </div>
              <div className="font-pixel font-bold text-xl sm:text-2xl tracking-tight text-cobalt -mt-1">
                NEWTON
              </div>
            </div>
            <span className="hidden sm:inline-block bg-ice text-cobalt border-[1.5px] border-cobalt rounded-full px-2 py-0.5 text-[10px] font-mono font-bold">
              V.01
            </span>
          </button>

          {/* Right: Navigation Tabs + Pixel Head Icon */}
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap justify-end">
            <nav className="flex items-center gap-1.5 sm:gap-2" aria-label="Main Navigation">
              <button
                type="button"
                onClick={() => onSwitchTab("prompts")}
                className={`pixel-btn-sm px-3 sm:px-4 py-1.5 sm:py-2 font-mono text-xs sm:text-sm font-bold ${
                  activeTab === "prompts"
                    ? "active-tab"
                    : "bg-white text-cobalt hover:bg-ice"
                }`}
              >
                PROMPTS
              </button>
              <button
                type="button"
                onClick={() => onSwitchTab("uploads")}
                className={`pixel-btn-sm px-3 sm:px-4 py-1.5 sm:py-2 font-mono text-xs sm:text-sm font-bold ${
                  activeTab === "uploads"
                    ? "active-tab"
                    : "bg-white text-cobalt hover:bg-ice"
                }`}
              >
                UPLOADS{" "}
                <span className="ml-1 text-[10px] bg-ice text-cobalt px-1.5 py-0.5 rounded-full border border-cobalt">
                  {uploadCount}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onSwitchTab("merch")}
                className={`pixel-btn-sm px-3 sm:px-4 py-1.5 sm:py-2 font-mono text-xs sm:text-sm font-bold ${
                  activeTab === "merch"
                    ? "active-tab"
                    : "bg-white text-cobalt hover:bg-ice"
                }`}
              >
                MERCH
              </button>
            </nav>

            {/* Custom Pixel-Art Side-Profile Head Logo Icon (Profile + Sign-in + Certified Noticer) */}
            <button
              type="button"
              onClick={onOpenProfileTab}
              title={
                authUser
                  ? `${myProfile?.handle || authUser.email || "Explorer"} — Synced`
                  : myProfile
                  ? `${myProfile.avatarEmoji} ${myProfile.handle} — Guest (Open Profile to Sign In)`
                  : "Open Profile / Sign In"
              }
              className={`relative w-10 h-10 sm:w-11 sm:h-11 rounded-full border-[1.5px] border-cobalt transition-colors flex items-center justify-center shrink-0 pixel-btn-sm ${
                activeTab === "profile"
                  ? "bg-cobalt"
                  : "bg-white hover:bg-ice"
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                className="w-7 h-7 sm:w-8 sm:h-8"
                fill={activeTab === "profile" ? "#FFFFFF" : "#0000FF"}
                shapeRendering="crispEdges"
                aria-label="27 Newton Pixel Head Logo"
              >
                <rect x="18.5" y="7" width="1.5" height="5" />
                <rect x="17" y="12" width="1.5" height="2" />
                <rect x="15.5" y="14" width="1.5" height="4" />
                <rect x="17" y="18" width="1.5" height="2" />
                <rect x="4.5" y="5" width="1.5" height="3" />
                <rect x="6" y="7.5" width="2.5" height="1.5" />
                <rect x="4.5" y="8" width="1.5" height="4" />
                <rect x="3" y="12" width="1.5" height="2" />
                <rect x="4.5" y="14" width="1.5" height="1.5" />
                <rect x="6" y="14.5" width="1.5" height="1.5" />
                <rect x="4.5" y="16" width="1.5" height="3" />
                <rect x="6" y="19" width="4" height="1.5" />
                <rect x="10" y="18" width="1.5" height="3.5" />
                <rect x="11.5" y="17" width="1.5" height="1.5" />
                <rect x="7" y="10" width="2" height="1.5" />
                <rect x="12.5" y="9" width="2" height="1.5" />
                <rect x="14.5" y="10.5" width="1.5" height="2.5" />
                <rect x="12.5" y="12.5" width="2" height="1.5" />
                <rect x="11" y="7.5" width="1.5" height="2.5" />
                <rect x="14" y="14" width="1.5" height="2" />
              </svg>
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
