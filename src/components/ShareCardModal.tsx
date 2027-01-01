"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, Share2, X } from "lucide-react";
import { useEditorial } from "./EditorialProvider";
import { useLanguage } from "./LanguageProvider";
import {
  formatShareSummary,
  renderShareCardCanvas,
  type ShareCardRatio,
  type ShareCardTemplate,
} from "@/utils/shareCardCanvas";

export function ShareCardModal() {
  const { shareTarget, closeShareStudio } = useEditorial();
  const { locale } = useLanguage();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [template, setTemplate] = useState<ShareCardTemplate>("split_paper");
  const [ratio, setRatio] = useState<ShareCardRatio>("square");
  const [copied, setCopied] = useState(false);
  const [rendering, setRendering] = useState(false);

  useEffect(() => {
    if (!shareTarget || !canvasRef.current) return;
    let active = true;
    const render = async () => {
      setRendering(true);
      await renderShareCardCanvas(canvasRef.current!, shareTarget, {
        template,
        ratio,
        locale,
      });
      if (active) setRendering(false);
    };
    void render();
    return () => {
      active = false;
    };
  }, [shareTarget, template, ratio, locale]);

  if (!shareTarget) return null;

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://chtrumorscanner.jumphul.com";
  const pageUrl = `${origin}/fact-checks/${shareTarget.slug}`;
  const summaryText = formatShareSummary(shareTarget, locale, origin);

  const handleDownloadPng = () => {
    if (!canvasRef.current) return;
    const link = document.createElement("a");
    link.download = `cht-fact-check-${shareTarget.slug}-${ratio}.png`;
    link.href = canvasRef.current.toDataURL("image/png");
    link.click();
  };

  const handleNativeShare = async () => {
    if (!canvasRef.current) return;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        const blob = await new Promise<Blob | null>((res) =>
          canvasRef.current!.toBlob(res, "image/png")
        );
        if (blob) {
          const file = new File([blob], `cht-fact-check-${shareTarget.slug}.png`, {
            type: "image/png",
          });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: locale === "bn" ? shareTarget.titleBn : shareTarget.titleEn,
              text: summaryText,
              files: [file],
            });
            return;
          }
        }
        await navigator.share({
          title: locale === "bn" ? shareTarget.titleBn : shareTarget.titleEn,
          text: summaryText,
          url: pageUrl,
        });
      } catch {
        // user cancelled
      }
    } else {
      handleDownloadPng();
    }
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const waHref = `https://wa.me/?text=${encodeURIComponent(summaryText)}`;
  const fbHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}`;
  const msgHref = `https://www.facebook.com/dialog/send?link=${encodeURIComponent(pageUrl)}&redirect_uri=${encodeURIComponent(pageUrl)}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-[2px] sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={locale === "bn" ? "সোশ্যাল শেয়ার কার্ড স্টুডিও" : "Social Share Card Studio"}
      onClick={closeShareStudio}
    >
      <div
        className="surface-card max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl p-4 shadow-xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h2 className="text-lg font-bold sm:text-xl">
              {locale === "bn" ? "সোশ্যাল শেয়ার কার্ড স্টুডিও" : "Social Share Card Studio"}
            </h2>
            <p className="text-muted text-xs">
              {locale === "bn"
                ? "হাই-ডিপিআই (2x Retina) Anek Bangla ফ্যাক্ট-চেক কার্ড — ফেসবুক, হোয়াটসঅ্যাপ ও এক্স-এর জন্য"
                : "High-DPI (2x Retina) editorial cards crafted for Facebook, WhatsApp & X"}
            </p>
          </div>
          <button
            type="button"
            onClick={closeShareStudio}
            aria-label={locale === "bn" ? "বন্ধ করুন" : "Close modal"}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid gap-5 lg:grid-cols-12">
          {/* Canvas Preview */}
          <div className="flex flex-col items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 lg:col-span-7">
            <canvas
              ref={canvasRef}
              className={`max-h-[420px] w-auto max-w-full rounded-lg shadow-sm transition ${
                rendering ? "opacity-60" : "opacity-100"
              }`}
            />
          </div>

          {/* Controls & Share Actions */}
          <div className="flex flex-col justify-between gap-4 lg:col-span-5">
            <div className="space-y-4">
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[var(--ink-secondary)]">
                  {locale === "bn" ? "ডিজাইন টেমপ্লেট" : "Card Template"}
                </p>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    {
                      id: "split_paper" as const,
                      bn: "ওয়ার্ম-পেপার স্প্লিট ফ্যাক্ট (প্রস্তাবিত)",
                      en: "Warm-Paper Split-Fact Card",
                    },
                    {
                      id: "dark_photo" as const,
                      bn: "ডার্ক ফটো ওভারলে + গুজব স্ট্যাম্প",
                      en: "Editorial Dark Photo Overlay",
                    },
                    {
                      id: "whatsapp_alert" as const,
                      bn: "মিনিমাল আর্জেন্ট হোয়াটসঅ্যাপ অ্যালার্ট",
                      en: "Minimal Urgent WhatsApp Alert",
                    },
                  ].map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setTemplate(tpl.id)}
                      className={`min-h-11 rounded-xl border px-3.5 py-2 text-left text-xs font-semibold transition ${
                        template === tpl.id
                          ? "border-[#0F4C5C] bg-[#0F4C5C]/10 text-[#0F4C5C] dark:border-[#38BDF8] dark:bg-[#38BDF8]/15 dark:text-[#38BDF8]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)]"
                      }`}
                    >
                      {locale === "bn" ? tpl.bn : tpl.en}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[var(--ink-secondary)]">
                  {locale === "bn" ? "সাইজ / অনুপাত" : "Aspect Ratio"}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRatio("square")}
                    className={`min-h-11 rounded-xl border px-3 text-xs font-semibold ${
                      ratio === "square"
                        ? "brand-bg border-[#0F4C5C]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-card)]"
                    }`}
                  >
                    1:1 (1080×1080)
                  </button>
                  <button
                    type="button"
                    onClick={() => setRatio("landscape")}
                    className={`min-h-11 rounded-xl border px-3 text-xs font-semibold ${
                      ratio === "landscape"
                        ? "brand-bg border-[#0F4C5C]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-card)]"
                    }`}
                  >
                    1.91:1 (1200×630)
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-2 border-t border-[var(--border-subtle)] pt-4">
              <button
                type="button"
                onClick={handleDownloadPng}
                className="brand-bg inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>{locale === "bn" ? "PNG ডাউনলোড করুন" : "Download PNG"}</span>
              </button>

              <button
                type="button"
                onClick={handleNativeShare}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 text-sm font-semibold hover:bg-[var(--bg-subtle)]"
              >
                <Share2 className="h-4 w-4" aria-hidden="true" />
                <span>{locale === "bn" ? "শেয়ার করুন (ডিভাইস)" : "Share via Device"}</span>
              </button>

              <div className="grid grid-cols-3 gap-2 pt-1 text-xs font-semibold">
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[#6EE7B7] bg-[#ECFDF5] px-2 text-[#047857] hover:opacity-90 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                >
                  WhatsApp
                </a>
                <a
                  href={fbHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[#7DD3FC] bg-[#F0F9FF] px-2 text-[#0369A1] hover:opacity-90 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300"
                >
                  Facebook
                </a>
                <a
                  href={msgHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[#C4B5FD] bg-[#F5F3FF] px-2 text-[#6D28D9] hover:opacity-90 dark:border-violet-800 dark:bg-violet-950/40 dark:text-violet-300"
                >
                  Messenger
                </a>
              </div>

              <button
                type="button"
                onClick={handleCopySummary}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 text-xs font-bold hover:border-[var(--brand-primary)]"
              >
                {copied ? <Check className="h-4 w-4 text-[#047857]" /> : <Copy className="h-4 w-4" />}
                <span>
                  {copied
                    ? locale === "bn"
                      ? "সারাংশ কপি হয়েছে"
                      : "Summary Copied"
                    : locale === "bn"
                    ? "সারাংশ কপি করুন (কমেন্টের জন্য)"
                    : "Copy Summary"}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
