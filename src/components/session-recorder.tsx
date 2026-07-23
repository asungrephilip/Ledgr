"use client";

import { useEffect, useRef } from "react";
import { useSession } from "next-auth/react";

export function SessionRecorder() {
  const { data: session, status } = useSession();
  const recorded = useRef(false);

  useEffect(() => {
    if (status === "authenticated" && session?.user && !recorded.current) {
      recorded.current = true;
      fetch("/api/sessions", { method: "POST" }).catch(() => {});
    }
  }, [status, session]);

  return null;
}
