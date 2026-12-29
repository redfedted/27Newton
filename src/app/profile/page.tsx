"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent } from "react";
import { computeExplorerBadges, computeFieldLogStreak } from "@/lib/streak";
import {
  claimAnonymousProgress,
  fetchJournalData,
  getSupabaseClient,
  normalizeHandle,
  setActiveAuthUserId,
  signOutUser,
  toAuthUserSummary,
  upsertExplorerProfile,
} from "@/lib/supabase";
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

function ProfilePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const explorerParam = searchParams.get("explorer");
  const editParam = searchParams.get("edit");
  const promptParam = searchParams.get("prompt");

  const [loading, setLoading] = useState(true);
  const [authUser, setAuthUser] = useState<AuthUserSummary | null>(null);
  const [myProfile, setMyProfile] = useState<ExplorerProfile | null>(null);
  const [profilesById, setProfilesById] = useState<Record<string, ExplorerProfile>>({});
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [merchRequests, setMerchRequests] = useState<MerchRequest[]>([]);
  const [xp, setXp] = useState<number>(40);

  const [isEditing, setIsEditing] = useState(false);
  const [handle, setHandle] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [avatarEmoji, setAvatarEmoji] = useState("🌿");
  const [bio, setBio] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let mounted = true;
    const supabase = getSupabaseClient();

    async function loadForUser(userId: string | null) {
      if (userId) {
        await claimAnonymousProgress(userId);
      }
      const data = await fetchJournalData(userId);
      if (!mounted) return;
      setProfilesById(data.profilesById);
      setMyProfile(data.myProfile);
      setUploads(data.uploads);
      setMerchRequests(data.merchRequests);
      setXp(data.xp);

      if (!explorerParam && (!data.myProfile || editParam === "1")) {
        setIsEditing(true);
      }
      setLoading(false);
    }

    if (!supabase) {
      loadForUser(null);
      return () => {
        mounted = false;
      };
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!mounted) return;
      const user = session?.user ?? null;
      setAuthUser(toAuthUserSummary(user));
      setActiveAuthUserId(user?.id ?? null);
      loadForUser(user?.id ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      const user = session?.user ?? null;
      setAuthUser(toAuthUserSummary(user));
      setActiveAuthUserId(user?.id ?? null);
      if (event === "SIGNED_IN" && user?.id) {
        loadForUser(user.id);
      } else if (event === "SIGNED_OUT") {
        loadForUser(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [explorerParam, editParam]);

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

  // Resolve which profile is being viewed
  let activeProfile: ExplorerProfile | null = myProfile;
  let isOwnProfile = true;

  if (explorerParam) {
    const byId = profilesById[explorerParam];
    const byHandle = Object.values(profilesById).find((p) => p.handle === explorerParam);
    const matchedUpload = uploads.find(
      (u) => u.explorerId === explorerParam || u.author === explorerParam
    );
    activeProfile =
      byId ||
      byHandle || {
        explorerId: matchedUpload?.explorerId || explorerParam,
        handle: matchedUpload?.author || explorerParam,
        displayName: (matchedUpload?.author || explorerParam).replace(/^@/, ""),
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
    setStatusMsg(null);

    const normalized = normalizeHandle(handle);
    if (!normalized) {
      setErrorMsg("Enter a handle using letters or numbers.");
      return;
    }

    setIsSaving(true);
    try {
      const res = await upsertExplorerProfile({
        handle: normalized,
        displayName,
        avatarEmoji,
        bio,
        xp,
      });
      if (!res.ok || !res.profile) {
        setErrorMsg(res.error || "Could not save profile.");
        return;
      }

      const saved = res.profile;
      setMyProfile(saved);
      setProfilesById((prev) => ({ ...prev, [saved.explorerId]: saved }));
      setIsEditing(false);
      setStatusMsg(`Profile saved as ${saved.avatarEmoji} ${saved.handle}`);

      if (promptParam) {
        router.push(`/?upload=${encodeURIComponent(promptParam)}`);
      }
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSignOut() {
    await signOutUser();
    setAuthUser(null);
    const data = await fetchJournalData(null);
    setProfilesById(data.profilesById);
    setMyProfile(data.myProfile);
    setUploads(data.uploads);
    setMerchRequests(data.merchRequests);
    setXp(data.xp);
    setStatusMsg("Signed out. Switched to local guest explorer.");
    if (!data.myProfile) {
      setIsEditing(true);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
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

      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b-[1.5px] border-cobalt bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-3 group focus:outline-none">
            <div className="leading-none">
              <div className="font-pixel font-bold text-3xl tracking-tighter text-cobalt transition-opacity group-hover:opacity-75">
                27
              </div>
              <div className="font-pixel font-bold text-xl tracking-tight text-cobalt -mt-1">
                NEWTON
              </div>
            </div>
            <span className="hidden sm:inline-block bg-ice text-cobalt border-[1.5px] border-cobalt rounded-full px-2 py-0.5 text-[10px] font-mono font-bold">
              PROFILE
            </span>
          </Link>

          <Link
            href="/"
            className="pixel-btn-sm bg-white text-cobalt font-mono text-xs font-bold px-3.5 py-2 hover:bg-ice"
          >
            ← BACK TO JOURNAL
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
        {loading ? (
          <div className="pixel-box-lg p-10 bg-white text-center font-mono text-xs text-cobalt/75">
            Loading explorer profile...
          </div>
        ) : (
          <>
            {statusMsg && (
              <div className="pixel-box bg-ice px-4 py-3 font-mono text-xs font-bold text-cobalt">
                ★ {statusMsg}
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
                            onClick={handleSignOut}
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
                              Sign in with Email or Google to keep uploads &amp; XP synced across
                              devices.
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
                  <Link
                    href="/"
                    className="pixel-btn-sm bg-ice text-cobalt font-mono text-[11px] font-bold px-3 py-1.5 hover:bg-cobalt hover:text-white"
                  >
                    + LOG NEW FIND
                  </Link>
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
          </>
        )}
      </main>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-white font-mono text-xs text-cobalt">
          Loading profile...
        </div>
      }
    >
      <ProfilePageContent />
    </Suspense>
  );
}
