import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import {
  INITIAL_MERCH_REQUESTS,
  INITIAL_UPLOADS,
  PROMPTS,
} from "@/lib/constants";
import type {
  AuthUserSummary,
  ExplorerProfile,
  MerchRequest,
  PromptItem,
  TimeOfDay,
  UploadItem,
  WeatherMood,
} from "@/types/journal";

const rawSupabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const supabaseUrl = rawSupabaseUrl
  ?.replace(/\/rest\/v1\/?$/i, "")
  .replace(/\/+$/, "");
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes("your-project-id") &&
    !supabaseAnonKey.includes("your-anon-public-key")
);

let client: SupabaseClient | null = null;
let activeAuthUserId: string | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured || !supabaseUrl || !supabaseAnonKey) return null;
  if (!client) {
    client = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return client;
}

export function setActiveAuthUserId(userId: string | null): void {
  activeAuthUserId = userId;
}

export function toAuthUserSummary(user: User | null): AuthUserSummary | null {
  if (!user) return null;
  const provider =
    (user.app_metadata?.provider as string | undefined) ||
    user.identities?.[0]?.provider ||
    "email";
  const metaName =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined);
  return {
    id: user.id,
    email: user.email ?? null,
    displayName: metaName,
    provider,
  };
}

export function getAnonymousExplorerId(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("27n_explorer_id");
}

export function getExplorerId(): string {
  if (activeAuthUserId) return activeAuthUserId;
  if (typeof window === "undefined") return "explorer-ssr";
  const key = "27n_explorer_id";
  let id = localStorage.getItem(key);
  if (!id) {
    id = "exp_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    localStorage.setItem(key, id);
  }
  return id;
}

export async function signInWithGoogle(): Promise<{ ok: boolean; error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: "Supabase is not configured." };
  const redirectTo = typeof window !== "undefined" ? window.location.origin : undefined;
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo },
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function signInWithEmailPassword(
  email: string,
  password: string
): Promise<{ ok: boolean; error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: "Supabase is not configured." };
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function signUpWithEmailPassword(
  email: string,
  password: string
): Promise<{ ok: boolean; needsConfirmation?: boolean; error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: "Supabase is not configured." };
  const emailRedirectTo = typeof window !== "undefined" ? window.location.origin : undefined;
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo },
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true, needsConfirmation: !data.session };
}

export async function sendMagicLink(email: string): Promise<{ ok: boolean; error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: "Supabase is not configured." };
  const emailRedirectTo = typeof window !== "undefined" ? window.location.origin : undefined;
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo },
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function signOutUser(): Promise<void> {
  const supabase = getSupabaseClient();
  activeAuthUserId = null;
  if (typeof window !== "undefined") {
    localStorage.removeItem(PROFILE_STORAGE_KEY);
    localStorage.removeItem("27n_xp");
  }
  if (supabase) {
    await supabase.auth.signOut();
  }
}

export async function claimAnonymousProgress(userId: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  const anonId = getAnonymousExplorerId();
  if (!anonId || anonId === userId) return;

  const { error } = await supabase.rpc("claim_explorer_progress", {
    old_explorer_id: anonId,
  });

  if (!error && typeof window !== "undefined") {
    localStorage.removeItem("27n_explorer_id");
  }
}

function formatRelativeTime(isoDate?: string): string {
  if (!isoDate) return "Just now";
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(isoDate).getTime()) / 1000));
  if (diffSec < 60) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

const PROFILE_STORAGE_KEY = "27n_profile";

export function normalizeHandle(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^@+/, "")
    .replace(/[^a-z0-9._]/g, "");
  return cleaned ? `@${cleaned.slice(0, 24)}` : "";
}

export function loadLocalProfile(): ExplorerProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ExplorerProfile;
    if (!parsed?.handle) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveLocalProfile(profile: ExplorerProfile): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchJournalData(overrideAuthUserId?: string | null): Promise<{
  prompts: PromptItem[];
  uploads: UploadItem[];
  merchRequests: MerchRequest[];
  profilesById: Record<string, ExplorerProfile>;
  myProfile: ExplorerProfile | null;
  xp: number;
  usingSupabase: boolean;
}> {
  const supabase = getSupabaseClient();
  if (overrideAuthUserId !== undefined) {
    setActiveAuthUserId(overrideAuthUserId);
  }
  const explorerId = getExplorerId();
  const localProfile = loadLocalProfile();
  const matchingLocalProfile =
    localProfile && localProfile.explorerId === explorerId ? localProfile : null;

  if (!supabase) {
    try {
      const savedUploads = localStorage.getItem("27n_uploads");
      const savedMerch = localStorage.getItem("27n_merch");
      const savedXp = localStorage.getItem("27n_xp");
      const profilesById: Record<string, ExplorerProfile> = {};
      if (localProfile) {
        profilesById[localProfile.explorerId] = localProfile;
      }
      return {
        prompts: PROMPTS,
        uploads: savedUploads ? JSON.parse(savedUploads) : INITIAL_UPLOADS,
        merchRequests: savedMerch ? JSON.parse(savedMerch) : INITIAL_MERCH_REQUESTS,
        profilesById,
        myProfile: localProfile,
        xp: savedXp ? parseInt(savedXp, 10) : 40,
        usingSupabase: false,
      };
    } catch {
      return {
        prompts: PROMPTS,
        uploads: INITIAL_UPLOADS,
        merchRequests: INITIAL_MERCH_REQUESTS,
        profilesById: localProfile ? { [localProfile.explorerId]: localProfile } : {},
        myProfile: localProfile,
        xp: 40,
        usingSupabase: false,
      };
    }
  }

  try {
    const [promptsRes, uploadsRes, likesRes, votesRes, merchRes, profilesRes] = await Promise.all([
      supabase.from("prompts").select("*").order("id", { ascending: true }),
      supabase.from("uploads").select("*").order("created_at", { ascending: false }),
      supabase.from("likes").select("upload_id, explorer_id"),
      supabase.from("drop_votes").select("upload_id, explorer_id"),
      supabase.from("merch_requests").select("*").order("created_at", { ascending: false }),
      supabase.from("profiles").select("*"),
    ]);

    const profilesById: Record<string, ExplorerProfile> = {};
    if (!profilesRes.error && profilesRes.data) {
      for (const row of profilesRes.data) {
        profilesById[row.explorer_id] = {
          explorerId: row.explorer_id,
          handle: row.handle,
          displayName: row.display_name,
          avatarEmoji: row.avatar_emoji || "🌿",
          bio: row.bio || "",
          xp: typeof row.xp === "number" ? row.xp : undefined,
          createdAt: row.created_at,
        };
      }
    }

    const myProfile = profilesById[explorerId] ?? matchingLocalProfile ?? null;
    if (myProfile) {
      profilesById[explorerId] = myProfile;
      saveLocalProfile(myProfile);
    }

    const prompts: PromptItem[] =
      promptsRes.data && promptsRes.data.length > 0
        ? promptsRes.data.map((p) => ({
            id: p.id,
            code: p.code,
            title: p.title,
            vibe: p.vibe,
            cadence: (p.cadence as "daily" | "weekly") || "daily",
            desc: p.description,
            isFeatured: p.is_featured,
          }))
        : PROMPTS;

    const likesMap = new Map<string, { count: number; liked: boolean }>();
    for (const row of likesRes.data ?? []) {
      const entry = likesMap.get(row.upload_id) ?? { count: 0, liked: false };
      entry.count += 1;
      if (row.explorer_id === explorerId) entry.liked = true;
      likesMap.set(row.upload_id, entry);
    }

    const votesMap = new Map<string, { count: number; voted: boolean }>();
    for (const row of votesRes.data ?? []) {
      const entry = votesMap.get(row.upload_id) ?? { count: 0, voted: false };
      entry.count += 1;
      if (row.explorer_id === explorerId) entry.voted = true;
      votesMap.set(row.upload_id, entry);
    }

    const uploads: UploadItem[] =
      uploadsRes.data && uploadsRes.data.length > 0
        ? uploadsRes.data.map((u) => {
            const likeInfo = likesMap.get(u.id) ?? { count: 0, liked: false };
            const voteInfo = votesMap.get(u.id) ?? { count: 0, voted: false };
            const posterProfile = u.explorer_id ? profilesById[u.explorer_id] : undefined;
            return {
              id: u.id,
              promptId: u.prompt_id,
              caption: u.caption,
              location: u.location || "Outdoors",
              timeTag: (u.time_tag as TimeOfDay) || "Golden Hour",
              weatherTag: (u.weather_tag as WeatherMood) || "Cloudy",
              author: posterProfile?.handle || u.author || "@you",
              authorAvatar: posterProfile?.avatarEmoji,
              explorerId: u.explorer_id,
              time: formatRelativeTime(u.created_at),
              likes: likeInfo.count,
              liked: likeInfo.liked,
              dropVotes: voteInfo.count,
              dropVoted: voteInfo.voted,
              mine: u.explorer_id === explorerId,
              image: u.image_url,
              createdAt: u.created_at,
            };
          })
        : INITIAL_UPLOADS;

    const merchRequests: MerchRequest[] =
      merchRes.data && merchRes.data.length > 0
        ? merchRes.data.map((m) => ({
            id: m.id,
            photoId: m.upload_id || "",
            promptCode: m.prompt_code,
            colorName: m.color_name,
            size: m.size,
            placement: m.placement,
            stamp: m.stamp || "",
            name: m.requester_email
              ? `${m.requester_name} (${m.requester_email})`
              : m.requester_name,
            status: m.status || "QUEUED",
          }))
        : INITIAL_MERCH_REQUESTS;

    const myUploadsCount = uploads.filter((u) => u.mine).length;
    const savedXp = localStorage.getItem("27n_xp");
    const localXp = savedXp ? parseInt(savedXp, 10) : 0;
    const profileXp = typeof myProfile?.xp === "number" ? myProfile.xp : 0;
    const xp = Math.max(40, localXp, profileXp, myUploadsCount * 10);

    return { prompts, uploads, merchRequests, profilesById, myProfile, xp, usingSupabase: true };
  } catch {
    return {
      prompts: PROMPTS,
      uploads: INITIAL_UPLOADS,
      merchRequests: INITIAL_MERCH_REQUESTS,
      profilesById: localProfile ? { [localProfile.explorerId]: localProfile } : {},
      myProfile: localProfile,
      xp: 40,
      usingSupabase: false,
    };
  }
}

export async function upsertExplorerProfile(input: {
  handle: string;
  displayName: string;
  avatarEmoji: string;
  bio: string;
  xp?: number;
}): Promise<{ ok: boolean; profile?: ExplorerProfile; error?: string }> {
  const explorerId = getExplorerId();
  const normalizedHandle = normalizeHandle(input.handle);
  if (!normalizedHandle) {
    return { ok: false, error: "Please enter a valid handle (letters or numbers)." };
  }

  const displayName = input.displayName.trim() || normalizedHandle.slice(1);
  const profile: ExplorerProfile = {
    explorerId,
    handle: normalizedHandle,
    displayName,
    avatarEmoji: input.avatarEmoji || "🌿",
    bio: input.bio.trim(),
    xp: input.xp,
    createdAt: new Date().toISOString(),
  };

  const supabase = getSupabaseClient();
  if (!supabase) {
    saveLocalProfile(profile);
    return { ok: true, profile };
  }

  const payload: Record<string, unknown> = {
    explorer_id: explorerId,
    handle: profile.handle,
    display_name: profile.displayName,
    avatar_emoji: profile.avatarEmoji,
    bio: profile.bio,
  };
  if (typeof input.xp === "number") {
    payload.xp = input.xp;
  }
  if (activeAuthUserId) {
    payload.auth_user_id = activeAuthUserId;
  }

  let { error } = await supabase
    .from("profiles")
    .upsert(payload, { onConflict: "explorer_id" });

  // Graceful fallback if the database hasn't added auth_user_id / xp columns yet
  if (error && (error.message.includes("auth_user_id") || error.message.includes("xp"))) {
    const retry = await supabase.from("profiles").upsert(
      {
        explorer_id: explorerId,
        handle: profile.handle,
        display_name: profile.displayName,
        avatar_emoji: profile.avatarEmoji,
        bio: profile.bio,
      },
      { onConflict: "explorer_id" }
    );
    error = retry.error;
  }

  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: `Handle ${profile.handle} is already taken.` };
    }
    saveLocalProfile(profile);
    return { ok: false, profile, error: error.message };
  }

  saveLocalProfile(profile);
  return { ok: true, profile };
}

export async function uploadPhotoToStorage(
  blob: Blob,
  uploadId: string
): Promise<string | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const explorerId = getExplorerId();
  const filePath = `${explorerId}/${uploadId}.webp`;

  const { error } = await supabase.storage
    .from("journal-photos")
    .upload(filePath, blob, {
      contentType: "image/webp",
      upsert: true,
    });

  if (error) return null;

  const { data } = supabase.storage.from("journal-photos").getPublicUrl(filePath);
  return data.publicUrl;
}

export async function persistUpload(
  upload: UploadItem
): Promise<{ ok: boolean; error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { ok: false, error: "Supabase not configured (using localStorage only)" };
  }

  const explorerId = getExplorerId();
  const { error } = await supabase.from("uploads").insert({
    id: upload.id,
    prompt_id: upload.promptId,
    caption: upload.caption,
    location: upload.location,
    time_tag: upload.timeTag,
    weather_tag: upload.weatherTag,
    author: upload.author,
    explorer_id: explorerId,
    image_url: upload.image,
  });

  if (error) {
    console.error("Supabase persistUpload error:", error.message);
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function updateUpload(
  upload: UploadItem
): Promise<{ ok: boolean; error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { ok: false, error: "Supabase not configured (using localStorage only)" };
  }

  const explorerId = getExplorerId();
  const { error } = await supabase
    .from("uploads")
    .update({
      prompt_id: upload.promptId,
      caption: upload.caption,
      location: upload.location,
      time_tag: upload.timeTag,
      weather_tag: upload.weatherTag,
      image_url: upload.image,
    })
    .eq("id", upload.id)
    .eq("explorer_id", explorerId);

  if (error) {
    console.error("Supabase updateUpload error:", error.message);
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function deleteUpload(
  uploadId: string,
  imageUrl?: string
): Promise<{ ok: boolean; error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { ok: false, error: "Supabase not configured (using localStorage only)" };
  }

  const explorerId = getExplorerId();
  const { error } = await supabase
    .from("uploads")
    .delete()
    .eq("id", uploadId)
    .eq("explorer_id", explorerId);

  if (error) {
    console.error("Supabase deleteUpload error:", error.message);
    return { ok: false, error: error.message };
  }

  const marker = "/storage/v1/object/public/journal-photos/";
  if (imageUrl && imageUrl.includes(marker)) {
    const objectPath = imageUrl.split(marker)[1]?.split("?")[0];
    if (objectPath) {
      await supabase.storage.from("journal-photos").remove([decodeURIComponent(objectPath)]);
    }
  }

  return { ok: true };
}

export async function persistLikeToggle(
  uploadId: string,
  liked: boolean
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  const explorerId = getExplorerId();

  if (liked) {
    await supabase
      .from("likes")
      .upsert({ upload_id: uploadId, explorer_id: explorerId }, { onConflict: "upload_id,explorer_id" });
  } else {
    await supabase
      .from("likes")
      .delete()
      .eq("upload_id", uploadId)
      .eq("explorer_id", explorerId);
  }
}

export async function persistDropVoteToggle(
  uploadId: string,
  voted: boolean
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  const explorerId = getExplorerId();

  if (voted) {
    await supabase
      .from("drop_votes")
      .upsert({ upload_id: uploadId, explorer_id: explorerId }, { onConflict: "upload_id,explorer_id" });
  } else {
    await supabase
      .from("drop_votes")
      .delete()
      .eq("upload_id", uploadId)
      .eq("explorer_id", explorerId);
  }
}

export async function persistMerchRequest(
  req: MerchRequest,
  rawName: string,
  rawEmail: string
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  const explorerId = getExplorerId();

  await supabase.from("merch_requests").insert({
    id: req.id,
    upload_id: req.photoId || null,
    prompt_code: req.promptCode,
    color_name: req.colorName,
    size: req.size,
    placement: req.placement,
    stamp: req.stamp || "",
    requester_name: rawName,
    requester_email: rawEmail,
    explorer_id: explorerId,
    status: req.status,
  });
}

export async function syncXpToProfile(xp: number): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  const explorerId = getExplorerId();
  await supabase.from("profiles").update({ xp }).eq("explorer_id", explorerId);
}
