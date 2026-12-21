"use client";

import { useState } from "react";
import type {
  MerchRequest,
  PromptItem,
  TeeColorHex,
  TeeColorName,
  TeePlacement,
  TeeSize,
  UploadItem,
} from "@/types/journal";

interface MerchTabProps {
  prompts: PromptItem[];
  uploads: UploadItem[];
  merchRequests: MerchRequest[];
  selectedPhotoId: string;
  onSelectPhotoId: (id: string) => void;
  onSubmitMerchRequest: (payload: {
    upload: UploadItem;
    promptCode: string;
    colorName: TeeColorName;
    size: TeeSize;
    placement: "FRONT" | "BIG BACK";
    stamp: string;
    name: string;
    email: string;
  }) => Promise<void> | void;
  onNotifyToast: (msg: string) => void;
}

const TEE_COLORS: { hex: TeeColorHex; name: TeeColorName; label: string; btnClass: string }[] = [
  { hex: "#FFFFFF", name: "White", label: "WHITE", btnClass: "bg-white text-cobalt" },
  { hex: "#0000FF", name: "Cobalt", label: "BLUE", btnClass: "bg-cobalt text-white" },
  { hex: "#EEF2FF", name: "Ice", label: "ICE", btnClass: "bg-ice text-cobalt" },
];

const TEE_SIZES: TeeSize[] = ["S", "M", "L", "XL"];

export function MerchTab({
  prompts,
  uploads,
  merchRequests,
  selectedPhotoId,
  onSelectPhotoId,
  onSubmitMerchRequest,
  onNotifyToast,
}: MerchTabProps) {
  const [teeColor, setTeeColor] = useState<TeeColorHex>("#FFFFFF");
  const [teeColorName, setTeeColorName] = useState<TeeColorName>("White");
  const [placement, setPlacement] = useState<TeePlacement>("front");
  const [size, setSize] = useState<TeeSize>("M");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [stamp, setStamp] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const selectedUpload =
    uploads.find((u) => u.id === selectedPhotoId) || uploads[0];
  const selectedPrompt = selectedUpload
    ? prompts.find((p) => p.id === selectedUpload.promptId) || prompts[0]
    : prompts[0];

  async function handleSubmit() {
    if (!selectedUpload || submitting) return;
    setSubmitting(true);
    try {
      await onSubmitMerchRequest({
        upload: selectedUpload,
        promptCode: selectedPrompt.code,
        colorName: teeColorName,
        size,
        placement: placement === "front" ? "FRONT" : "BIG BACK",
        stamp: stamp.trim(),
        name: name.trim() || "Explorer",
        email: email.trim(),
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="tab-panel space-y-10">
      <div className="border-b border-cobalt pb-4">
        <div className="inline-block bg-ice text-cobalt border border-cobalt rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold mb-2">
          WEARABLE ARTIFACTS
        </div>
        <h1 className="font-display text-3xl sm:text-4xl text-cobalt">27 Newton Merch</h1>
        <p className="text-xs sm:text-sm font-mono mt-1 text-cobalt/80">
          Turn your favorite nature photo journal entry into a crisp custom-printed tee.
        </p>
      </div>

      {/* Interactive Custom Tee Builder */}
      <div className="pixel-box-lg p-5 sm:p-8 bg-white grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Live T-Shirt Mockup Preview */}
        <div className="lg:col-span-6 flex flex-col items-center">
          <div className="w-full flex items-center justify-between mb-3 gap-2">
            <span className="font-mono text-[11px] font-bold bg-ice border border-cobalt rounded-full px-3 py-1">
              LIVE MOCKUP PREVIEW
            </span>
            <span className="font-mono text-[11px] font-bold bg-white border border-cobalt rounded-full px-3 py-1">
              {placement === "front" ? "FRONT CHEST" : "BIG BACK PRINT"}
            </span>
          </div>

          <div className="w-full max-w-md aspect-square border-[1.5px] border-cobalt rounded-2xl bg-ice flex items-center justify-center relative p-4 overflow-hidden">
            <svg
              viewBox="0 0 360 360"
              className="w-full h-full drop-shadow-[4px_4px_0px_#0000FF]"
              aria-label="Custom Tee Mockup"
            >
              <path
                d="M105,40 L145,40 Q180,68 215,40 L255,40 L330,95 L290,150 L260,128 L260,325 L100,325 L100,128 L70,150 L30,95 Z"
                fill={teeColor}
                stroke="#0000FF"
                strokeWidth="5"
                strokeLinejoin="round"
              />
              <path
                d="M145,40 Q180,76 215,40"
                fill="none"
                stroke="#0000FF"
                strokeWidth="4"
              />
              <path
                d="M145,40 Q180,68 215,40"
                fill="none"
                stroke="#0000FF"
                strokeWidth="2"
                strokeDasharray="4 3"
              />
            </svg>

            {selectedUpload && (
              <div
                className="absolute transition-all duration-200 flex flex-col items-center bg-white border-[1.5px] border-cobalt rounded-lg p-1.5 shadow-[3px_3px_0px_#0000FF]"
                style={{
                  top: placement === "front" ? "31%" : "28%",
                  width: placement === "front" ? "34%" : "46%",
                }}
              >
                <div className="w-full aspect-square overflow-hidden border border-cobalt rounded bg-ice">
                  <img
                    src={selectedUpload.image}
                    alt="Selected tee artwork"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="w-full flex items-center justify-between mt-1 px-0.5">
                  <span className="font-pixel text-[9px] sm:text-[10px] font-bold text-cobalt leading-none">
                    27 NEWTON
                  </span>
                  <span className="font-mono text-[8px] font-bold text-cobalt leading-none">
                    {selectedPrompt.code}
                  </span>
                </div>
                {stamp.trim() && (
                  <div className="w-full text-center font-mono text-[7px] text-cobalt/80 truncate mt-0.5">
                    {stamp.trim()}
                  </div>
                )}
              </div>
            )}
          </div>
          <p className="text-[11px] font-mono mt-3 text-cobalt/70 text-center">
            Printed on 240 GSM heavyweight boxy cotton. Made to order.
          </p>
        </div>

        {/* Right: Customizer Controls */}
        <div className="lg:col-span-6 space-y-5">
          <div>
            <label
              htmlFor="merch-photo-select"
              className="block font-mono text-xs font-bold mb-2"
            >
              1. CHOOSE PHOTO FROM JOURNAL
            </label>
            <select
              id="merch-photo-select"
              value={selectedUpload?.id || ""}
              onChange={(e) => onSelectPhotoId(e.target.value)}
              className="w-full border-[1.5px] border-cobalt rounded-xl bg-white px-3 py-2.5 text-sm font-mono focus:outline-none focus:bg-ice"
            >
              {uploads.map((u) => {
                const p = prompts.find((pr) => pr.id === u.promptId) || prompts[0];
                return (
                  <option key={u.id} value={u.id}>
                    {p.code} — {u.caption.slice(0, 32)}
                    {u.caption.length > 32 ? "..." : ""}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Tee Color */}
            <div>
              <label className="block font-mono text-xs font-bold mb-2">2. TEE COLOR</label>
              <div className="flex gap-2">
                {TEE_COLORS.map((c) => {
                  const active = teeColor === c.hex;
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => {
                        setTeeColor(c.hex);
                        setTeeColorName(c.name);
                      }}
                      className={`pixel-btn-sm flex-1 py-2 text-xs font-mono font-bold ${c.btnClass} ${
                        active ? "ring-2 ring-cobalt ring-offset-2" : ""
                      }`}
                    >
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Placement */}
            <div>
              <label className="block font-mono text-xs font-bold mb-2">3. PLACEMENT</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPlacement("front")}
                  className={`pixel-btn-sm flex-1 py-2 text-xs font-mono font-bold ${
                    placement === "front"
                      ? "bg-cobalt text-white"
                      : "bg-white text-cobalt hover:bg-ice"
                  }`}
                >
                  FRONT
                </button>
                <button
                  type="button"
                  onClick={() => setPlacement("back")}
                  className={`pixel-btn-sm flex-1 py-2 text-xs font-mono font-bold ${
                    placement === "back"
                      ? "bg-cobalt text-white"
                      : "bg-white text-cobalt hover:bg-ice"
                  }`}
                >
                  BIG BACK
                </button>
              </div>
            </div>
          </div>

          {/* Size Selector */}
          <div>
            <label className="block font-mono text-xs font-bold mb-2">4. SELECT SIZE</label>
            <div className="grid grid-cols-4 gap-2">
              {TEE_SIZES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSize(s)}
                  className={`pixel-btn-sm py-2 font-mono text-xs font-bold ${
                    size === s
                      ? "bg-cobalt text-white"
                      : "bg-white text-cobalt hover:bg-ice"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Name / Email */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-[11px] font-bold mb-1">YOUR NAME</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rohan"
                className="w-full border-[1.5px] border-cobalt rounded-xl px-3 py-2 text-sm font-mono focus:outline-none focus:bg-ice"
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] font-bold mb-1">
                EMAIL / HANDLE
              </label>
              <input
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full border-[1.5px] border-cobalt rounded-xl px-3 py-2 text-sm font-mono focus:outline-none focus:bg-ice"
              />
            </div>
          </div>

          {/* Optional Coordinate / Date Stamp */}
          <div>
            <label className="block font-mono text-[11px] font-bold mb-1">
              COORDINATE / DATE STAMP (OPTIONAL)
            </label>
            <input
              type="text"
              value={stamp}
              onChange={(e) => setStamp(e.target.value)}
              placeholder="e.g. MANGALURU • DEC 2026"
              className="w-full border-[1.5px] border-cobalt rounded-xl px-3 py-2 text-sm font-mono focus:outline-none focus:bg-ice"
            />
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting || !selectedUpload}
            className="w-full pixel-btn bg-cobalt text-white font-mono text-xs sm:text-sm font-bold py-3.5 hover:bg-white hover:text-cobalt disabled:opacity-50"
          >
            {submitting ? "SUBMITTING..." : "★ REQUEST THIS CUSTOM TEE"}
          </button>
        </div>
      </div>

      {/* Pending Merch Requests Queue */}
      <div className="pixel-box-ice p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl text-cobalt">Pending Merch Requests</h2>
          <span className="bg-white border border-cobalt rounded-full px-2.5 py-0.5 font-mono text-xs font-bold">
            {merchRequests.length}
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {merchRequests.length === 0 ? (
            <div className="col-span-full font-mono text-xs text-cobalt/70">
              No merch requests yet. Pick a photo above to request a custom tee!
            </div>
          ) : (
            merchRequests.map((req) => (
              <div
                key={req.id}
                className="pixel-box p-3 bg-white flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="font-mono text-xs font-bold text-cobalt truncate">
                    {req.promptCode} • {req.colorName} • {req.size} • {req.placement}
                  </div>
                  <div className="font-mono text-[11px] text-cobalt/75 truncate">
                    Requested by {req.name}
                    {req.stamp ? ` • ${req.stamp}` : ""}
                  </div>
                </div>
                <span className="bg-ice border border-cobalt rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold shrink-0">
                  {req.status}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Ready-to-Drop Store Items */}
      <div>
        <h2 className="font-display text-2xl text-cobalt mb-4">27 Newton Drops</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Drop 1 */}
          <div className="pixel-box p-4 flex flex-col justify-between">
            <div>
              <div className="aspect-square border-[1.5px] border-cobalt rounded-xl bg-ice mb-4 flex items-center justify-center relative">
                <span className="absolute top-2 left-2 bg-white border border-cobalt rounded-full px-2 py-0.5 font-mono text-[10px] font-bold">
                  DROP 01
                </span>
                <svg viewBox="0 0 120 120" className="w-3/4 h-3/4">
                  <path
                    d="M35,18 L48,18 Q60,28 72,18 L85,18 L110,38 L96,56 L86,48 L86,105 L34,105 L34,48 L24,56 L10,38 Z"
                    fill="#FFFFFF"
                    stroke="#0000FF"
                    strokeWidth="3"
                  />
                  <rect
                    x="46"
                    y="45"
                    width="28"
                    height="28"
                    fill="#EEF2FF"
                    stroke="#0000FF"
                    strokeWidth="2"
                  />
                  <text
                    x="60"
                    y="64"
                    textAnchor="middle"
                    fill="#0000FF"
                    fontFamily="Micro 5, monospace"
                    fontSize="18"
                    fontWeight="bold"
                  >
                    27N
                  </text>
                </svg>
              </div>
              <h3 className="font-display text-lg text-cobalt">Field Observer Tee</h3>
              <p className="font-mono text-xs text-cobalt/80 mt-1">
                Heavyweight white tee with cobalt pixel chest stamp.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-cobalt border-dashed flex items-center justify-between">
              <span className="font-mono text-sm font-bold">₹1,299</span>
              <button
                type="button"
                onClick={() => onNotifyToast("Added Field Observer Tee to wishlist!")}
                className="pixel-btn-sm bg-cobalt text-white font-mono text-[11px] font-bold px-3 py-1.5 hover:bg-white hover:text-cobalt"
              >
                NOTIFY ME
              </button>
            </div>
          </div>

          {/* Drop 2 */}
          <div className="pixel-box p-4 flex flex-col justify-between">
            <div>
              <div className="aspect-square border-[1.5px] border-cobalt rounded-xl bg-ice mb-4 flex items-center justify-center relative">
                <span className="absolute top-2 left-2 bg-cobalt text-white border border-cobalt rounded-full px-2 py-0.5 font-mono text-[10px] font-bold">
                  LIMITED
                </span>
                <svg viewBox="0 0 120 120" className="w-3/4 h-3/4">
                  <path
                    d="M40,36 L40,22 Q60,8 80,22 L80,36"
                    fill="none"
                    stroke="#0000FF"
                    strokeWidth="4"
                  />
                  <rect
                    x="25"
                    y="36"
                    width="70"
                    height="72"
                    fill="#0000FF"
                    stroke="#0000FF"
                    strokeWidth="3"
                  />
                  <rect
                    x="36"
                    y="50"
                    width="48"
                    height="40"
                    fill="#FFFFFF"
                    stroke="#0000FF"
                    strokeWidth="2"
                  />
                  <text
                    x="60"
                    y="75"
                    textAnchor="middle"
                    fill="#0000FF"
                    fontFamily="Micro 5, monospace"
                    fontSize="16"
                  >
                    NEWTON
                  </text>
                </svg>
              </div>
              <h3 className="font-display text-lg text-cobalt">Pixel Head Tote</h3>
              <p className="font-mono text-xs text-cobalt/80 mt-1">
                Roomy canvas bag for notebooks, snacks &amp; cool rocks.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-cobalt border-dashed flex items-center justify-between">
              <span className="font-mono text-sm font-bold">₹699</span>
              <button
                type="button"
                onClick={() => onNotifyToast("Added Pixel Head Tote to wishlist!")}
                className="pixel-btn-sm bg-cobalt text-white font-mono text-[11px] font-bold px-3 py-1.5 hover:bg-white hover:text-cobalt"
              >
                NOTIFY ME
              </button>
            </div>
          </div>

          {/* Drop 3 */}
          <div className="pixel-box p-4 flex flex-col justify-between">
            <div>
              <div className="aspect-square border-[1.5px] border-cobalt rounded-xl bg-ice mb-4 flex items-center justify-center relative">
                <span className="absolute top-2 left-2 bg-white border border-cobalt rounded-full px-2 py-0.5 font-mono text-[10px] font-bold">
                  SOON
                </span>
                <svg viewBox="0 0 120 120" className="w-3/4 h-3/4">
                  <path
                    d="M22,68 Q22,30 60,30 Q98,30 98,68 Z"
                    fill="#FFFFFF"
                    stroke="#0000FF"
                    strokeWidth="3"
                  />
                  <path
                    d="M18,68 L108,68 Q112,80 96,82 L22,82 Q12,80 18,68 Z"
                    fill="#0000FF"
                  />
                  <text
                    x="60"
                    y="58"
                    textAnchor="middle"
                    fill="#0000FF"
                    fontFamily="Micro 5, monospace"
                    fontSize="14"
                  >
                    LOOK UP
                  </text>
                </svg>
              </div>
              <h3 className="font-display text-lg text-cobalt">Notice Everything Cap</h3>
              <p className="font-mono text-xs text-cobalt/80 mt-1">
                Crisp white dad cap with embroidered cobalt typography.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-cobalt border-dashed flex items-center justify-between">
              <span className="font-mono text-sm font-bold">₹799</span>
              <button
                type="button"
                onClick={() => onNotifyToast("Added Notice Everything Cap to wishlist!")}
                className="pixel-btn-sm bg-cobalt text-white font-mono text-[11px] font-bold px-3 py-1.5 hover:bg-white hover:text-cobalt"
              >
                NOTIFY ME
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
