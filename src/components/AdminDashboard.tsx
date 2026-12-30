"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import type { PromptCadence, PromptVibe } from "@/types/journal";

interface AdminMetrics {
  totalUploads: number;
  uploadsToday: number;
  uploadsLast7Days: number;
  uniqueUsers: number;
  totalLikes: number;
  totalDropVotes: number;
  totalUpvotes: number;
  totalPrompts: number;
  totalMerchRequests: number;
  queuedMerchRequests: number;
}

interface DailyTrendPoint {
  key: string;
  label: string;
  count: number;
}

interface AdminPromptStat {
  id: string;
  code: string;
  title: string;
  vibe: PromptVibe;
  cadence: PromptCadence;
  description: string;
  isFeatured: boolean;
  uploadCount: number;
}

interface TopUploadStat {
  id: string;
  promptId: string;
  caption: string;
  author: string;
  location: string;
  image: string;
  likes: number;
  dropVotes: number;
  score: number;
}

interface AdminMerchRow {
  id: string;
  prompt_code: string;
  color_name: string;
  size: string;
  placement: string;
  stamp: string;
  requester_name: string;
  requester_email: string;
  status: string;
}

interface AdminStatsResponse {
  hasServiceKey: boolean;
  metrics: AdminMetrics;
  dailyTrend: DailyTrendPoint[];
  prompts: AdminPromptStat[];
  topUploads: TopUploadStat[];
  uploads: TopUploadStat[];
  merchRequests: AdminMerchRow[];
}

export function AdminDashboard() {
  const [password, setPassword] = useState("");
  const [savedPassword, setSavedPassword] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<AdminStatsResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // New prompt form state
  const [code, setCode] = useState("#07");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [cadence, setCadence] = useState<PromptCadence>("daily");
  const [vibe, setVibe] = useState<PromptVibe>("CHILL");
  const [isFeatured, setIsFeatured] = useState(false);
  const [submittingPrompt, setSubmittingPrompt] = useState(false);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  async function fetchStats(pass: string) {
    setLoading(true);
    setAuthError(null);
    try {
      const res = await fetch(`/api/admin/stats?t=${Date.now()}`, {
        cache: "no-store",
        headers: { "x-admin-password": pass },
      });
      const json = await res.json();
      if (!res.ok) {
        setAuthError(json.error || "Authentication failed");
        setSavedPassword(null);
        sessionStorage.removeItem("27n_admin_pw");
        return;
      }
      setData(json);
      setSavedPassword(pass);
      sessionStorage.setItem("27n_admin_pw", pass);
      const nextNum = (json.prompts?.length || 0) + 1;
      setCode(`#${String(nextNum).padStart(2, "0")}`);
    } catch {
      setAuthError("Could not reach admin API.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const existing = sessionStorage.getItem("27n_admin_pw");
    if (existing) {
      fetchStats(existing);
    }
  }, []);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    if (!password.trim()) return;
    await fetchStats(password.trim());
  }

  function handleLogout() {
    sessionStorage.removeItem("27n_admin_pw");
    setSavedPassword(null);
    setData(null);
    setPassword("");
  }

  async function handleCreatePrompt(e: FormEvent) {
    e.preventDefault();
    if (!savedPassword || !title.trim() || !description.trim() || submittingPrompt) return;
    setSubmittingPrompt(true);
    try {
      const res = await fetch("/api/admin/prompts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-password": savedPassword,
        },
        body: JSON.stringify({
          code,
          title,
          description,
          vibe,
          cadence,
          isFeatured,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Failed to create prompt");
        return;
      }
      setTitle("");
      setDescription("");
      setIsFeatured(false);
      showToast(`Added ${cadence.toUpperCase()} prompt ${code}!`);
      await fetchStats(savedPassword);
    } finally {
      setSubmittingPrompt(false);
    }
  }

  async function handleFeaturePrompt(id: string) {
    if (!savedPassword) return;
    const res = await fetch("/api/admin/prompts", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-admin-password": savedPassword,
      },
      body: JSON.stringify({ id, isFeatured: true }),
    });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error || "Could not update prompt");
      return;
    }
    showToast("Updated Prompt of the Day!");
    await fetchStats(savedPassword);
  }

  async function handleToggleCadence(prompt: AdminPromptStat) {
    if (!savedPassword) return;
    const nextCadence: PromptCadence = prompt.cadence === "daily" ? "weekly" : "daily";
    const res = await fetch("/api/admin/prompts", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-admin-password": savedPassword,
      },
      body: JSON.stringify({ id: prompt.id, cadence: nextCadence }),
    });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error || "Could not update cadence");
      return;
    }
    showToast(`${prompt.code} switched to ${nextCadence.toUpperCase()}`);
    await fetchStats(savedPassword);
  }

  async function handleDeletePrompt(prompt: AdminPromptStat) {
    if (!savedPassword) return;
    if (!window.confirm(`Delete ${prompt.code} "${prompt.title}"?`)) return;
    const res = await fetch(`/api/admin/prompts?id=${encodeURIComponent(prompt.id)}`, {
      method: "DELETE",
      headers: { "x-admin-password": savedPassword },
    });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error || "Could not delete prompt");
      return;
    }
    showToast(`Deleted ${prompt.code}`);
    await fetchStats(savedPassword);
  }

  async function handleDeleteUpload(upload: TopUploadStat) {
    if (!savedPassword) return;
    if (!window.confirm(`Delete post "${upload.caption}" by ${upload.author}?`)) return;
    const res = await fetch(`/api/admin/uploads?id=${encodeURIComponent(upload.id)}`, {
      method: "DELETE",
      headers: { "x-admin-password": savedPassword },
    });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error || "Could not delete post");
      return;
    }
    showToast("Deleted post from journal");
    await fetchStats(savedPassword);
  }

  async function handleMerchStatus(id: string, status: string) {
    if (!savedPassword) return;
    const res = await fetch("/api/admin/merch", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-admin-password": savedPassword,
      },
      body: JSON.stringify({ id, status }),
    });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error || "Could not update merch status");
      return;
    }
    showToast(`Merch request marked ${status}`);
    await fetchStats(savedPassword);
  }

  // Login Gate
  if (!savedPassword || !data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        <div className="pixel-box-lg w-full max-w-md p-6 sm:p-8 bg-white space-y-5">
          <div className="flex items-center justify-between border-b border-cobalt pb-3">
            <div className="flex items-center gap-2.5">
              <span className="font-pixel text-3xl text-cobalt leading-none">27 NEWTON</span>
              <span className="bg-ice border border-cobalt rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold">
                ADMIN
              </span>
            </div>
            <Link
              href="/"
              className="font-mono text-xs font-bold underline hover:opacity-75"
            >
              ← JOURNAL
            </Link>
          </div>

          <div>
            <h1 className="font-display text-2xl text-cobalt mb-1">Field HQ Login</h1>
            <p className="font-mono text-xs text-cobalt/75">
              Enter your admin passcode to manage daily/weekly prompts and view live metrics.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block font-mono text-xs font-bold mb-1.5">
                ADMIN PASSCODE
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter ADMIN_PASSWORD"
                className="w-full border-[1.5px] border-cobalt rounded-xl px-3 py-2.5 text-sm font-mono focus:outline-none focus:bg-ice"
              />
            </div>

            {authError && (
              <div className="p-3 border-[1.5px] border-cobalt rounded-xl bg-ice font-mono text-xs font-bold text-cobalt">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full pixel-btn bg-cobalt text-white font-mono text-xs font-bold py-3 hover:bg-white hover:text-cobalt disabled:opacity-50"
            >
              {loading ? "VERIFYING..." : "UNLOCK DASHBOARD →"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const maxDaily = Math.max(1, ...data.dailyTrend.map((d) => d.count));

  return (
    <div className="min-h-screen flex flex-col">
      {/* Admin Header */}
      <header className="sticky top-0 z-40 bg-white border-b-[1.5px] border-cobalt">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="font-pixel text-3xl text-cobalt leading-none">
              27 NEWTON
            </Link>
            <span className="bg-cobalt text-white rounded-full px-3 py-0.5 font-mono text-[10px] font-bold">
              ADMIN HQ
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="pixel-btn-sm bg-white text-cobalt font-mono text-xs font-bold px-3.5 py-1.5 hover:bg-ice"
            >
              ← VIEW SITE
            </Link>
            <button
              type="button"
              onClick={() => fetchStats(savedPassword)}
              disabled={loading}
              className="pixel-btn-sm bg-ice text-cobalt font-mono text-xs font-bold px-3.5 py-1.5 hover:bg-cobalt hover:text-white"
            >
              {loading ? "..." : "REFRESH"}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="pixel-btn-sm bg-white text-cobalt font-mono text-xs font-bold px-3.5 py-1.5 hover:bg-cobalt hover:text-white"
            >
              LOGOUT
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-8">
        {!data.hasServiceKey && (
          <div className="pixel-box bg-ice p-4 font-mono text-xs text-cobalt">
            <strong>READ-ONLY MODE:</strong> Add <code>SUPABASE_SERVICE_ROLE_KEY</code> to{" "}
            <code>.env.local</code> / Vercel Environment Variables (server-only) to create,
            feature, or delete prompts and update merch statuses.
          </div>
        )}

        {/* Top Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="pixel-box p-5 bg-white">
            <div className="font-mono text-[10px] font-bold text-cobalt/70 mb-1">
              TOTAL UPLOADS
            </div>
            <div className="font-display text-4xl text-cobalt mb-2">
              {data.metrics.totalUploads}
            </div>
            <div className="font-mono text-[11px] text-cobalt/80">
              +{data.metrics.uploadsToday} today • +{data.metrics.uploadsLast7Days} last 7d
            </div>
          </div>

          <div className="pixel-box p-5 bg-ice">
            <div className="font-mono text-[10px] font-bold text-cobalt/70 mb-1">
              UNIQUE USERS
            </div>
            <div className="font-display text-4xl text-cobalt mb-2">
              {data.metrics.uniqueUsers}
            </div>
            <div className="font-mono text-[11px] text-cobalt/80">
              Distinct active explorers
            </div>
          </div>

          <div className="pixel-box p-5 bg-white">
            <div className="font-mono text-[10px] font-bold text-cobalt/70 mb-1">
              UPVOTES &amp; LIKES
            </div>
            <div className="font-display text-4xl text-cobalt mb-2">
              {data.metrics.totalUpvotes}
            </div>
            <div className="font-mono text-[11px] text-cobalt/80">
              ★ {data.metrics.totalLikes} likes • ▲ {data.metrics.totalDropVotes} drop votes
            </div>
          </div>

          <div className="pixel-box p-5 bg-ice">
            <div className="font-mono text-[10px] font-bold text-cobalt/70 mb-1">
              MERCH REQUESTS
            </div>
            <div className="font-display text-4xl text-cobalt mb-2">
              {data.metrics.totalMerchRequests}
            </div>
            <div className="font-mono text-[11px] text-cobalt/80">
              {data.metrics.queuedMerchRequests} queued for print
            </div>
          </div>
        </div>

        {/* 7-Day Activity + Add Prompt Form */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: 7-Day Activity Chart + Top Contenders */}
          <div className="lg:col-span-5 space-y-6">
            <div className="pixel-box p-5 bg-white">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-xl text-cobalt">7-Day Upload Pulse</h2>
                <span className="bg-ice border border-cobalt rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold">
                  {data.metrics.uploadsLast7Days} THIS WEEK
                </span>
              </div>
              <div className="grid grid-cols-7 gap-2 items-end h-36 pt-4 border-b border-cobalt pb-2">
                {data.dailyTrend.map((day) => {
                  const pct = Math.max(8, Math.round((day.count / maxDaily) * 100));
                  return (
                    <div
                      key={day.key}
                      className="flex flex-col items-center justify-end h-full gap-1.5"
                    >
                      <span className="font-mono text-[10px] font-bold text-cobalt">
                        {day.count}
                      </span>
                      <div
                        className="w-full bg-cobalt rounded-t-md transition-all"
                        style={{ height: `${pct}%` }}
                        title={`${day.key}: ${day.count} uploads`}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="grid grid-cols-7 gap-2 pt-2 text-center">
                {data.dailyTrend.map((day) => (
                  <span key={day.key} className="font-mono text-[10px] text-cobalt/75">
                    {day.label}
                  </span>
                ))}
              </div>
            </div>

            {/* Top Uploads */}
            <div className="pixel-box p-5 bg-ice">
              <h2 className="font-display text-xl text-cobalt mb-3">
                Top Upvoted Specimens
              </h2>
              <div className="space-y-2.5">
                {data.topUploads.length === 0 ? (
                  <p className="font-mono text-xs text-cobalt/70">No uploads yet.</p>
                ) : (
                  data.topUploads.map((u) => (
                    <div
                      key={u.id}
                      className="pixel-box p-2.5 bg-white flex items-center gap-3"
                    >
                      <img
                        src={u.image}
                        alt={u.caption}
                        className="w-12 h-12 rounded-lg border border-cobalt object-cover shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="font-mono text-xs font-bold text-cobalt truncate">
                          {u.caption}
                        </div>
                        <div className="font-mono text-[10px] text-cobalt/75 truncate">
                          {u.author} • {u.location}
                        </div>
                      </div>
                      <div className="font-mono text-[10px] font-bold text-right shrink-0">
                        <div>★ {u.likes}</div>
                        <div>▲ {u.dropVotes}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Right: Add Daily / Weekly Prompt */}
          <div className="lg:col-span-7 pixel-box-lg p-6 bg-white">
            <div className="flex items-center justify-between border-b border-cobalt pb-3 mb-4">
              <h2 className="font-display text-2xl text-cobalt">
                Publish New Prompt
              </h2>
              <span className="bg-ice border border-cobalt rounded-full px-3 py-0.5 font-mono text-[10px] font-bold">
                DAILY OR WEEKLY
              </span>
            </div>

            <form onSubmit={handleCreatePrompt} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-mono text-[11px] font-bold mb-1">
                    PROMPT CODE
                  </label>
                  <input
                    type="text"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="#07"
                    className="w-full border-[1.5px] border-cobalt rounded-xl px-3 py-2 text-sm font-mono focus:outline-none focus:bg-ice"
                  />
                </div>

                <div>
                  <label className="block font-mono text-[11px] font-bold mb-1">
                    CADENCE
                  </label>
                  <div className="flex gap-2">
                    {(["daily", "weekly"] as PromptCadence[]).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCadence(c)}
                        className={`pixel-btn-sm flex-1 py-2 font-mono text-xs font-bold uppercase ${
                          cadence === c
                            ? "bg-cobalt text-white"
                            : "bg-white text-cobalt hover:bg-ice"
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block font-mono text-[11px] font-bold mb-1">VIBE</label>
                  <div className="flex gap-1.5">
                    {(["EASY", "CHILL", "RARE"] as PromptVibe[]).map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setVibe(v)}
                        className={`pixel-btn-sm flex-1 py-2 font-mono text-[10px] font-bold ${
                          vibe === v
                            ? "bg-cobalt text-white"
                            : "bg-white text-cobalt hover:bg-ice"
                        }`}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-mono text-[11px] font-bold mb-1">
                  PROMPT TITLE
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. A mushroom growing on old bark"
                  className="w-full border-[1.5px] border-cobalt rounded-xl px-3 py-2 text-sm font-mono focus:outline-none focus:bg-ice"
                />
              </div>

              <div>
                <label className="block font-mono text-[11px] font-bold mb-1">
                  FIELD NOTE / DESCRIPTION
                </label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Where to look and what makes a fun shot..."
                  className="w-full border-[1.5px] border-cobalt rounded-xl px-3 py-2 text-sm font-mono focus:outline-none focus:bg-ice"
                />
              </div>

              <label className="flex items-center gap-3 p-3 border-[1.5px] border-cobalt rounded-2xl bg-ice cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="pixel-check"
                />
                <span className="font-mono text-xs font-bold">
                  ★ SET AS FEATURED PROMPT OF THE DAY
                </span>
              </label>

              <button
                type="submit"
                disabled={submittingPrompt || !data.hasServiceKey}
                className="w-full pixel-btn bg-cobalt text-white font-mono text-xs font-bold py-3 hover:bg-white hover:text-cobalt disabled:opacity-50"
              >
                {submittingPrompt ? "PUBLISHING..." : "+ PUBLISH PROMPT"}
              </button>
            </form>
          </div>
        </div>

        {/* Prompts Management List */}
        <div className="pixel-box-lg p-5 sm:p-6 bg-white">
          <div className="flex items-center justify-between border-b border-cobalt pb-3 mb-4">
            <h2 className="font-display text-2xl text-cobalt">
              Active Prompts ({data.prompts.length})
            </h2>
          </div>

          <div className="space-y-3">
            {data.prompts.map((p) => (
              <div
                key={p.id}
                className="pixel-box p-4 bg-white flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="font-mono text-xs font-bold text-cobalt/75">
                      {p.code}
                    </span>
                    <span className="bg-ice border border-cobalt rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase">
                      {p.cadence}
                    </span>
                    <span className="bg-white border border-cobalt rounded-full px-2 py-0.5 font-mono text-[10px] font-bold">
                      {p.vibe}
                    </span>
                    {p.isFeatured && (
                      <span className="bg-cobalt text-white rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold">
                        ★ FEATURED POTD
                      </span>
                    )}
                  </div>
                  <div className="font-display text-lg text-cobalt">{p.title}</div>
                  <div className="font-mono text-xs text-cobalt/75">{p.description}</div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <span className="bg-ice border border-cobalt rounded-full px-3 py-1 font-mono text-xs font-bold">
                    {p.uploadCount} uploads
                  </span>
                  <button
                    type="button"
                    disabled={!data.hasServiceKey}
                    onClick={() => handleToggleCadence(p)}
                    className="pixel-btn-sm bg-white text-cobalt font-mono text-[10px] font-bold px-2.5 py-1.5 hover:bg-ice disabled:opacity-40"
                  >
                    SWITCH TO {p.cadence === "daily" ? "WEEKLY" : "DAILY"}
                  </button>
                  {!p.isFeatured && (
                    <button
                      type="button"
                      disabled={!data.hasServiceKey}
                      onClick={() => handleFeaturePrompt(p.id)}
                      className="pixel-btn-sm bg-cobalt text-white font-mono text-[10px] font-bold px-2.5 py-1.5 hover:bg-white hover:text-cobalt disabled:opacity-40"
                    >
                      SET POTD
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!data.hasServiceKey}
                    onClick={() => handleDeletePrompt(p)}
                    className="pixel-btn-sm bg-white text-cobalt font-mono text-[10px] font-bold px-2.5 py-1.5 hover:bg-cobalt hover:text-white disabled:opacity-40"
                  >
                    DELETE
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Community Posts Moderation */}
        <div className="pixel-box-lg p-5 sm:p-6 bg-white">
          <div className="flex items-center justify-between border-b border-cobalt pb-3 mb-4">
            <h2 className="font-display text-2xl text-cobalt">
              Community Posts ({data.uploads?.length ?? 0})
            </h2>
            <span className="font-mono text-[11px] text-cobalt/75">
              Remove irrelevant or off-topic posts
            </span>
          </div>

          {!data.uploads || data.uploads.length === 0 ? (
            <p className="font-mono text-xs text-cobalt/75">No community posts yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {data.uploads.map((u) => (
                <div
                  key={u.id}
                  className="pixel-box p-3 bg-white flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <img
                      src={u.image}
                      alt={u.caption}
                      className="w-16 h-16 rounded-xl border-[1.5px] border-cobalt object-cover shrink-0 bg-ice"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-display text-base text-cobalt leading-snug line-clamp-2">
                        {u.caption}
                      </div>
                      <div className="font-mono text-[11px] text-cobalt/75 truncate mt-0.5">
                        {u.author} • {u.location || "Outdoors"}
                      </div>
                      <div className="font-mono text-[10px] text-cobalt/70 mt-1">
                        ★ {u.likes} • ▲ {u.dropVotes}
                      </div>
                    </div>
                  </div>
                  <div className="flex justify-end border-t border-cobalt/30 border-dashed pt-2">
                    <button
                      type="button"
                      onClick={() => handleDeleteUpload(u)}
                      className="pixel-btn-sm bg-white text-cobalt font-mono text-[10px] font-bold px-3 py-1 hover:bg-cobalt hover:text-white"
                    >
                      DELETE POST
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Merch Requests Queue */}
        <div className="pixel-box-ice p-5 sm:p-6">
          <div className="flex items-center justify-between border-b border-cobalt pb-3 mb-4">
            <h2 className="font-display text-2xl text-cobalt">
              Merch Requests ({data.merchRequests.length})
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data.merchRequests.length === 0 ? (
              <p className="font-mono text-xs text-cobalt/75">No merch requests yet.</p>
            ) : (
              data.merchRequests.map((req) => (
                <div
                  key={req.id}
                  className="pixel-box p-3.5 bg-white flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-bold text-cobalt truncate">
                      {req.prompt_code} • {req.color_name} • {req.size} • {req.placement}
                    </div>
                    <div className="font-mono text-[11px] text-cobalt/75 truncate">
                      {req.requester_name}
                      {req.requester_email ? ` (${req.requester_email})` : ""}
                      {req.stamp ? ` • ${req.stamp}` : ""}
                    </div>
                  </div>

                  <select
                    value={req.status}
                    disabled={!data.hasServiceKey}
                    onChange={(e) => handleMerchStatus(req.id, e.target.value)}
                    className="border-[1.5px] border-cobalt rounded-full bg-ice px-2.5 py-1 font-mono text-[10px] font-bold focus:outline-none disabled:opacity-60"
                  >
                    <option value="QUEUED">QUEUED</option>
                    <option value="PRINTING">PRINTING</option>
                    <option value="SHIPPED">SHIPPED</option>
                  </select>
                </div>
              ))
            )}
          </div>
        </div>
      </main>

      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] pixel-box bg-ice text-cobalt px-5 py-3 font-mono text-xs font-bold">
          {toast}
        </div>
      )}
    </div>
  );
}
