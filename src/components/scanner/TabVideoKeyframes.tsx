"use client";

import { useRef, useState } from "react";
import JSZip from "jszip";
import {
  Camera,
  Download,
  ExternalLink,
  Film,
  FolderArchive,
  Search,
  Trash2,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { computeBrowserDHash } from "@/lib/phash";

interface CapturedFrame {
  id: string;
  timeSec: number;
  dataUrl: string;
  dhash: string;
  matchInfo?: string;
}

function extractYouTubeId(raw: string): string | null {
  const input = raw.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(input)) return input;
  try {
    const u = new URL(input);
    if (u.hostname.includes("youtu.be")) {
      const id = u.pathname.replace("/", "");
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    const v = u.searchParams.get("v");
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
    const match = /\/(?:shorts|embed|live)\/([a-zA-Z0-9_-]{11})/.exec(u.pathname);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

export function TabVideoKeyframes() {
  const { locale } = useLanguage();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const [intervalSec, setIntervalSec] = useState(5);
  const [frames, setFrames] = useState<CapturedFrame[]>([]);
  const [extracting, setExtracting] = useState(false);

  // YouTube thumbnail inspector
  const [ytInput, setYtInput] = useState("");
  const [ytId, setYtId] = useState<string | null>(null);

  const handleVideoFile = (file: File | undefined) => {
    if (!file) return;
    setFrames([]);
    const u = URL.createObjectURL(file);
    setVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return u;
    });
  };

  const captureFrameFromVideo = async (video: HTMLVideoElement): Promise<CapturedFrame> => {
    const canvas = document.createElement("canvas");
    const maxW = 960;
    const ratio = video.videoWidth > maxW ? maxW / video.videoWidth : 1;
    canvas.width = Math.max(1, Math.round(video.videoWidth * ratio));
    canvas.height = Math.max(1, Math.round(video.videoHeight * ratio));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/png");
    const dhash = await computeBrowserDHash(canvas);
    return {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timeSec: Number(video.currentTime.toFixed(1)),
      dataUrl,
      dhash,
    };
  };

  const handleManualCapture = async () => {
    if (!videoRef.current) return;
    const frame = await captureFrameFromVideo(videoRef.current);
    setFrames((prev) => [...prev, frame]);
  };

  const handleIntervalExtract = async () => {
    const video = videoRef.current;
    if (!video || !duration) return;
    setExtracting(true);
    try {
      const captured: CapturedFrame[] = [];
      const step = Math.max(1, intervalSec);
      const timestamps: number[] = [];
      for (let t = 0; t < duration && timestamps.length < 16; t += step) {
        timestamps.push(t);
      }
      for (const ts of timestamps) {
        await new Promise<void>((resolve) => {
          const onSeeked = () => {
            video.removeEventListener("seeked", onSeeked);
            resolve();
          };
          video.addEventListener("seeked", onSeeked);
          video.currentTime = Math.min(ts, Math.max(0, duration - 0.1));
        });
        captured.push(await captureFrameFromVideo(video));
      }
      setFrames((prev) => [...prev, ...captured]);
    } finally {
      setExtracting(false);
    }
  };

  const handleCheckArchive = async (frame: CapturedFrame) => {
    const res = await fetch("/api/evidence/match", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phash: frame.dhash, maxDistance: 16 }),
    });
    const data = await res.json();
    const count = data.matches?.length ?? 0;
    const info =
      count > 0
        ? `Match: ${data.matches[0].item.labelEn} (dist ${data.matches[0].hammingDistance})`
        : `No archive match (${data.checkedCount ?? 0} checked)`;
    setFrames((prev) =>
      prev.map((f) => (f.id === frame.id ? { ...f, matchInfo: info } : f))
    );
  };

  const handleDownloadZip = async () => {
    const zip = new JSZip();
    for (let i = 0; i < frames.length; i++) {
      const base64 = frames[i].dataUrl.split(",")[1];
      zip.file(`keyframe-${String(i + 1).padStart(2, "0")}-${frames[i].timeSec}s.png`, base64, {
        base64: true,
      });
    }
    const blob = await zip.generateAsync({ type: "blob" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "cht-video-keyframes.zip";
    a.click();
  };

  return (
    <div className="space-y-6">
      {/* Local Video Extractor */}
      <section className="surface-card rounded-xl p-5 sm:p-6">
        <h2 className="font-display flex items-center gap-2 text-xl font-bold">
          <Film className="brand-text h-5 w-5" aria-hidden="true" />
          {locale === "bn"
            ? "ভিডিও কিফ্রেম এক্সট্রাক্টর ও রিভার্স সার্চ হাব"
            : "Video Keyframe Extractor & Reverse Search Hub"}
        </h2>
        <p className="text-muted mt-1 text-sm">
          {locale === "bn"
            ? "মিয়ানমার, থাইল্যান্ড, ভারত, পাকিস্তান বা ল্যাটিন আমেরিকার পুরোনো ক্লিপকে পার্বত্য চট্টগ্রামের ভিডিও বলে প্রচার করা হলে ফ্রেম কেটে এখানে যাচাই করুন।"
            : "Videos from Myanmar, Thailand, India, Pakistan, and Latin America are frequently recycled as CHT clips. Extract keyframes locally and reverse-search signage, plates, and landmarks."}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label className="brand-bg inline-flex cursor-pointer items-center gap-2 rounded-md px-4 py-2 text-sm font-bold hover:opacity-90">
            <Film className="h-4 w-4" aria-hidden="true" />
            <span>{locale === "bn" ? "স্থানীয় ভিডিও ফাইল লোড করুন" : "Load Local Video File"}</span>
            <input
              type="file"
              accept="video/*"
              className="sr-only"
              onChange={(e) => handleVideoFile(e.target.files?.[0])}
            />
          </label>
          {frames.length > 0 && (
            <button
              type="button"
              onClick={handleDownloadZip}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-bold hover:border-[var(--brand-primary)]"
            >
              <FolderArchive className="h-4 w-4" aria-hidden="true" />
              Download All ({frames.length}) ZIP
            </button>
          )}
        </div>

        {videoUrl && (
          <div className="mt-5 space-y-4">
            <video
              ref={videoRef}
              src={videoUrl}
              controls
              onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
              className="max-h-[420px] w-full rounded-lg border border-[var(--border-subtle)] bg-black"
            />
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleManualCapture}
                className="brand-bg inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-bold"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                {locale === "bn" ? "বর্তমান ফ্রেম নিন" : "Capture Current Frame"}
              </button>
              <label className="flex items-center gap-2 text-xs font-semibold">
                Interval (sec):
                <select
                  value={intervalSec}
                  onChange={(e) => setIntervalSec(Number(e.target.value))}
                  className="rounded border border-[var(--border-subtle)] bg-[var(--bg-page)] px-2 py-1"
                >
                  {[1, 2, 3, 5, 10].map((s) => (
                    <option key={s} value={s}>{s}s</option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                disabled={extracting}
                onClick={handleIntervalExtract}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-bold hover:border-[var(--brand-primary)] disabled:opacity-50"
              >
                {extracting
                  ? locale === "bn"
                    ? "ফ্রেম নেওয়া হচ্ছে..."
                    : "Extracting..."
                  : locale === "bn"
                  ? "অটো কিফ্রেম নিন (সর্বোচ্চ ১৬)"
                  : "Auto-Extract Frames (max 16)"}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* YouTube Thumbnail Inspector */}
      <section className="surface-card rounded-xl p-5">
        <h3 className="font-display mb-2 text-lg font-bold">
          {locale === "bn" ? "ইউটিউব থাম্বনেইল ইন্সপেক্টর" : "YouTube Video Thumbnail Extractor"}
        </h3>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={ytInput}
            onChange={(e) => setYtInput(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=... or 11-char ID"
            className="min-w-[260px] flex-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm"
          />
          <button
            type="button"
            onClick={() => setYtId(extractYouTubeId(ytInput))}
            className="brand-bg rounded-md px-4 py-2 text-sm font-bold"
          >
            {locale === "bn" ? "থাম্বনেইল দেখুন" : "Fetch Thumbnails"}
          </button>
        </div>

        {ytId && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {["maxresdefault.jpg", "hqdefault.jpg", "1.jpg", "2.jpg"].map((thumb) => {
              const tUrl = `https://img.youtube.com/vi/${ytId}/${thumb}`;
              return (
                <div key={thumb} className="surface-subtle overflow-hidden rounded-lg p-2 text-xs">
                  <img src={tUrl} alt={`YouTube frame ${thumb}`} className="aspect-video w-full rounded object-cover" />
                  <div className="mt-2 flex flex-wrap gap-2">
                    <a
                      href={`https://lens.google.com/uploadbyurl?url=${encodeURIComponent(tUrl)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="brand-text font-bold hover:underline"
                    >
                      Google Lens
                    </a>
                    <a
                      href={`https://tineye.com/search?url=${encodeURIComponent(tUrl)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="brand-text font-bold hover:underline"
                    >
                      TinEye
                    </a>
                    <a
                      href={`https://yandex.com/images/search?rpt=imageview&url=${encodeURIComponent(tUrl)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="brand-text font-bold hover:underline"
                    >
                      Yandex
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Extracted Frames Grid */}
      {frames.length > 0 && (
        <section className="surface-card rounded-xl p-5">
          <h3 className="font-display mb-3 text-lg font-bold">
            Captured Keyframes ({frames.length})
          </h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {frames.map((frame, i) => (
              <div key={frame.id} className="surface-subtle overflow-hidden rounded-lg">
                <img src={frame.dataUrl} alt={`Frame at ${frame.timeSec}s`} className="aspect-video w-full object-cover" />
                <div className="space-y-2 p-3 text-xs">
                  <div className="flex items-center justify-between font-mono">
                    <strong>#{i + 1} • {frame.timeSec}s</strong>
                    <button
                      type="button"
                      onClick={() => setFrames((prev) => prev.filter((f) => f.id !== frame.id))}
                      aria-label="Remove frame"
                      className="text-muted hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="text-muted font-mono text-[10px]">dHash: {frame.dhash}</p>
                  {frame.matchInfo && <p className="font-semibold">{frame.matchInfo}</p>}
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={frame.dataUrl}
                      download={`frame-${i + 1}-${frame.timeSec}s.png`}
                      className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-1 font-semibold"
                    >
                      <Download className="h-3 w-3" /> PNG
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCheckArchive(frame)}
                      className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-1 font-semibold"
                    >
                      <Search className="h-3 w-3" /> Match DB
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Reverse Image Search Hub */}
      <section className="surface-card rounded-xl p-5">
        <h3 className="font-display mb-2 text-base font-bold">
          {locale === "bn" ? "রিভার্স ইমেজ সার্চ লঞ্চার" : "Reverse Image Search Launchers"}
        </h3>
        <p className="text-muted mb-3 text-xs">
          {locale === "bn"
            ? "সংরক্ষিত PNG কিফ্রেমটি নিচের যেকোনো ইঞ্জিনে আপলোড করে প্রথম প্রকাশের তারিখ ও আসল দেশ যাচাই করুন:"
            : "Upload your downloaded PNG keyframes to trace earliest publication date and original country:"}
        </p>
        <div className="flex flex-wrap gap-2 text-xs font-bold">
          {[
            { label: "Google Lens", url: "https://lens.google.com/" },
            { label: "TinEye", url: "https://tineye.com/" },
            { label: "Yandex Images", url: "https://yandex.com/images/" },
            { label: "Bing Visual Search", url: "https://www.bing.com/visualsearch" },
          ].map((engine) => (
            <a
              key={engine.label}
              href={engine.url}
              target="_blank"
              rel="noopener noreferrer"
              className="surface-subtle inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 hover:border-[var(--brand-primary)]"
            >
              <span>{engine.label}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
