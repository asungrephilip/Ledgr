"use client";

import { useEffect, useRef, useCallback } from "react";
import { useSession, signOut } from "next-auth/react";

const STORAGE_KEY = "ledgr_session_state";

export function saveSessionState() {
  const path = window.location.pathname;
  const formState: Record<string, string> = {};

  const form = document.querySelector("form");
  if (form) {
    const formData = new FormData(form);
    formData.forEach((value, key) => {
      if (typeof value === "string") {
        formState[key] = value;
      }
    });
  }

  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ path, formState, timestamp: Date.now() })
    );
  } catch {}
}

export function getSavedSessionState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const state = JSON.parse(raw);
    if (Date.now() - state.timestamp > 60 * 60 * 1000) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return state;
  } catch {
    return null;
  }
}

export function clearSavedSessionState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {}
}

export function InactivityProvider({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const logout = useCallback(() => {
    saveSessionState();
    signOut({ callbackUrl: "/login" });
  }, []);

  const resetTimer = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    if (status !== "authenticated" || !session?.user?.sessionTimeout) return;

    const timeoutMs = session.user.sessionTimeout * 60 * 1000;
    timeoutRef.current = setTimeout(logout, timeoutMs);
  }, [status, session?.user?.sessionTimeout, logout]);

  useEffect(() => {
    if (status !== "authenticated") return;

    resetTimer();

    const events = ["mousedown", "keydown", "scroll", "touchstart"];
    events.forEach((event) => document.addEventListener(event, resetTimer, { passive: true }));

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      events.forEach((event) => document.removeEventListener(event, resetTimer));
    };
  }, [status, resetTimer]);

  return <>{children}</>;
}
