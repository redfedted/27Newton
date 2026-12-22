import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  INITIAL_MERCH_REQUESTS,
  INITIAL_UPLOADS,
  PROMPTS,
} from "@/lib/constants";
import type {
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

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured || !supabaseUrl || !supabaseAnonKey) return null;
  if (!client) {
    client = createClient(supabaseUrl, supabaseAnonKey);
  }
  return client;
}

export function getExplorerId(): string {
  if (typeof window === "undefined") return "explorer-ssr";
  const key = "27n_explorer_id";
  let id = localStorage.getItem(key);
  if (!id) {
    id = "exp_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    localStorage.setItem(key, id);
  }
  return id;
}

function formatRelativeTime(isoDate?: string): string {
  if (!isoDate) return "Just now";
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(isoDate).getTime()) / 1000));
  if (diffSec < 60) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

export async function fetchJournalData(): Promise<{
  prompts: PromptItem[];
  uploads: UploadItem[];
  merchRequests: MerchRequest[];
  xp: number;
  usingSupabase: boolean;
}> {
  const supabase = getSupabaseClient();
  const explorerId = getExplorerId();

  if (!supabase) {
    try {
      const savedUploads = localStorage.getItem("27n_uploads");
      const savedMerch = localStorage.getItem("27n_merch");
      const savedXp = localStorage.getItem("27n_xp");
      return {
        prompts: PROMPTS,
        uploads: savedUploads ? JSON.parse(savedUploads) : INITIAL_UPLOADS,
        merchRequests: savedMerch ? JSON.parse(savedMerch) : INITIAL_MERCH_REQUESTS,
        xp: savedXp ? parseInt(savedXp, 10) : 40,
        usingSupabase: false,
      };
    } catch {
      return {
        prompts: PROMPTS,
        uploads: INITIAL_UPLOADS,
        merchRequests: INITIAL_MERCH_REQUESTS,
        xp: 40,
        usingSupabase: false,
      };
    }
  }

  try {
    const [promptsRes, uploadsRes, likesRes, votesRes, merchRes] = await Promise.all([
      supabase.from("prompts").select("*").order("id", { ascending: true }),
      supabase.from("uploads").select("*").order("created_at", { ascending: false }),
      supabase.from("likes").select("upload_id, explorer_id"),
      supabase.from("drop_votes").select("upload_id, explorer_id"),
      supabase.from("merch_requests").select("*").order("created_at", { ascending: false }),
    ]);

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
            return {
              id: u.id,
              promptId: u.prompt_id,
              caption: u.caption,
              location: u.location || "Outdoors",
              timeTag: (u.time_tag as TimeOfDay) || "Golden Hour",
              weatherTag: (u.weather_tag as WeatherMood) || "Cloudy",
              author: u.author || "@you",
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
    const xp = Math.max(savedXp ? parseInt(savedXp, 10) : 40, myUploadsCount * 10);

    return { prompts, uploads, merchRequests, xp, usingSupabase: true };
  } catch {
    return {
      prompts: PROMPTS,
      uploads: INITIAL_UPLOADS,
      merchRequests: INITIAL_MERCH_REQUESTS,
      xp: 40,
      usingSupabase: false,
    };
  }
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
