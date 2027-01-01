"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { EditorialFactCheck } from "@/lib/editorial-types";

const SAVED_KEY = "cht_fc_saved_items_v1";
const DATA_SAVER_KEY = "cht_fc_data_saver_v1";

const listeners = new Set<() => void>();
function emit() {
  for (const fn of listeners) fn();
}
function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

let cachedSavedRaw: string | null = null;
let cachedSavedParsed: EditorialFactCheck[] = [];

function getSavedSnapshot(): EditorialFactCheck[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SAVED_KEY) || "[]";
    if (raw === cachedSavedRaw) return cachedSavedParsed;
    cachedSavedRaw = raw;
    const parsed = JSON.parse(raw);
    cachedSavedParsed = Array.isArray(parsed) ? (parsed as EditorialFactCheck[]) : [];
    return cachedSavedParsed;
  } catch {
    return [];
  }
}

const EMPTY_SAVED: EditorialFactCheck[] = [];
function getServerSavedSnapshot(): EditorialFactCheck[] {
  return EMPTY_SAVED;
}

function getDataSaverSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(DATA_SAVER_KEY) === "1";
  } catch {
    return false;
  }
}

interface EditorialContextValue {
  dataSaver: boolean;
  toggleDataSaver: () => void;
  savedItems: EditorialFactCheck[];
  isSaved: (id: string) => boolean;
  toggleSave: (item: EditorialFactCheck) => void;
  savedOpen: boolean;
  setSavedOpen: (open: boolean) => void;
  shareTarget: EditorialFactCheck | null;
  openShareStudio: (item: EditorialFactCheck) => void;
  closeShareStudio: () => void;
}

const EditorialContext = createContext<EditorialContextValue>({
  dataSaver: false,
  toggleDataSaver: () => {},
  savedItems: [],
  isSaved: () => false,
  toggleSave: () => {},
  savedOpen: false,
  setSavedOpen: () => {},
  shareTarget: null,
  openShareStudio: () => {},
  closeShareStudio: () => {},
});

export function EditorialProvider({ children }: { children: ReactNode }) {
  const savedItems = useSyncExternalStore(subscribe, getSavedSnapshot, getServerSavedSnapshot);
  const dataSaver = useSyncExternalStore(subscribe, getDataSaverSnapshot, () => false);
  const [savedOpen, setSavedOpen] = useState(false);
  const [shareTarget, setShareTarget] = useState<EditorialFactCheck | null>(null);

  const toggleDataSaver = useCallback(() => {
    try {
      const current = window.localStorage.getItem(DATA_SAVER_KEY) === "1";
      window.localStorage.setItem(DATA_SAVER_KEY, current ? "0" : "1");
      emit();
    } catch {
      // ignore storage errors
    }
  }, []);

  const isSaved = useCallback(
    (id: string) => savedItems.some((item) => item.id === id),
    [savedItems]
  );

  const toggleSave = useCallback((item: EditorialFactCheck) => {
    try {
      const current = getSavedSnapshot();
      const exists = current.some((x) => x.id === item.id);
      const next = exists ? current.filter((x) => x.id !== item.id) : [item, ...current].slice(0, 60);
      const raw = JSON.stringify(next);
      window.localStorage.setItem(SAVED_KEY, raw);
      cachedSavedRaw = raw;
      cachedSavedParsed = next;
      emit();
    } catch {
      // ignore storage errors
    }
  }, []);

  const openShareStudio = useCallback((item: EditorialFactCheck) => {
    setShareTarget(item);
  }, []);

  const closeShareStudio = useCallback(() => {
    setShareTarget(null);
  }, []);

  // Global Esc handler for drawers/modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (shareTarget) setShareTarget(null);
        else if (savedOpen) setSavedOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [savedOpen, shareTarget]);

  return (
    <EditorialContext.Provider
      value={{
        dataSaver,
        toggleDataSaver,
        savedItems,
        isSaved,
        toggleSave,
        savedOpen,
        setSavedOpen,
        shareTarget,
        openShareStudio,
        closeShareStudio,
      }}
    >
      {children}
    </EditorialContext.Provider>
  );
}

export function useEditorial() {
  return useContext(EditorialContext);
}
