"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Header } from "@/components/Header";
import { MerchTab } from "@/components/MerchTab";
import { ProfileTab } from "@/components/ProfileTab";
import { PromptsTab } from "@/components/PromptsTab";
import { UploadModal } from "@/components/UploadModal";
import { UploadsTab } from "@/components/UploadsTab";
import {
  INITIAL_MERCH_REQUESTS,
  INITIAL_UPLOADS,
  PROMPTS,
} from "@/lib/constants";
import { downloadStoryCardPng } from "@/lib/image-utils";
import {
  claimAnonymousProgress,
  deleteUpload,
  fetchJournalData,
  getExplorerId,
  getSupabaseClient,
  persistDropVoteToggle,
  persistLikeToggle,
  persistMerchRequest,
  persistUpload,
  setActiveAuthUserId,
  signOutUser,
  syncXpToProfile,
  toAuthUserSummary,
  updateUpload,
  uploadPhotoToStorage,
  upsertExplorerProfile,
} from "@/lib/supabase";
import type {
  AuthUserSummary,
  ExplorerProfile,
  MerchRequest,
  PromptItem,
  TabName,
  TeeColorName,
  TeeSize,
  TimeOfDay,
  UploadItem,
  WeatherMood,
} from "@/types/journal";

interface ConfettiPiece {
  id: number;
  left: number;
  top: number;
  tx: string;
  ty: string;
}

export function JournalApp() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabName>("prompts");
  const [prompts, setPrompts] = useState<PromptItem[]>(PROMPTS);
  const [uploads, setUploads] = useState<UploadItem[]>(INITIAL_UPLOADS);
  const [merchRequests, setMerchRequests] = useState<MerchRequest[]>(INITIAL_MERCH_REQUESTS);
  const [profilesById, setProfilesById] = useState<Record<string, ExplorerProfile>>({});
  const [myProfile, setMyProfile] = useState<ExplorerProfile | null>(null);
  const [authUser, setAuthUser] = useState<AuthUserSummary | null>(null);
  const [xp, setXp] = useState<number>(40);

  const [uploadFilter, setUploadFilter] = useState<string>("all");
  const [uploadScope, setUploadScope] = useState<"all" | "mine">("all");
  const [selectedMerchPhotoId, setSelectedMerchPhotoId] = useState<string>("u2");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalPromptId, setModalPromptId] = useState("p01");
  const [editingUpload, setEditingUpload] = useState<UploadItem | null>(null);
  const [deletingUpload, setDeletingUpload] = useState<UploadItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [viewedExplorerTarget, setViewedExplorerTarget] = useState<string | null>(null);
  const [profileInitialEdit, setProfileInitialEdit] = useState(false);
  const [pendingUploadPromptId, setPendingUploadPromptId] = useState<string | null>(null);

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [showFlash, setShowFlash] = useState(false);
  const [confetti, setConfetti] = useState<ConfettiPiece[]>([]);

  useEffect(() => {
    let mounted = true;
    const supabase = getSupabaseClient();

    async function loadForUser(userId: string | null) {
      if (userId) {
        await claimAnonymousProgress(userId);
      }
      const data = await fetchJournalData(userId);
      if (!mounted) return;
      setPrompts(data.prompts);
      setUploads(data.uploads);
      setMerchRequests(data.merchRequests);
      setProfilesById(data.profilesById);
      setMyProfile(data.myProfile);
      setXp(data.xp);
      if (data.uploads.length > 0) {
        setSelectedMerchPhotoId(data.uploads[0].id);
      }

      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        const uploadPrompt = params.get("upload");
        if (uploadPrompt && data.myProfile) {
          setModalPromptId(uploadPrompt);
          setIsModalOpen(true);
          router.replace("/");
        }
      }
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
  }, []);

  function saveLocalSnapshot(
    nextUploads: UploadItem[],
    nextMerch: MerchRequest[],
    nextXp: number
  ) {
    try {
      localStorage.setItem("27n_uploads", JSON.stringify(nextUploads));
      localStorage.setItem("27n_merch", JSON.stringify(nextMerch));
      localStorage.setItem("27n_xp", String(nextXp));
    } catch {
      // Ignore storage quota errors
    }
  }

  function showToast(msg: string) {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMsg(null);
    }, 2800);
  }

  function switchTab(tab: TabName) {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function triggerCaptureCelebration() {
    setShowFlash(true);
    setTimeout(() => setShowFlash(false), 450);

    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    const pieces: ConfettiPiece[] = Array.from({ length: 14 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 14;
      const dist = 70 + Math.random() * 140;
      return {
        id: Date.now() + i,
        left: cx,
        top: cy,
        tx: `${Math.cos(angle) * dist}px`,
        ty: `${Math.sin(angle) * dist}px`,
      };
    });
    setConfetti(pieces);
    setTimeout(() => setConfetti([]), 780);
  }

  function openUploadModal(promptId: string) {
    if (!myProfile) {
      setPendingUploadPromptId(promptId);
      setViewedExplorerTarget(null);
      setProfileInitialEdit(true);
      switchTab("profile");
      showToast("Pick an emoji & handle first so others know who spotted it!");
      return;
    }
    setEditingUpload(null);
    setModalPromptId(promptId);
    setIsModalOpen(true);
  }

  function handleStartEditUpload(upload: UploadItem) {
    if (!upload.mine) return;
    setEditingUpload(upload);
    setModalPromptId(upload.promptId);
    setIsModalOpen(true);
  }

  function handleRequestDeleteUpload(upload: UploadItem) {
    if (!upload.mine) return;
    setDeletingUpload(upload);
  }

  async function handleConfirmDeleteUpload() {
    if (!deletingUpload || isDeleting) return;
    setIsDeleting(true);
    try {
      const target = deletingUpload;
      const nextUploads = uploads.filter((u) => u.id !== target.id);
      setUploads(nextUploads);
      if (selectedMerchPhotoId === target.id) {
        setSelectedMerchPhotoId(nextUploads[0]?.id ?? "");
      }
      saveLocalSnapshot(nextUploads, merchRequests, xp);

      const res = await deleteUpload(target.id, target.image);
      setDeletingUpload(null);
      if (!res.ok) {
        showToast(`Removed locally only: ${res.error}`);
      } else {
        showToast("Post deleted from your journal.");
      }
    } finally {
      setIsDeleting(false);
    }
  }

  function handleOpenOwnProfile() {
    setPendingUploadPromptId(null);
    setViewedExplorerTarget(null);
    setProfileInitialEdit(!myProfile);
    switchTab("profile");
  }

  function handleOpenExplorerProfile(upload: UploadItem) {
    setPendingUploadPromptId(null);
    setViewedExplorerTarget(upload.explorerId || upload.author);
    setProfileInitialEdit(false);
    switchTab("profile");
  }

  async function handleSaveProfile(input: {
    handle: string;
    displayName: string;
    avatarEmoji: string;
    bio: string;
  }): Promise<{ ok: boolean; error?: string }> {
    const res = await upsertExplorerProfile({ ...input, xp });
    if (!res.ok || !res.profile) {
      return { ok: false, error: res.error || "Could not save profile." };
    }

    const savedProfile = res.profile;
    setMyProfile(savedProfile);
    setProfilesById((prev) => ({
      ...prev,
      [savedProfile.explorerId]: savedProfile,
    }));

    setUploads((prev) => {
      const updated = prev.map((u) =>
        u.mine
          ? {
              ...u,
              author: savedProfile.handle,
              authorAvatar: savedProfile.avatarEmoji,
              explorerId: savedProfile.explorerId,
            }
          : u
      );
      saveLocalSnapshot(updated, merchRequests, xp);
      return updated;
    });

    setProfileInitialEdit(false);
    showToast(`Profile saved as ${savedProfile.avatarEmoji} ${savedProfile.handle}`);

    if (pendingUploadPromptId) {
      const nextPrompt = pendingUploadPromptId;
      setPendingUploadPromptId(null);
      setModalPromptId(nextPrompt);
      setIsModalOpen(true);
    }

    return { ok: true };
  }

  async function handleSignOut() {
    await signOutUser();
    setAuthUser(null);
    const data = await fetchJournalData(null);
    setPrompts(data.prompts);
    setUploads(data.uploads);
    setMerchRequests(data.merchRequests);
    setProfilesById(data.profilesById);
    setMyProfile(data.myProfile);
    setXp(data.xp);
    setViewedExplorerTarget(null);
    setProfileInitialEdit(!data.myProfile);
    showToast("Signed out. Switched to local guest explorer.");
  }

  function handleShufflePrompt() {
    const pick = prompts[Math.floor(Math.random() * prompts.length)];
    showToast(`Shuffle pick ${pick.code}: "${pick.title}"`);
    openUploadModal(pick.id);
  }

  function handleFilterByPrompt(promptId: string) {
    setUploadFilter(promptId);
    switchTab("uploads");
  }

  async function handleUploadSubmit(payload: {
    promptId: string;
    caption: string;
    location: string;
    timeTag: TimeOfDay;
    weatherTag: WeatherMood;
    requestMerch: boolean;
    imageDataUrl: string;
    imageBlob: Blob | null;
  }) {
    if (editingUpload) {
      let finalImageUrl = payload.imageDataUrl;
      if (payload.imageBlob) {
        const uploadedUrl = await uploadPhotoToStorage(payload.imageBlob, editingUpload.id);
        if (uploadedUrl) {
          finalImageUrl = uploadedUrl;
        }
      }

      const updatedUpload: UploadItem = {
        ...editingUpload,
        promptId: payload.promptId,
        caption: payload.caption,
        location: payload.location,
        timeTag: payload.timeTag,
        weatherTag: payload.weatherTag,
        image: finalImageUrl,
      };

      const nextUploads = uploads.map((u) =>
        u.id === updatedUpload.id ? updatedUpload : u
      );
      setUploads(nextUploads);
      saveLocalSnapshot(nextUploads, merchRequests, xp);

      const updateResult = await updateUpload(updatedUpload);
      setIsModalOpen(false);
      setEditingUpload(null);

      if (!updateResult.ok) {
        showToast(`Updated locally only: ${updateResult.error}`);
      } else {
        showToast("Post updated!");
      }
      return;
    }

    const uploadId = "u_" + Date.now();
    const prompt = prompts.find((p) => p.id === payload.promptId) || prompts[0];

    let finalImageUrl = payload.imageDataUrl;
    if (payload.imageBlob) {
      const uploadedUrl = await uploadPhotoToStorage(payload.imageBlob, uploadId);
      if (uploadedUrl) {
        finalImageUrl = uploadedUrl;
      }
    }

    const explorerId = getExplorerId();
    const newUpload: UploadItem = {
      id: uploadId,
      promptId: payload.promptId,
      caption: payload.caption,
      location: payload.location,
      timeTag: payload.timeTag,
      weatherTag: payload.weatherTag,
      author: myProfile?.handle || "@you",
      authorAvatar: myProfile?.avatarEmoji || "🌿",
      explorerId,
      time: "Just now",
      likes: 1,
      liked: true,
      dropVotes: 0,
      dropVoted: false,
      mine: true,
      image: finalImageUrl,
      createdAt: new Date().toISOString(),
    };

    const nextUploads = [newUpload, ...uploads];
    const nextXp = xp + 10;
    let nextMerch = merchRequests;

    const saveResult = await persistUpload(newUpload);
    if (saveResult.ok) {
      await persistLikeToggle(newUpload.id, true);
    }

    if (payload.requestMerch) {
      const newReq: MerchRequest = {
        id: "mr_" + Date.now(),
        photoId: newUpload.id,
        promptCode: prompt.code,
        colorName: "White",
        size: "M",
        placement: "FRONT",
        name: "You",
        status: "QUEUED",
      };
      nextMerch = [newReq, ...merchRequests];
      await persistMerchRequest(newReq, "You", "");
    }

    setUploads(nextUploads);
    setMerchRequests(nextMerch);
    setXp(nextXp);
    saveLocalSnapshot(nextUploads, nextMerch, nextXp);
    await syncXpToProfile(nextXp);

    setIsModalOpen(false);
    triggerCaptureCelebration();
    setUploadFilter("all");
    switchTab("uploads");
    if (!saveResult.ok) {
      showToast(`Saved locally only: ${saveResult.error}`);
    } else {
      showToast(
        payload.requestMerch
          ? "Saved + Tee requested! Grass touched +10 XP"
          : "Photo logged! Grass touched +10 XP"
      );
    }
  }

  async function handleToggleLike(uploadId: string) {
    let newLikedState = false;
    const nextUploads = uploads.map((u) => {
      if (u.id !== uploadId) return u;
      newLikedState = !u.liked;
      return {
        ...u,
        liked: newLikedState,
        likes: Math.max(0, u.likes + (newLikedState ? 1 : -1)),
      };
    });
    setUploads(nextUploads);
    saveLocalSnapshot(nextUploads, merchRequests, xp);
    await persistLikeToggle(uploadId, newLikedState);
  }

  async function handleToggleDropVote(uploadId: string) {
    let newVotedState = false;
    const nextUploads = uploads.map((u) => {
      if (u.id !== uploadId) return u;
      newVotedState = !u.dropVoted;
      return {
        ...u,
        dropVoted: newVotedState,
        dropVotes: Math.max(0, (u.dropVotes || 0) + (newVotedState ? 1 : -1)),
      };
    });
    setUploads(nextUploads);
    saveLocalSnapshot(nextUploads, merchRequests, xp);
    await persistDropVoteToggle(uploadId, newVotedState);
    showToast(
      newVotedState
        ? "Upvoted for the Monthly Community Drop!"
        : "Removed drop upvote."
    );
  }

  async function handleDownloadStoryCard(upload: UploadItem) {
    const prompt = prompts.find((p) => p.id === upload.promptId) || prompts[0];
    try {
      await downloadStoryCardPng(upload, prompt);
      showToast("Story Card downloaded!");
    } catch {
      showToast("Could not export Story Card for this image.");
    }
  }

  function handleSendToMerch(uploadId: string) {
    setSelectedMerchPhotoId(uploadId);
    switchTab("merch");
    showToast("Loaded photo into the Custom Tee Studio!");
  }

  async function handleSubmitMerchRequest(payload: {
    upload: UploadItem;
    promptCode: string;
    colorName: TeeColorName;
    size: TeeSize;
    placement: "FRONT" | "BIG BACK";
    stamp: string;
    name: string;
    email: string;
  }) {
    const newReq: MerchRequest = {
      id: "mr_" + Date.now(),
      photoId: payload.upload.id,
      promptCode: payload.promptCode,
      colorName: payload.colorName,
      size: payload.size,
      placement: payload.placement,
      stamp: payload.stamp,
      name: payload.email ? `${payload.name} (${payload.email})` : payload.name,
      status: "QUEUED",
    };

    const nextMerch = [newReq, ...merchRequests];
    setMerchRequests(nextMerch);
    saveLocalSnapshot(uploads, nextMerch, xp);
    await persistMerchRequest(newReq, payload.name, payload.email);
    showToast(`Custom ${payload.colorName} Tee (${payload.size}) requested!`);
  }

  return (
    <>
      <Header
        activeTab={activeTab}
        uploadCount={uploads.length}
        myProfile={myProfile}
        authUser={authUser}
        onSwitchTab={switchTab}
        onOpenProfileTab={handleOpenOwnProfile}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10">
        {activeTab === "prompts" && (
          <PromptsTab
            prompts={prompts}
            uploads={uploads}
            xp={xp}
            onOpenUploadModal={openUploadModal}
            onShufflePrompt={handleShufflePrompt}
            onViewGallery={() => switchTab("uploads")}
            onFilterByPrompt={handleFilterByPrompt}
          />
        )}

        {activeTab === "uploads" && (
          <UploadsTab
            prompts={prompts}
            uploads={uploads}
            profilesById={profilesById}
            uploadFilter={uploadFilter}
            uploadScope={uploadScope}
            onSetFilter={setUploadFilter}
            onSetScope={setUploadScope}
            onToggleLike={handleToggleLike}
            onToggleDropVote={handleToggleDropVote}
            onDownloadStoryCard={handleDownloadStoryCard}
            onSendToMerch={handleSendToMerch}
            onOpenUploadModal={openUploadModal}
            onOpenExplorerProfile={handleOpenExplorerProfile}
          />
        )}

        {activeTab === "merch" && (
          <MerchTab
            prompts={prompts}
            uploads={uploads}
            merchRequests={merchRequests}
            selectedPhotoId={selectedMerchPhotoId}
            onSelectPhotoId={setSelectedMerchPhotoId}
            onSubmitMerchRequest={handleSubmitMerchRequest}
            onNotifyToast={showToast}
          />
        )}

        {activeTab === "profile" && (
          <ProfileTab
            myProfile={myProfile}
            viewedExplorerTarget={viewedExplorerTarget}
            profilesById={profilesById}
            uploads={uploads}
            merchRequests={merchRequests}
            xp={xp}
            authUser={authUser}
            initialEditMode={profileInitialEdit}
            onSaveProfile={handleSaveProfile}
            onSignOut={handleSignOut}
            onBackToOwnProfile={handleOpenOwnProfile}
            onOpenPrompts={() => switchTab("prompts")}
            onEditUpload={handleStartEditUpload}
            onDeleteUpload={handleRequestDeleteUpload}
          />
        )}
      </main>

      <footer className="border-t-[1.5px] border-cobalt bg-white mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <span className="font-pixel font-bold text-base">27 NEWTON</span>
            <span className="bg-ice border border-cobalt rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold">
              EST. 2026
            </span>
          </div>
          <div className="text-center sm:text-right font-mono text-cobalt/80">
            Made for curious walkers, cloud-watchers &amp; puddle-jumpers.
          </div>
        </div>
      </footer>

      <UploadModal
        isOpen={isModalOpen}
        initialPromptId={modalPromptId}
        editingUpload={editingUpload}
        prompts={prompts}
        onClose={() => {
          setIsModalOpen(false);
          setEditingUpload(null);
        }}
        onSubmit={handleUploadSubmit}
      />

      {deletingUpload && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Delete Post"
        >
          <div className="pixel-box-lg w-full max-w-sm p-5 sm:p-6 bg-white space-y-4">
            <div className="flex items-center justify-between border-b border-cobalt pb-3">
              <h2 className="font-display text-xl text-cobalt">Delete Post?</h2>
              <button
                type="button"
                onClick={() => setDeletingUpload(null)}
                disabled={isDeleting}
                className="pixel-btn-sm w-8 h-8 bg-white hover:bg-cobalt hover:text-white font-mono text-xs font-bold"
              >
                X
              </button>
            </div>
            <p className="font-mono text-xs text-cobalt/85 leading-relaxed">
              Remove <span className="font-bold">&ldquo;{deletingUpload.caption}&rdquo;</span> from
              your photo journal? This cannot be undone.
            </p>
            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setDeletingUpload(null)}
                disabled={isDeleting}
                className="pixel-btn flex-1 bg-white text-cobalt font-mono text-xs font-bold py-2.5 hover:bg-ice"
              >
                CANCEL
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteUpload}
                disabled={isDeleting}
                className="pixel-btn flex-1 bg-cobalt text-white font-mono text-xs font-bold py-2.5 hover:bg-white hover:text-cobalt disabled:opacity-50"
              >
                {isDeleting ? "DELETING..." : "DELETE POST"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] pixel-box bg-ice text-cobalt px-5 py-3 font-mono text-xs sm:text-sm font-bold flex items-center gap-2 max-w-[92vw]">
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Camera Shutter Flash */}
      {showFlash && <div className="shutter-flash" />}

      {/* Pixel-Square Confetti */}
      {confetti.map((piece) => (
        <div
          key={piece.id}
          className="confetti-pixel"
          style={
            {
              left: `${piece.left}px`,
              top: `${piece.top}px`,
              "--tx": piece.tx,
              "--ty": piece.ty,
            } as React.CSSProperties
          }
        />
      ))}
    </>
  );
}
