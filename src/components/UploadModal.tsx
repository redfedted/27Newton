"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from "react";
import { PRESET_PHOTOS } from "@/lib/constants";
import { compressImageToWebP } from "@/lib/image-utils";
import type { PromptItem, TimeOfDay, UploadItem, WeatherMood } from "@/types/journal";

interface UploadModalProps {
  isOpen: boolean;
  initialPromptId: string;
  editingUpload?: UploadItem | null;
  prompts: PromptItem[];
  onClose: () => void;
  onSubmit: (payload: {
    promptId: string;
    caption: string;
    location: string;
    timeTag: TimeOfDay;
    weatherTag: WeatherMood;
    requestMerch: boolean;
    imageDataUrl: string;
    imageBlob: Blob | null;
  }) => Promise<void>;
}

export function UploadModal({
  isOpen,
  initialPromptId,
  editingUpload = null,
  prompts,
  onClose,
  onSubmit,
}: UploadModalProps) {
  const [promptId, setPromptId] = useState(initialPromptId || "p01");
  const [caption, setCaption] = useState("");
  const [location, setLocation] = useState("");
  const [timeTag, setTimeTag] = useState<TimeOfDay>("Golden Hour");
  const [weatherTag, setWeatherTag] = useState<WeatherMood>("Cloudy");
  const [requestMerch, setRequestMerch] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(PRESET_PHOTOS[0].url);
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (editingUpload) {
        setPromptId(editingUpload.promptId || prompts[0]?.id || "p01");
        setPreviewUrl(editingUpload.image || PRESET_PHOTOS[0].url);
        setImageBlob(null);
        setCaption(editingUpload.caption || "");
        setLocation(editingUpload.location || "");
        setTimeTag(editingUpload.timeTag || "Golden Hour");
        setWeatherTag(editingUpload.weatherTag || "Cloudy");
        setRequestMerch(false);
      } else {
        setPromptId(initialPromptId || prompts[0]?.id || "p01");
        setPreviewUrl(PRESET_PHOTOS[0].url);
        setImageBlob(null);
        setCaption("");
        setLocation("");
        setTimeTag("Golden Hour");
        setWeatherTag("Cloudy");
        setRequestMerch(false);
      }
    }
  }, [isOpen, initialPromptId, editingUpload, prompts]);

  if (!isOpen) return null;

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsCompressing(true);
    try {
      const { blob, dataUrl } = await compressImageToWebP(file);
      setPreviewUrl(dataUrl);
      setImageBlob(blob);
    } catch {
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (typeof ev.target?.result === "string") {
          setPreviewUrl(ev.target.result);
          setImageBlob(file);
        }
      };
      reader.readAsDataURL(file);
    } finally {
      setIsCompressing(false);
    }
  }

  function handleFormKeyDown(e: KeyboardEvent<HTMLFormElement>) {
    if (e.key !== "Enter") return;

    const target = e.target;
    if (!(target instanceof HTMLInputElement)) return;

    e.preventDefault();

    const focusable = Array.from(
      e.currentTarget.querySelectorAll<HTMLElement>(
        'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), button[type="submit"]:not([disabled])',
      ),
    );
    const currentIndex = focusable.indexOf(target);
    if (currentIndex !== -1 && currentIndex + 1 < focusable.length) {
      focusable[currentIndex + 1].focus();
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!caption.trim() || isSaving) return;
    setIsSaving(true);
    try {
      await onSubmit({
        promptId,
        caption: caption.trim(),
        location: location.trim() || "Outside",
        timeTag,
        weatherTag,
        requestMerch,
        imageDataUrl: previewUrl,
        imageBlob,
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={editingUpload ? "Edit Photo Find" : "Log a Photo Find"}
    >
      <div className="pixel-box-lg w-full max-w-lg max-h-[92vh] overflow-y-auto p-5 sm:p-6 bg-white relative">
        <div className="flex items-center justify-between border-b border-cobalt pb-3 mb-4">
          <h2 className="font-display text-2xl text-cobalt">
            {editingUpload ? "Edit Photo Find" : "Log a Photo Find"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn-sm w-8 h-8 bg-white hover:bg-cobalt hover:text-white font-mono text-xs font-bold"
          >
            X
          </button>
        </div>

        <form onSubmit={handleSubmit} onKeyDown={handleFormKeyDown} className="space-y-4">
          <div>
            <label className="block font-mono text-xs font-bold mb-1.5">SELECT PROMPT</label>
            <select
              value={promptId}
              onChange={(e) => setPromptId(e.target.value)}
              className="w-full border-[1.5px] border-cobalt rounded-xl bg-white px-3 py-2 text-sm font-mono focus:outline-none focus:bg-ice"
            >
              {prompts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.title}
                </option>
              ))}
            </select>
          </div>

          {/* File Upload Dropzone */}
          <div>
            <label className="block font-mono text-xs font-bold mb-1.5">
              PHOTO (UPLOAD OR PICK A QUICK PRESET)
            </label>
            <label className="block border-[1.5px] border-dashed border-cobalt rounded-2xl bg-ice hover:bg-white transition-colors p-4 text-center cursor-pointer">
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
              />
              {previewUrl && (
                <div className="mb-2 flex justify-center">
                  <img
                    src={previewUrl}
                    alt="Upload preview"
                    className="max-h-40 border-[1.5px] border-cobalt rounded-xl object-cover"
                  />
                </div>
              )}
              <div className="font-mono text-xs font-bold text-cobalt">
                {isCompressing ? "OPTIMIZING WEBP..." : "▲ CLICK TO CHOOSE IMAGE FILE"}
              </div>
              <div className="text-[11px] font-mono text-cobalt/70 mt-1">
                JPG, PNG, or WebP (auto-compressed for fast mobile loading)
              </div>
            </label>

            {/* Quick Presets */}
            <div className="mt-2.5">
              <div className="text-[10px] font-mono font-bold mb-1.5 text-cobalt/80">
                OR TEST FAST WITH A PRESET:
              </div>
              <div className="grid grid-cols-4 gap-2">
                {PRESET_PHOTOS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setPreviewUrl(preset.url);
                      setImageBlob(null);
                    }}
                    className={`border-[1.5px] border-cobalt rounded-xl bg-white hover:bg-ice p-1 text-center transition-colors ${
                      previewUrl === preset.url ? "ring-2 ring-cobalt" : ""
                    }`}
                  >
                    <img
                      src={preset.url}
                      alt={preset.label}
                      className="w-full aspect-square object-cover border border-cobalt rounded-lg mb-1"
                    />
                    <span className="block font-mono text-[9px] font-bold truncate">
                      {preset.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block font-mono text-xs font-bold mb-1">SHORT CAPTION</label>
            <input
              type="text"
              required
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="e.g. Spotted this outside the bakery!"
              className="w-full border-[1.5px] border-cobalt rounded-xl px-3 py-2 text-sm font-mono focus:outline-none focus:bg-ice"
            />
          </div>

          <div>
            <label className="block font-mono text-xs font-bold mb-1">LOCATION NOTE</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Near the park bench, 4:30 PM"
              className="w-full border-[1.5px] border-cobalt rounded-xl px-3 py-2 text-sm font-mono focus:outline-none focus:bg-ice"
            />
          </div>

          {/* Time of Day & Weather Mood */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-[11px] font-bold mb-1">
                TIME OF DAY
              </label>
              <select
                value={timeTag}
                onChange={(e) => setTimeTag(e.target.value as TimeOfDay)}
                className="w-full border-[1.5px] border-cobalt rounded-xl bg-white px-3 py-2 text-xs font-mono focus:outline-none focus:bg-ice"
              >
                <option value="Morning">Morning</option>
                <option value="Golden Hour">Golden Hour</option>
                <option value="Night">Night</option>
              </select>
            </div>
            <div>
              <label className="block font-mono text-[11px] font-bold mb-1">
                WEATHER MOOD
              </label>
              <select
                value={weatherTag}
                onChange={(e) => setWeatherTag(e.target.value as WeatherMood)}
                className="w-full border-[1.5px] border-cobalt rounded-xl bg-white px-3 py-2 text-xs font-mono focus:outline-none focus:bg-ice"
              >
                <option value="Sunny">Sunny</option>
                <option value="Cloudy">Cloudy</option>
                <option value="Rainy">Rainy</option>
              </select>
            </div>
          </div>

          {/* Merch Checkbox */}
          {!editingUpload && (
            <label className="flex items-start gap-3 p-3 border-[1.5px] border-cobalt rounded-2xl bg-ice cursor-pointer">
              <input
                type="checkbox"
                checked={requestMerch}
                onChange={(e) => setRequestMerch(e.target.checked)}
                className="pixel-check mt-0.5"
              />
              <span className="text-xs font-mono leading-snug">
                <strong className="font-mono font-bold block">
                  ALSO REQUEST ON A 27 NEWTON TEE!
                </strong>
                We&apos;ll automatically add this find to your Merch Request queue.
              </span>
            </label>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="pixel-btn flex-1 bg-white text-cobalt font-mono text-xs font-bold py-3 hover:bg-ice"
            >
              CANCEL
            </button>
            <button
              type="submit"
              disabled={isSaving || isCompressing}
              className="pixel-btn flex-[2] bg-cobalt text-white font-mono text-xs font-bold py-3 hover:bg-white hover:text-cobalt disabled:opacity-50"
            >
              {isSaving
                ? "SAVING..."
                : editingUpload
                  ? "★ SAVE CHANGES"
                  : "★ SAVE TO JOURNAL"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
