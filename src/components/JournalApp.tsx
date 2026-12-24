"use client";

import { useEffect, useRef, useState } from "react";
import { Header } from "@/components/Header";
import { MerchTab } from "@/components/MerchTab";
import { ProfileModal } from "@/components/ProfileModal";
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
  fetchJournalData,
  getExplorerId,
  persistDropVoteToggle,
  persistLikeToggle,
  persistMerchRequest,
  persistUpload,
  uploadPhotoToStorage,
  upsertExplorerProfile,
} from "@/lib/supabase";
import type {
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
  const [activeTab, setActiveTab] = useState<TabName>("prompts");
  const [prompts, setPrompts] = useState<PromptItem[]>(PROMPTS);
  const [uploads, setUploads] = useState<UploadItem[]>(INITIAL_UPLOADS);
  const [merchRequests, setMerchRequests] = useState<MerchRequest[]>(INITIAL_MERCH_REQUESTS);
  const [profilesById, setProfilesById] = useState<Record<string, ExplorerProfile>>({});
  const [myProfile, setMyProfile] = useState<ExplorerProfile | null>(null);
  const [xp, setXp] = useState<number>(40);

  const [uploadFilter, setUploadFilter] = useState<string>("all");
  const [uploadScope, setUploadScope] = useState<"all" | "mine">("all");
  const [selectedMerchPhotoId, setSelectedMerchPhotoId] = useState<string>("u2");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalPromptId, setModalPromptId] = useState("p01");

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [profileModalMode, setProfileModalMode] = useState<"edit" | "view">("edit");
  const [viewedProfile, setViewedProfile] = useState<ExplorerProfile | null>(null);
  const [pendingUploadPromptId, setPendingUploadPromptId] = useState<string | null>(null);

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [showFlash, setShowFlash] = useState(false);
  const [confetti, setConfetti] = useState<ConfettiPiece[]>([]);

  useEffect(() => {
    let mounted = true;
    fetchJournalData().then((data) => {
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
    });
    return () => {
      mounted = false;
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
      setViewedProfile(null);
      setProfileModalMode("edit");
      setIsProfileModalOpen(true);
      showToast("Pick an emoji & handle first so others know who spotted it!");
      return;
    }
    setModalPromptId(promptId);
    setIsModalOpen(true);
  }

  function handleOpenOwnProfile() {
    setPendingUploadPromptId(null);
    if (myProfile) {
      setViewedProfile(myProfile);
      setProfileModalMode("view");
    } else {
      setViewedProfile(null);
      setProfileModalMode("edit");
    }
    setIsProfileModalOpen(true);
  }

  function handleOpenExplorerProfile(upload: UploadItem) {
    setPendingUploadPromptId(null);
    const existing = upload.explorerId ? profilesById[upload.explorerId] : undefined;
    const fallbackProfile: ExplorerProfile = existing || {
      explorerId: upload.explorerId || upload.author,
      handle: upload.author,
      displayName: upload.author.replace(/^@/, ""),
      avatarEmoji: upload.authorAvatar || "🌿",
      bio: "",
    };
    setViewedProfile(fallbackProfile);
    setProfileModalMode("view");
    setIsProfileModalOpen(true);
  }

  async function handleSaveProfile(input: {
    handle: string;
    displayName: string;
    avatarEmoji: string;
    bio: string;
  }): Promise<{ ok: boolean; error?: string }> {
    const res = await upsertExplorerProfile(input);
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

    setIsProfileModalOpen(false);
    showToast(`Profile saved as ${savedProfile.avatarEmoji} ${savedProfile.handle}`);

    if (pendingUploadPromptId) {
      const nextPrompt = pendingUploadPromptId;
      setPendingUploadPromptId(null);
      setModalPromptId(nextPrompt);
      setIsModalOpen(true);
    }

    return { ok: true };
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
        onSwitchTab={switchTab}
        onOpenProfileModal={handleOpenOwnProfile}
        onOpenStatsToast={() => showToast(`Certified Noticer! Grass touched: ${xp} XP`)}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10">
        {activeTab === "prompts" && (
          <PromptsTab
            prompts={prompts}
            uploads={uploads}
            merchRequests={merchRequests}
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
        prompts={prompts}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleUploadSubmit}
      />

      <ProfileModal
        isOpen={isProfileModalOpen}
        mode={profileModalMode}
        viewedProfile={viewedProfile}
        myProfile={myProfile}
        uploads={uploads}
        onClose={() => {
          setIsProfileModalOpen(false);
          setPendingUploadPromptId(null);
        }}
        onSwitchToEdit={() => setProfileModalMode("edit")}
        onSaveProfile={handleSaveProfile}
      />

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
