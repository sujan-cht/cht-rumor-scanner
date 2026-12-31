"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import exifr from "exifr";
import {
  Download,
  Eraser,
  Fingerprint,
  ImageIcon,
  Layers,
  MapPin,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { VerdictBadge } from "@/components/VerdictBadge";
import { computeBrowserDHash, computeBrowserSha256 } from "@/lib/phash";

interface ArchiveMatch {
  exactShaMatch: boolean;
  hammingDistance: number;
  similarityPercent: number;
  confidence: string;
  item: {
    id: string;
    labelBn: string;
    labelEn: string;
    filePath: string | null;
    sha256: string;
    phash: string | null;
  };
  linkedFactCheck: {
    slug: string;
    titleBn: string;
    titleEn: string;
    verdict: string;
  } | null;
}

const PROVENANCE_MARKERS = [
  "c2pa",
  "jumb",
  "DigitalSourceType",
  "trainedAlgorithmicMedia",
  "compositeWithTrainedAlgorithmicMedia",
  "Photoshop",
  "Midjourney",
  "DALL-E",
  "Firefly",
  "Stable Diffusion",
  "Adobe",
  "Canva",
];

export function TabImageForensics() {
  const { locale } = useLanguage();
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const [imgDimensions, setImgDimensions] = useState<{ w: number; h: number } | null>(null);

  // EXIF / XMP / C2PA
  const [exifData, setExifData] = useState<Record<string, unknown> | null>(null);
  const [gps, setGps] = useState<{ lat: number; lon: number } | null>(null);
  const [provenanceHits, setProvenanceHits] = useState<string[]>([]);

  // Hashes & Archive Match
  const [sha256, setSha256] = useState<string>("");
  const [dhash, setDhash] = useState<string>("");
  const [matching, setMatching] = useState(false);
  const [matches, setMatches] = useState<ArchiveMatch[] | null>(null);
  const [checkedCount, setCheckedCount] = useState(0);

  // ELA state
  const [elaQuality, setElaQuality] = useState(85);
  const [elaScale, setElaScale] = useState(14);
  const elaCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImgRef = useRef<HTMLImageElement | null>(null);

  // Side-by-side wipe comparison
  const [refUrl, setRefUrl] = useState<string | null>(null);
  const [wipePercent, setWipePercent] = useState(50);

  // Redaction studio state
  const redactCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [redactMode, setRedactMode] = useState<"mosaic" | "blur" | "black">("mosaic");
  const [brushSize, setBrushSize] = useState(32);
  const isDrawingRef = useRef(false);
  const redactBackupRef = useRef<ImageData | null>(null);

  const runEla = (img: HTMLImageElement, quality: number, scale: number) => {
    const outCanvas = elaCanvasRef.current;
    if (!outCanvas) return;
    const maxW = 900;
    const ratio = img.naturalWidth > maxW ? maxW / img.naturalWidth : 1;
    const w = Math.max(1, Math.round(img.naturalWidth * ratio));
    const h = Math.max(1, Math.round(img.naturalHeight * ratio));

    const origCanvas = document.createElement("canvas");
    origCanvas.width = w;
    origCanvas.height = h;
    const oCtx = origCanvas.getContext("2d", { willReadFrequently: true });
    if (!oCtx) return;
    oCtx.drawImage(img, 0, 0, w, h);
    const origData = oCtx.getImageData(0, 0, w, h);

    // Re-encode to JPEG in browser at selectable quality
    const recompressedDataUrl = origCanvas.toDataURL("image/jpeg", quality / 100);
    const recompImg = new Image();
    recompImg.onload = () => {
      const rCanvas = document.createElement("canvas");
      rCanvas.width = w;
      rCanvas.height = h;
      const rCtx = rCanvas.getContext("2d", { willReadFrequently: true });
      if (!rCtx) return;
      rCtx.drawImage(recompImg, 0, 0, w, h);
      const compData = rCtx.getImageData(0, 0, w, h);

      outCanvas.width = w;
      outCanvas.height = h;
      const outCtx = outCanvas.getContext("2d");
      if (!outCtx) return;
      const diff = outCtx.createImageData(w, h);
      for (let i = 0; i < origData.data.length; i += 4) {
        const dr = Math.abs(origData.data[i] - compData.data[i]) * scale;
        const dg = Math.abs(origData.data[i + 1] - compData.data[i + 1]) * scale;
        const db = Math.abs(origData.data[i + 2] - compData.data[i + 2]) * scale;
        diff.data[i] = Math.min(255, dr);
        diff.data[i + 1] = Math.min(255, dg);
        diff.data[i + 2] = Math.min(255, db);
        diff.data[i + 3] = 255;
      }
      outCtx.putImageData(diff, 0, 0);
    };
    recompImg.src = recompressedDataUrl;
  };

  const initRedactionCanvas = (img: HTMLImageElement) => {
    const canvas = redactCanvasRef.current;
    if (!canvas) return;
    const maxW = 900;
    const ratio = img.naturalWidth > maxW ? maxW / img.naturalWidth : 1;
    const w = Math.max(1, Math.round(img.naturalWidth * ratio));
    const h = Math.max(1, Math.round(img.naturalHeight * ratio));
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    ctx.drawImage(img, 0, 0, w, h);
    redactBackupRef.current = ctx.getImageData(0, 0, w, h);
  };

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setFileName(file.name);
    setMatches(null);
    setExifData(null);
    setGps(null);
    setProvenanceHits([]);

    const buffer = await file.arrayBuffer();
    // 1. Real SHA-256
    const digest = await computeBrowserSha256(buffer);
    setSha256(digest);

    // 2. Scan raw ASCII chunks for C2PA/JUMBF/AI software markers
    const previewBytes = new Uint8Array(buffer.slice(0, Math.min(buffer.byteLength, 512 * 1024)));
    const asciiText = new TextDecoder("latin1").decode(previewBytes);
    const hits = PROVENANCE_MARKERS.filter((m) =>
      asciiText.toLowerCase().includes(m.toLowerCase())
    );
    setProvenanceHits(hits);

    // 3. Parse EXIF / XMP / IPTC / GPS locally via exifr
    try {
      const parsed = await exifr.parse(buffer, {
        tiff: true,
        exif: true,
        gps: true,
        iptc: true,
        xmp: true,
        jfif: true,
        ihdr: true,
      });
      if (parsed && typeof parsed === "object") {
        setExifData(parsed as Record<string, unknown>);
        if (typeof parsed.latitude === "number" && typeof parsed.longitude === "number") {
          setGps({ lat: parsed.latitude, lon: parsed.longitude });
        }
      }
    } catch {
      setExifData(null);
    }

    // 4. Load image for dHash, ELA, and Redaction Studio
    const url = URL.createObjectURL(file);
    setImageUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return url;
    });
    const img = new Image();
    img.onload = async () => {
      loadedImgRef.current = img;
      setImgDimensions({ w: img.naturalWidth, h: img.naturalHeight });
      const hash = await computeBrowserDHash(img);
      setDhash(hash);
      runEla(img, elaQuality, elaScale);
      initRedactionCanvas(img);
    };
    img.src = url;
  };

  useEffect(() => {
    if (loadedImgRef.current) {
      runEla(loadedImgRef.current, elaQuality, elaScale);
    }
  }, [elaQuality, elaScale]);

  const handleMatchArchive = async () => {
    if (!dhash && !sha256) return;
    setMatching(true);
    try {
      const res = await fetch("/api/evidence/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phash: dhash, sha256, maxDistance: 16 }),
      });
      const data = await res.json();
      setCheckedCount(data.checkedCount ?? 0);
      setMatches(data.matches ?? []);
    } finally {
      setMatching(false);
    }
  };

  const applyRedactionAt = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = redactCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const cx = Math.round((e.clientX - rect.left) * scaleX);
    const cy = Math.round((e.clientY - rect.top) * scaleY);
    const half = Math.round((brushSize * scaleX) / 2);
    const x0 = Math.max(0, cx - half);
    const y0 = Math.max(0, cy - half);
    const size = Math.max(8, half * 2);
    const w = Math.min(size, canvas.width - x0);
    const h = Math.min(size, canvas.height - y0);
    if (w <= 0 || h <= 0) return;

    if (redactMode === "black") {
      ctx.fillStyle = "#090b10";
      ctx.fillRect(x0, y0, w, h);
    } else if (redactMode === "mosaic") {
      const block = Math.max(6, Math.round(brushSize / 4));
      const imgData = ctx.getImageData(x0, y0, w, h);
      for (let by = 0; by < h; by += block) {
        for (let bx = 0; bx < w; bx += block) {
          let r = 0, g = 0, b = 0, count = 0;
          const maxY = Math.min(h, by + block);
          const maxX = Math.min(w, bx + block);
          for (let yy = by; yy < maxY; yy++) {
            for (let xx = bx; xx < maxX; xx++) {
              const idx = (yy * w + xx) * 4;
              r += imgData.data[idx];
              g += imgData.data[idx + 1];
              b += imgData.data[idx + 2];
              count++;
            }
          }
          if (count > 0) {
            ctx.fillStyle = `rgb(${Math.round(r / count)},${Math.round(g / count)},${Math.round(b / count)})`;
            ctx.fillRect(x0 + bx, y0 + by, maxX - bx, maxY - by);
          }
        }
      }
    } else {
      // Soft Gaussian-like box blur pass via canvas filter
      const tmp = document.createElement("canvas");
      tmp.width = w;
      tmp.height = h;
      const tCtx = tmp.getContext("2d");
      if (tCtx) {
        tCtx.filter = "blur(8px)";
        tCtx.drawImage(canvas, x0, y0, w, h, 0, 0, w, h);
        ctx.drawImage(tmp, x0, y0);
      }
    }
  };

  const resetRedaction = () => {
    const canvas = redactCanvasRef.current;
    if (!canvas || !redactBackupRef.current) return;
    const ctx = canvas.getContext("2d");
    if (ctx) ctx.putImageData(redactBackupRef.current, 0, 0);
  };

  const downloadCanvasPng = (canvas: HTMLCanvasElement | null, suffix: string) => {
    if (!canvas) return;
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `${fileName.replace(/\.[^.]+$/, "") || "evidence"}-${suffix}.png`;
    a.click();
  };

  return (
    <div className="space-y-6">
      {/* Upload Card */}
      <div className="surface-card rounded-xl p-5 sm:p-6">
        <h2 className="font-display flex items-center gap-2 text-xl font-bold">
          <ImageIcon className="brand-text h-5 w-5" aria-hidden="true" />
          {locale === "bn"
            ? "ছবি ও ফটোকার্ড ফরেনসিক ল্যাব (১০০% ব্রাউজার-ভিত্তিক)"
            : "Image & Photocard Forensics Lab (100% Client-Side)"}
        </h2>
        <p className="text-muted mt-1 text-sm">
          {locale === "bn"
            ? "সংবেদনশীল ছবি কোনো সার্ভারে আপলোড হয় না — EXIF/C2PA মেটাডেটা, ELA, dHash, তুলনামূলক স্লাইডার ও ভিকটিম-সেফটি ব্লার সম্পূর্ণ আপনার ডিভাইসেই সম্পন্ন হয়।"
            : "Files never leave your browser. Test the archive matcher using /images/cht-hills-editorial.jpg or any local suspect photocard."}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-4">
          <label className="brand-bg inline-flex cursor-pointer items-center gap-2 rounded-md px-4 py-2.5 text-sm font-bold hover:opacity-90">
            <ImageIcon className="h-4 w-4" aria-hidden="true" />
            <span>{locale === "bn" ? "ছবি নির্বাচন করুন" : "Load Suspect Image"}</span>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => handleFileChange(e.target.files?.[0])}
            />
          </label>
          {fileName && (
            <span className="text-muted text-xs font-mono">
              {fileName} {imgDimensions ? `(${imgDimensions.w}×${imgDimensions.h}px)` : ""}
            </span>
          )}
        </div>
      </div>

      {imageUrl && (
        <>
          {/* 1. Hash Matcher + Provenance Clues */}
          <section className="surface-card rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display flex items-center gap-2 text-lg font-bold">
                <Fingerprint className="brand-text h-5 w-5" aria-hidden="true" />
                {locale === "bn" ? "আর্কাইভ হ্যাশ ম্যাচার (SHA-256 ও dHash)" : "Recycled Media Hash Matcher (SHA-256 + dHash)"}
              </h3>
              <button
                type="button"
                disabled={matching}
                onClick={handleMatchArchive}
                className="brand-bg rounded-md px-4 py-2 text-xs font-bold hover:opacity-90 disabled:opacity-60"
              >
                {matching
                  ? locale === "bn"
                    ? "মেলানো হচ্ছে..."
                    : "Matching..."
                  : locale === "bn"
                  ? "আর্কাইভে খুঁজুন"
                  : "Check Against Archive DB"}
              </button>
            </div>
            <div className="surface-subtle mt-3 grid gap-2 rounded-lg p-3 font-mono text-xs sm:grid-cols-2">
              <div className="break-all">
                <strong>SHA-256:</strong> {sha256 || "—"}
              </div>
              <div>
                <strong>64-bit dHash:</strong> {dhash || "—"}
              </div>
            </div>

            {matches !== null && (
              <div className="mt-4">
                {matches.length === 0 ? (
                  <p className="text-muted text-sm">
                    {locale === "bn"
                      ? `${checkedCount} টি আর্কাইভকৃত ছবির সাথে মিলিয়ে কোনো কাছাকাছি ম্যাচ পাওয়া যায়নি।`
                      : `Checked ${checkedCount} archived evidence records — no SHA-256 or perceptual dHash match (Hamming ≤ 16).`}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {matches.map((m) => (
                      <div key={m.item.id} className="surface-subtle flex flex-wrap items-center justify-between gap-3 rounded-lg p-3 text-xs">
                        <div className="flex items-center gap-3">
                          {m.item.filePath && (
                            <img src={m.item.filePath} alt={m.item.labelEn} className="h-12 w-16 rounded object-cover" />
                          )}
                          <div>
                            <p className="font-bold">{locale === "bn" ? m.item.labelBn : m.item.labelEn}</p>
                            <p className="text-muted font-mono">
                              Hamming distance: {m.hammingDistance} ({m.similarityPercent}% match • {m.confidence})
                            </p>
                          </div>
                        </div>
                        {m.linkedFactCheck && (
                          <div className="flex items-center gap-2">
                            <VerdictBadge verdict={m.linkedFactCheck.verdict} locale={locale} size="xs" short />
                            <a href={`/fact-checks/${m.linkedFactCheck.slug}`} className="brand-text font-bold hover:underline">
                              View Entry
                            </a>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 2. EXIF / XMP / IPTC / C2PA Inspector */}
          <section className="surface-card rounded-xl p-5">
            <h3 className="font-display mb-3 flex items-center gap-2 text-lg font-bold">
              <Sparkles className="brand-text h-5 w-5" aria-hidden="true" />
              {locale === "bn"
                ? "EXIF / XMP / IPTC ও C2PA মেটাডেটা ইন্সপেক্টর"
                : "EXIF / XMP / IPTC / C2PA Metadata Inspector"}
            </h3>

            {provenanceHits.length > 0 && (
              <div className="mb-3 flex items-start gap-2 rounded-lg border border-amber-600/40 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <strong>{locale === "bn" ? "এডিটিং / AI প্রোভিনেন্স চিহ্ন পাওয়া গেছে:" : "Editing / AI provenance strings detected:"}</strong>{" "}
                  {provenanceHits.join(", ")}
                </div>
              </div>
            )}

            {gps && (
              <div className="surface-subtle mb-3 flex flex-wrap items-center gap-2 rounded-lg p-3 text-xs">
                <MapPin className="brand-text h-4 w-4" aria-hidden="true" />
                <span className="font-mono">
                  GPS: {gps.lat.toFixed(6)}, {gps.lon.toFixed(6)}
                </span>
                <a
                  href={`https://www.openstreetmap.org/?mlat=${gps.lat}&mlon=${gps.lon}#map=14/${gps.lat}/${gps.lon}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="brand-text font-bold hover:underline"
                >
                  OpenStreetMap
                </a>
              </div>
            )}

            {exifData ? (
              <div className="table-scroll max-h-72 overflow-y-auto rounded-lg border border-[var(--border-subtle)]" tabIndex={0}>
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-[var(--bg-subtle)]">
                    <tr>
                      <th scope="col" className="px-3 py-2 font-bold">Tag</th>
                      <th scope="col" className="px-3 py-2 font-bold">Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(exifData).slice(0, 60).map(([k, v]) => (
                      <tr key={k} className="border-t border-[var(--border-subtle)]/60">
                        <th scope="row" className="px-3 py-1.5 font-mono font-semibold">{k}</th>
                        <td className="break-all px-3 py-1.5 font-mono text-[11px]">
                          {typeof v === "object" ? JSON.stringify(v) : String(v)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-muted text-sm">
                {locale === "bn"
                  ? "এই ছবিতে কোনো EXIF/XMP ট্যাগ পাওয়া যায়নি (সোশ্যাল মিডিয়ায় আপলোড করলে প্ল্যাটফর্ম সাধারণত মেটাডেটা মুছে ফেলে — এটি ছবি আসল হওয়ার প্রমাণ নয়)।"
                  : "No EXIF/XMP metadata found (social platforms strip metadata on upload — absence alone does not confirm authenticity)."}
              </p>
            )}
          </section>

          {/* 3. Error Level Analysis (ELA) */}
          <section className="surface-card rounded-xl p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-lg font-bold">
                {locale === "bn" ? "Error Level Analysis (ELA) হিটম্যাপ" : "Error Level Analysis (ELA)"}
              </h3>
              <button
                type="button"
                onClick={() => downloadCanvasPng(elaCanvasRef.current, "ela")}
                className="inline-flex items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold hover:border-[var(--brand-primary)]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download ELA PNG
              </button>
            </div>
            <div className="mb-4 grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-semibold">
                JPEG Quality: {elaQuality}%
                <input
                  type="range"
                  min={75}
                  max={95}
                  value={elaQuality}
                  onChange={(e) => setElaQuality(Number(e.target.value))}
                  className="mt-1 w-full"
                />
              </label>
              <label className="block text-xs font-semibold">
                Error Scale: {elaScale}×
                <input
                  type="range"
                  min={2}
                  max={30}
                  value={elaScale}
                  onChange={(e) => setElaScale(Number(e.target.value))}
                  className="mt-1 w-full"
                />
              </label>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <figure>
                <figcaption className="text-muted mb-1 text-xs font-semibold">Original</figcaption>
                <img src={imageUrl} alt="Original suspect upload" className="w-full rounded-lg border border-[var(--border-subtle)]" />
              </figure>
              <figure>
                <figcaption className="text-muted mb-1 text-xs font-semibold">ELA Difference Map</figcaption>
                <canvas ref={elaCanvasRef} className="w-full rounded-lg border border-[var(--border-subtle)] bg-black" />
              </figure>
            </div>
          </section>

          {/* 4. Photocard Side-by-Side & Wipe Slider */}
          <section className="surface-card rounded-xl p-5">
            <h3 className="font-display mb-3 flex items-center gap-2 text-lg font-bold">
              <Layers className="brand-text h-5 w-5" aria-hidden="true" />
              {locale === "bn"
                ? "ফটোকার্ড তুলনা ও ওয়াইপ স্লাইডার"
                : "Photocard Side-by-Side & Wipe Slider"}
            </h3>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-semibold hover:border-[var(--brand-primary)]">
              <span>{locale === "bn" ? "আসল রেফারেন্স ফটোকার্ড আপলোড করুন" : "Load Authentic Reference Card"}</span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    const u = URL.createObjectURL(f);
                    setRefUrl((prev) => {
                      if (prev) URL.revokeObjectURL(prev);
                      return u;
                    });
                  }
                }}
              />
            </label>
            {refUrl && (
              <div className="mt-4 space-y-3">
                <label className="block text-xs font-semibold">
                  Overlay Split: {wipePercent}%
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={wipePercent}
                    onChange={(e) => setWipePercent(Number(e.target.value))}
                    className="mt-1 w-full"
                  />
                </label>
                <div className="relative mx-auto max-w-2xl overflow-hidden rounded-lg border border-[var(--border-subtle)]">
                  <img src={refUrl} alt="Reference outlet card" className="block w-full" />
                  <img
                    src={imageUrl}
                    alt="Suspect card overlay"
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                    style={{ clipPath: `inset(0 ${100 - wipePercent}% 0 0)` }}
                  />
                  <div
                    className="pointer-events-none absolute inset-y-0 w-0.5 bg-amber-400"
                    style={{ left: `${wipePercent}%` }}
                    aria-hidden="true"
                  />
                </div>
              </div>
            )}
          </section>

          {/* 5. Victim-Safety Blur & Redaction Studio */}
          <section className="surface-card rounded-xl p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display flex items-center gap-2 text-lg font-bold">
                <Eraser className="brand-text h-5 w-5" aria-hidden="true" />
                {locale === "bn"
                  ? "ভিকটিম-নিরাপত্তা ব্লার ও রিড্যাকশন স্টুডিও"
                  : "Victim-Safety Blur & Redaction Studio"}
              </h3>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={resetRedaction}
                  className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => downloadCanvasPng(redactCanvasRef.current, "redacted")}
                  className="brand-bg inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-bold"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Export Redacted PNG
                </button>
              </div>
            </div>
            <div className="mb-3 flex flex-wrap items-center gap-4 text-xs">
              <div className="flex gap-1.5">
                {(["mosaic", "blur", "black"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setRedactMode(m)}
                    className={`rounded px-3 py-1 font-bold capitalize ${
                      redactMode === m
                        ? "bg-[#0f4c5c] text-white"
                        : "border border-[var(--border-subtle)] bg-[var(--bg-subtle)]"
                    }`}
                  >
                    {m === "mosaic" ? "Mosaic" : m === "blur" ? "Blur" : "Black Box"}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2 font-semibold">
                Brush: {brushSize}px
                <input
                  type="range"
                  min={16}
                  max={80}
                  value={brushSize}
                  onChange={(e) => setBrushSize(Number(e.target.value))}
                />
              </label>
              <span className="text-muted">
                {locale === "bn"
                  ? "মুখাবয়ব, নাম, ফোন নম্বর বা বিদ্বেষমূলক অংশের ওপর ড্র্যাগ করুন।"
                  : "Click and drag over faces, handles, or slurs to anonymize before exporting."}
              </span>
            </div>
            <canvas
              ref={redactCanvasRef}
              style={{ touchAction: "none" }}
              onPointerDown={(e) => {
                isDrawingRef.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                applyRedactionAt(e);
              }}
              onPointerMove={(e) => {
                if (isDrawingRef.current) applyRedactionAt(e);
              }}
              onPointerUp={() => {
                isDrawingRef.current = false;
              }}
              className="w-full cursor-crosshair rounded-lg border border-[var(--border-subtle)]"
            />
          </section>
        </>
      )}
    </div>
  );
}
