import { NextResponse } from "next/server";
import { getAdminSupabase, verifyAdminAuth } from "@/lib/admin-server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: Request) {
  const authError = verifyAdminAuth(request);
  if (authError) return authError;

  const { client, hasServiceKey, error } = getAdminSupabase();
  if (!client) {
    return NextResponse.json({ error: error || "Supabase unavailable" }, { status: 500 });
  }

  try {
    const [promptsRes, uploadsRes, likesRes, votesRes, merchRes] = await Promise.all([
      client.from("prompts").select("*").order("created_at", { ascending: true }),
      client.from("uploads").select("*").order("created_at", { ascending: false }),
      client.from("likes").select("upload_id, explorer_id, created_at"),
      client.from("drop_votes").select("upload_id, explorer_id, created_at"),
      client.from("merch_requests").select("*").order("created_at", { ascending: false }),
    ]);

    const firstError =
      promptsRes.error ||
      uploadsRes.error ||
      likesRes.error ||
      votesRes.error ||
      merchRes.error;

    if (firstError) {
      return NextResponse.json({ error: firstError.message }, { status: 500 });
    }

    const prompts = promptsRes.data ?? [];
    const uploads = uploadsRes.data ?? [];
    const likes = likesRes.data ?? [];
    const votes = votesRes.data ?? [];
    const merchRequests = merchRes.data ?? [];

    // Unique users (distinct explorer_ids across all tables)
    const uniqueExplorers = new Set<string>();
    for (const u of uploads) if (u.explorer_id) uniqueExplorers.add(u.explorer_id);
    for (const l of likes) if (l.explorer_id) uniqueExplorers.add(l.explorer_id);
    for (const v of votes) if (v.explorer_id) uniqueExplorers.add(v.explorer_id);
    for (const m of merchRequests) if (m.explorer_id) uniqueExplorers.add(m.explorer_id);

    // Date helpers
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const sevenDaysAgo = startOfToday - 6 * 24 * 60 * 60 * 1000;

    let uploadsToday = 0;
    let uploadsLast7Days = 0;

    const dailyCounts = new Map<string, number>();
    const dailyTrend: { key: string; label: string; count: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(startOfToday - i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase();
      dailyCounts.set(key, 0);
      dailyTrend.push({ key, label, count: 0 });
    }

    const uploadCountByPrompt = new Map<string, number>();
    for (const u of uploads) {
      uploadCountByPrompt.set(u.prompt_id, (uploadCountByPrompt.get(u.prompt_id) ?? 0) + 1);
      const ts = new Date(u.created_at).getTime();
      if (ts >= startOfToday) uploadsToday += 1;
      if (ts >= sevenDaysAgo) uploadsLast7Days += 1;
      const dayKey = new Date(u.created_at).toISOString().slice(0, 10);
      if (dailyCounts.has(dayKey)) {
        dailyCounts.set(dayKey, (dailyCounts.get(dayKey) ?? 0) + 1);
      }
    }

    for (const entry of dailyTrend) {
      entry.count = dailyCounts.get(entry.key) ?? 0;
    }

    const likesByUpload = new Map<string, number>();
    for (const l of likes) {
      likesByUpload.set(l.upload_id, (likesByUpload.get(l.upload_id) ?? 0) + 1);
    }

    const votesByUpload = new Map<string, number>();
    for (const v of votes) {
      votesByUpload.set(v.upload_id, (votesByUpload.get(v.upload_id) ?? 0) + 1);
    }

    const allUploads = uploads.map((u) => {
      const likeCount = likesByUpload.get(u.id) ?? 0;
      const voteCount = votesByUpload.get(u.id) ?? 0;
      return {
        id: u.id,
        promptId: u.prompt_id,
        caption: u.caption,
        author: u.author,
        location: u.location,
        image: u.image_url,
        likes: likeCount,
        dropVotes: voteCount,
        score: likeCount + voteCount,
        createdAt: u.created_at,
      };
    });

    const topUploads = [...allUploads]
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);

    const promptStats = prompts.map((p) => ({
      id: p.id,
      code: p.code,
      title: p.title,
      vibe: p.vibe,
      cadence: p.cadence || "daily",
      description: p.description,
      isFeatured: Boolean(p.is_featured),
      uploadCount: uploadCountByPrompt.get(p.id) ?? 0,
      createdAt: p.created_at,
    }));

    return NextResponse.json(
      {
        hasServiceKey,
        metrics: {
          totalUploads: uploads.length,
          uploadsToday,
          uploadsLast7Days,
          uniqueUsers: uniqueExplorers.size,
          totalLikes: likes.length,
          totalDropVotes: votes.length,
          totalUpvotes: likes.length + votes.length,
          totalPrompts: prompts.length,
          totalMerchRequests: merchRequests.length,
          queuedMerchRequests: merchRequests.filter((m) => m.status === "QUEUED").length,
        },
        dailyTrend,
        prompts: promptStats,
        topUploads,
        uploads: allUploads,
        merchRequests,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load admin stats" },
      { status: 500 }
    );
  }
}
