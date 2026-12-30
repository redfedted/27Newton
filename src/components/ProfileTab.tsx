"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { computeExplorerBadges, computeFieldLogStreak } from "@/lib/streak";
import { normalizeHandle } from "@/lib/supabase";
import type {
  AuthUserSummary,
  ExplorerProfile,
  MerchRequest,
  UploadItem,
} from "@/types/journal";

const AVATAR_EMOJIS = [
  "🌿",
  "🍄",
  "🦊",
  "🦉",
  "🐌",
  "🌻",
  "🪨",
  "☁️",
  "🦋",
  "🪲",
  "🌲",
  "🌊",
  "🐢",
  "🐝",
  "🌙",
  "🥾",
];

interface ProfileTabProps {
  myProfile: ExplorerProfile | null;
  viewedExplorerTarget: string | null;
  profilesById: Record<string, ExplorerProfile>;
  uploads: UploadItem[];
  merchRequests: MerchRequest[];
  xp: number;
  authUser: AuthUserSummary | null;
  initialEditMode: boolean;
  onSaveProfile: (input: {
    handle: string;
    displayName: string;
    avatarEmoji: string;
    bio: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onSignOut: () => Promise<void>;
  onBackToOwnProfile: () => void;
  onOpenPrompts: () => void;
  onEditUpload: (upload: UploadItem) => void;
  onDeleteUpload: (upload: UploadItem) => void;
}

export function ProfileTab({
  myProfile,
  viewedExplorerTarget,
  profilesById,
  uploads,
  merchRequests,
  xp,
  authUser,
  initialEditMode,
  onSaveProfile,
  onSignOut,
  onBackToOwnProfile,
  onOpenPrompts,
  onEditUpload,
  onDeleteUpload,
}: ProfileTabProps) {
  const [isEditing, setIsEditing] = useState(
    initialEditMode || (!viewedExplorerTarget && !myProfile)
  );
  const [handle, setHandle] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [avatarEmoji, setAvatarEmoji] = useState("🌿");
  const [bio, setBio] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setIsEditing(initialEditMode || (!viewedExplorerTarget && !myProfile));
  }, [initialEditMode, viewedExplorerTarget, myProfile]);

  useEffect(() => {
    if (isEditing) {
      const defaultName =
        myProfile?.displayName ||
        authUser?.displayName ||
        (authUser?.email ? authUser.email.split("@")[0] : "");
      setHandle(myProfile?.handle || "");
      setDisplayName(defaultName);
      setAvatarEmoji(myProfile?.avatarEmoji || "🌿");
      setBio(myProfile?.bio || "");
      setErrorMsg(null);
    }
  }, [isEditing, myProfile, authUser]);

  let activeProfile: ExplorerProfile | null = myProfile;
  let isOwnProfile = true;

  if (viewedExplorerTarget) {
    const byId = profilesById[viewedExplorerTarget];
    const byHandle = Object.values(profilesById).find(
      (p) => p.handle === viewedExplorerTarget
    );
    const matchedUpload = uploads.find(
      (u) => u.explorerId === viewedExplorerTarget || u.author === viewedExplorerTarget
    );
    activeProfile =
      byId ||
      byHandle || {
        explorerId: matchedUpload?.explorerId || viewedExplorerTarget,
        handle: matchedUpload?.author || viewedExplorerTarget,
        displayName: (matchedUpload?.author || viewedExplorerTarget).replace(/^@/, ""),
        avatarEmoji: matchedUpload?.authorAvatar || "🌿",
        bio: "",
      };
    isOwnProfile = Boolean(
      myProfile && activeProfile && activeProfile.explorerId === myProfile.explorerId
    );
  }

  const explorerUploads = activeProfile
    ? uploads.filter(
        (u) =>
          (u.explorerId && u.explorerId === activeProfile.explorerId) ||
          u.author === activeProfile.handle
      )
    : [];

  const { streakDays, last14Days } = computeFieldLogStreak(
    explorerUploads,
    new Date(),
    true
  );
  const badges = computeExplorerBadges(
    explorerUploads,
    isOwnProfile ? merchRequests : []
  );
  const unlockedCount = badges.filter((b) => b.unlocked).length;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const normalized = normalizeHandle(handle);
    if (!normalized) {
      setErrorMsg("Enter a handle using letters or numbers.");
      return;
    }

    setIsSaving(true);
    try {
      const res = await onSaveProfile({
        handle: normalized,
        displayName,
        avatarEmoji,
        bio,
      });
      if (!res.ok) {
        setErrorMsg(res.error || "Could not save profile.");
        return;
      }
      setIsEditing(false);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="tab-panel space-y-6 sm:space-y-8">
      {viewedExplorerTarget && !isOwnProfile && (
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBackToOwnProfile}
            className="pixel-btn-sm bg-white text-cobalt font-mono text-xs font-bold px-3.5 py-2 hover:bg-ice"
          >
            ← MY PROFILE
          </button>
        </div>
      )}

      {/* Profile Card / Edit Form */}
      {isOwnProfile && isEditing ? (
        <div className="pixel-box-lg bg-white p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cobalt pb-3">
            <div>
              <span className="bg-cobalt text-white font-mono text-[10px] font-bold rounded-full px-2.5 py-0.5">
                EXPLORER ID
              </span>
              <h1 className="font-display text-2xl sm:text-3xl text-cobalt mt-1">
                {myProfile ? "Edit Explorer Profile" : "Create Guest Explorer Profile"}
              </h1>
            </div>
            {myProfile && (
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="pixel-btn-sm bg-white text-cobalt font-mono text-xs font-bold px-3 py-1.5 hover:bg-ice"
              >
                CANCEL
              </button>
            )}
          </div>

          {!authUser && (
            <div className="border-[1.5px] border-cobalt rounded-2xl p-4 bg-ice/60 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-mono text-[10px] font-bold text-cobalt/75">
                  SYNC ACROSS DEVICES
                </div>
                <div className="font-mono text-xs text-cobalt">
                  Sign in with Email or Google to keep uploads &amp; XP synced, or continue as a
                  guest below.
                </div>
              </div>
              <Link
                href="/signin"
                className="pixel-btn-sm bg-cobalt text-white font-mono text-xs font-bold px-4 py-2 hover:bg-white hover:text-cobalt shrink-0"
              >
                SIGN IN
              </Link>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block font-mono text-xs font-bold text-cobalt mb-2">
                PICK AN EMOJI AVATAR
              </label>
              <div className="grid grid-cols-8 gap-2">
                {AVATAR_EMOJIS.map((emoji) => {
                  const selected = avatarEmoji === emoji;
                  return (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setAvatarEmoji(emoji)}
                      className={`h-10 rounded-xl border-[1.5px] border-cobalt text-xl flex items-center justify-center transition-colors ${
                        selected ? "bg-cobalt ring-2 ring-cobalt/30" : "bg-ice/60 hover:bg-ice"
                      }`}
                    >
                      {emoji}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-mono text-xs font-bold text-cobalt mb-1.5">
                  DISPLAY NAME
                </label>
                <input
                  type="text"
                  maxLength={32}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Maya Lin"
                  className="w-full border-[1.5px] border-cobalt rounded-xl px-3 py-2 font-mono text-xs bg-white focus:outline-none focus:bg-ice"
                />
              </div>

              <div>
                <label className="block font-mono text-xs font-bold text-cobalt mb-1.5">
                  HANDLE *
                </label>
                <input
                  type="text"
                  required
                  maxLength={25}
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  placeholder="@maya"
                  className="w-full border-[1.5px] border-cobalt rounded-xl px-3 py-2 font-mono text-xs bg-white focus:outline-none focus:bg-ice"
                />
              </div>
            </div>

            <div>
              <label className="block font-mono text-xs font-bold text-cobalt mb-1.5">
                SHORT BIO
              </label>
              <input
                type="text"
                maxLength={100}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Cloud watcher & sidewalk moss enthusiast"
                className="w-full border-[1.5px] border-cobalt rounded-xl px-3 py-2 font-mono text-xs bg-white focus:outline-none focus:bg-ice"
              />
            </div>

            {errorMsg && (
              <div className="border-[1.5px] border-cobalt bg-ice rounded-xl px-3 py-2 font-mono text-xs font-bold text-cobalt">
                ⚠ {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={isSaving}
              className="w-full pixel-btn bg-cobalt text-white font-mono text-xs sm:text-sm font-bold py-3 hover:bg-white hover:text-cobalt disabled:opacity-60"
            >
              {isSaving ? "SAVING PROFILE..." : "★ SAVE EXPLORER PROFILE"}
            </button>
          </form>
        </div>
      ) : (
        activeProfile && (
          <div className="pixel-box-lg bg-ice p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-[1.5px] border-cobalt bg-white flex items-center justify-center text-4xl shrink-0">
                  {activeProfile.avatarEmoji}
                </div>
                <div>
                  <span className="bg-cobalt text-white font-mono text-[10px] font-bold rounded-full px-2.5 py-0.5">
                    FIELD EXPLORER
                  </span>
                  <h1 className="font-display text-2xl sm:text-3xl text-cobalt leading-tight mt-1">
                    {activeProfile.displayName}
                  </h1>
                  <div className="font-mono text-xs font-bold text-cobalt/75">
                    {activeProfile.handle}
                    {isOwnProfile && ` • ${xp} XP`}
                  </div>
                  {activeProfile.bio && (
                    <p className="font-mono text-xs text-cobalt/80 mt-1.5">
                      {activeProfile.bio}
                    </p>
                  )}
                </div>
              </div>

              {isOwnProfile && (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="pixel-btn-sm bg-white text-cobalt font-mono text-xs font-bold px-4 py-2 hover:bg-cobalt hover:text-white shrink-0"
                >
                  EDIT PROFILE
                </button>
              )}
            </div>

            {isOwnProfile && (
              <div className="border-[1.5px] border-cobalt rounded-2xl p-4 bg-white flex flex-wrap items-center justify-between gap-3">
                {authUser ? (
                  <>
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] font-bold text-cobalt/70">
                        CLOUD SYNC ACTIVE ({authUser.provider.toUpperCase()})
                      </div>
                      <div className="font-mono text-xs font-bold text-cobalt truncate">
                        {authUser.email || "Signed in"}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onSignOut}
                      className="pixel-btn-sm bg-ice text-cobalt font-mono text-xs font-bold px-4 py-2 hover:bg-cobalt hover:text-white shrink-0"
                    >
                      SIGN OUT
                    </button>
                  </>
                ) : (
                  <>
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] font-bold text-cobalt/70">
                        GUEST MODE (THIS DEVICE ONLY)
                      </div>
                      <div className="font-mono text-xs text-cobalt">
                        Sign in with Email or Google to keep uploads &amp; XP synced across devices.
                      </div>
                    </div>
                    <Link
                      href="/signin"
                      className="pixel-btn-sm bg-cobalt text-white font-mono text-xs font-bold px-4 py-2 hover:bg-white hover:text-cobalt shrink-0"
                    >
                      SIGN IN
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>
        )
      )}

      {/* Field Log Streak & Explorer Badges */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-6 pixel-box p-5 sm:p-6 bg-white flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-xl text-cobalt">Field Log Streak</h2>
            <span className="bg-ice border border-cobalt rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold">
              {streakDays} DAY STREAK
            </span>
          </div>
          <div className="grid grid-cols-7 gap-2 mb-3">
            {last14Days.map((day) => (
              <div
                key={day.dateKey}
                title={`${day.label}${day.isToday ? " (Today)" : ""}${
                  day.filled ? " • Logged" : ""
                }`}
                className={`h-7 rounded-lg border-[1.5px] border-cobalt ${
                  day.filled ? "bg-cobalt" : day.isToday ? "bg-ice" : "bg-white"
                }`}
              />
            ))}
          </div>
          <p className="text-[11px] font-mono text-cobalt/75">
            Filled cobalt squares mark days you logged a photo.
          </p>
        </div>

        <div className="md:col-span-6 pixel-box p-5 sm:p-6 bg-ice flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-xl text-cobalt">Explorer Badges</h2>
            <span className="bg-white border border-cobalt rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold">
              {unlockedCount} / {badges.length} UNLOCKED
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {badges.map((b) => (
              <span
                key={b.label}
                className={`px-3 py-1.5 rounded-full border border-cobalt font-mono text-[10px] font-bold ${
                  b.unlocked
                    ? "bg-cobalt text-white"
                    : "bg-white text-cobalt/45 border-dashed"
                }`}
              >
                {b.unlocked ? "★ " : "○ "}
                {b.label}
              </span>
            ))}
          </div>
          <p className="text-[11px] font-mono text-cobalt/75 mt-3">
            Unlock stamps by uploading, watching clouds, or requesting a tee.
          </p>
        </div>
      </div>

      {/* Logged Specimens */}
      <div className="pixel-box p-5 sm:p-6 bg-white">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl text-cobalt">
            Logged Specimens ({explorerUploads.length})
          </h2>
          {isOwnProfile && (
            <button
              type="button"
              onClick={onOpenPrompts}
              className="pixel-btn-sm bg-ice text-cobalt font-mono text-[11px] font-bold px-3 py-1.5 hover:bg-cobalt hover:text-white"
            >
              + LOG NEW FIND
            </button>
          )}
        </div>

        {explorerUploads.length === 0 ? (
          <div className="border-[1.5px] border-dashed border-cobalt rounded-xl p-8 text-center font-mono text-xs text-cobalt/70">
            No field logs posted yet.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {explorerUploads.map((item) => (
              <div
                key={item.id}
                className="relative aspect-square rounded-xl border-[1.5px] border-cobalt overflow-hidden bg-ice group"
                title={item.caption}
              >
                <img
                  src={item.image}
                  alt={item.caption}
                  className="w-full h-full object-cover"
                />
                {isOwnProfile && item.mine && (
                  <div className="absolute bottom-1.5 right-1.5 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEditUpload(item)}
                      className="pixel-btn-sm bg-white/95 text-cobalt font-mono text-[9px] font-bold px-2 py-0.5 hover:bg-cobalt hover:text-white"
                    >
                      EDIT
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteUpload(item)}
                      className="pixel-btn-sm bg-white/95 text-cobalt font-mono text-[9px] font-bold px-2 py-0.5 hover:bg-cobalt hover:text-white"
                    >
                      DEL
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
