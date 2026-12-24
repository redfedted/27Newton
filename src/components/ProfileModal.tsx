"use client";

import { useEffect, useState, type FormEvent } from "react";
import { normalizeHandle } from "@/lib/supabase";
import type { ExplorerProfile, UploadItem } from "@/types/journal";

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

interface ProfileModalProps {
  isOpen: boolean;
  mode: "edit" | "view";
  viewedProfile: ExplorerProfile | null;
  myProfile: ExplorerProfile | null;
  xp: number;
  uploads: UploadItem[];
  onClose: () => void;
  onSwitchToEdit: () => void;
  onSaveProfile: (input: {
    handle: string;
    displayName: string;
    avatarEmoji: string;
    bio: string;
  }) => Promise<{ ok: boolean; error?: string }>;
}

export function ProfileModal({
  isOpen,
  mode,
  viewedProfile,
  myProfile,
  xp,
  uploads,
  onClose,
  onSwitchToEdit,
  onSaveProfile,
}: ProfileModalProps) {
  const [handle, setHandle] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [avatarEmoji, setAvatarEmoji] = useState("🌿");
  const [bio, setBio] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen && mode === "edit") {
      setHandle(myProfile?.handle || "");
      setDisplayName(myProfile?.displayName || "");
      setAvatarEmoji(myProfile?.avatarEmoji || "🌿");
      setBio(myProfile?.bio || "");
      setErrorMsg(null);
    }
  }, [isOpen, mode, myProfile]);

  if (!isOpen) return null;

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
      const result = await onSaveProfile({
        handle: normalized,
        displayName,
        avatarEmoji,
        bio,
      });
      if (!result.ok) {
        setErrorMsg(result.error || "Could not save profile.");
      }
    } finally {
      setIsSaving(false);
    }
  }

  const activeViewProfile = viewedProfile || myProfile;
  const isOwnViewedProfile =
    Boolean(activeViewProfile && myProfile) &&
    activeViewProfile?.explorerId === myProfile?.explorerId;

  const explorerUploads = activeViewProfile
    ? uploads.filter(
        (u) =>
          (u.explorerId && u.explorerId === activeViewProfile.explorerId) ||
          u.author === activeViewProfile.handle
      )
    : [];

  return (
    <div
      className="fixed inset-0 z-50 bg-cobalt/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="pixel-box-lg bg-white w-full max-w-lg max-h-[92vh] overflow-y-auto p-6">
        <div className="flex items-center justify-between border-b border-cobalt pb-3 mb-5">
          <div>
            <span className="bg-cobalt text-white font-mono text-[10px] font-bold rounded-full px-2.5 py-0.5">
              {mode === "edit" ? "EXPLORER ID" : "FIELD EXPLORER"}
            </span>
            <h2 className="font-display text-2xl text-cobalt mt-1">
              {mode === "edit"
                ? myProfile
                  ? "Edit Explorer Profile"
                  : "Create Explorer Profile"
                : activeViewProfile?.displayName || "Explorer"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile modal"
            className="pixel-btn-sm bg-white text-cobalt font-mono text-xs font-bold px-3 py-1.5 hover:bg-cobalt hover:text-white"
          >
            ✕
          </button>
        </div>

        {mode === "edit" ? (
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
                        selected
                          ? "bg-cobalt ring-2 ring-cobalt/30"
                          : "bg-ice/60 hover:bg-ice"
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
        ) : (
          activeViewProfile && (
            <div className="space-y-5">
              <div className="pixel-box bg-ice p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-14 h-14 rounded-2xl border-[1.5px] border-cobalt bg-white flex items-center justify-center text-3xl shrink-0">
                    {activeViewProfile.avatarEmoji}
                  </div>
                  <div>
                    <div className="font-display text-xl text-cobalt leading-tight">
                      {activeViewProfile.displayName}
                    </div>
                    <div className="font-mono text-xs font-bold text-cobalt/75">
                      {activeViewProfile.handle}
                      {isOwnViewedProfile && ` • ${xp} XP`}
                    </div>
                    {activeViewProfile.bio && (
                      <p className="font-mono text-xs text-cobalt/80 mt-1">
                        {activeViewProfile.bio}
                      </p>
                    )}
                  </div>
                </div>

                {isOwnViewedProfile && (
                  <button
                    type="button"
                    onClick={onSwitchToEdit}
                    className="pixel-btn-sm bg-white text-cobalt font-mono text-[11px] font-bold px-3 py-1.5 hover:bg-cobalt hover:text-white shrink-0"
                  >
                    EDIT
                  </button>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <span className="font-mono text-xs font-bold text-cobalt">
                    LOGGED SPECIMENS ({explorerUploads.length})
                  </span>
                </div>
                {explorerUploads.length === 0 ? (
                  <div className="border-[1.5px] border-dashed border-cobalt rounded-xl p-6 text-center font-mono text-xs text-cobalt/70">
                    No field logs posted yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2.5">
                    {explorerUploads.slice(0, 9).map((item) => (
                      <div
                        key={item.id}
                        className="aspect-square rounded-xl border-[1.5px] border-cobalt overflow-hidden bg-ice"
                        title={item.caption}
                      >
                        <img
                          src={item.image}
                          alt={item.caption}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}
