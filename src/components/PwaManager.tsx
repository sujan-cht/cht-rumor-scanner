"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Download, WifiOff, X } from "lucide-react";
import { useLanguage } from "./LanguageProvider";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const noopSubscribe = () => () => {};

function subscribeOnline(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

export function PwaManager() {
  const { locale } = useLanguage();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  const isOffline = useSyncExternalStore(
    subscribeOnline,
    () => !navigator.onLine,
    () => false
  );

  const isStandalone = useSyncExternalStore(
    noopSubscribe,
    () =>
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true,
    () => true
  );

  const sessionDismissed = useSyncExternalStore(
    noopSubscribe,
    () => {
      try {
        return sessionStorage.getItem("pwa-banner-dismissed") === "1";
      } catch {
        return false;
      }
    },
    () => true
  );

  const showIosHint = useSyncExternalStore(
    noopSubscribe,
    () => {
      const ua = navigator.userAgent.toLowerCase();
      const isIos = /iphone|ipad|ipod/.test(ua);
      const isSafari = /safari/.test(ua) && !/crios|fxios|edgios/.test(ua);
      return isIos && isSafari;
    },
    () => false
  );

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setDeferredPrompt(null);
      setDismissed(true);
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem("pwa-banner-dismissed", "1");
    } catch {
      // ignore
    }
  };

  const shouldShowBanner =
    !isStandalone && !dismissed && !sessionDismissed && (Boolean(deferredPrompt) || showIosHint);

  return (
    <>
      {isOffline && (
        <div
          role="status"
          className="sticky top-0 z-50 flex items-center justify-center gap-2 bg-amber-700 px-4 py-1.5 text-xs font-bold text-white"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            {locale === "bn"
              ? "আপনি অফলাইনে আছেন — সংরক্ষিত পৃষ্ঠা ও ব্রাউজার টুল কাজ করবে"
              : "You are offline — cached pages & local tools remain available"}
          </span>
        </div>
      )}

      {shouldShowBanner && (
        <div className="no-print fixed right-3 bottom-20 left-3 z-40 mx-auto max-w-md md:right-5 md:bottom-5 md:left-auto">
          <div className="surface-card flex items-center gap-3 rounded-2xl border-[var(--brand-primary)]/30 p-3 shadow-lg backdrop-blur-md">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/icon-192.png"
              alt="CHT Rumor Scanner app icon"
              className="h-10 w-10 shrink-0 rounded-xl"
            />
            <div className="min-w-0 flex-1 text-xs">
              <p className="font-display font-bold leading-tight text-[var(--ink-primary)]">
                {locale === "bn" ? "অ্যাপ হিসেবে ইনস্টল করুন" : "Install as App"}
              </p>
              <p className="text-muted mt-0.5 leading-snug">
                {deferredPrompt
                  ? locale === "bn"
                    ? "দ্রুত যাচাই ও সরাসরি শেয়ার-রিপোর্টের জন্য হোম স্ক্রিনে রাখুন।"
                    : "Add to your home screen for one-tap verification & share reporting."
                  : locale === "bn"
                  ? "Safari-তে Share → Add to Home Screen ট্যাপ করুন।"
                  : "In Safari, tap Share → Add to Home Screen."}
              </p>
            </div>
            {deferredPrompt && (
              <button
                type="button"
                onClick={handleInstall}
                className="brand-bg inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                {locale === "bn" ? "ইনস্টল" : "Install"}
              </button>
            )}
            <button
              type="button"
              onClick={handleDismiss}
              aria-label={locale === "bn" ? "বন্ধ করুন" : "Dismiss install prompt"}
              className="text-muted inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg hover:bg-[var(--bg-subtle)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
