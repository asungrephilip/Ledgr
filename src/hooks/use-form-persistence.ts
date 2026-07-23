"use client";

import { useState, useEffect } from "react";

const FORM_STORAGE_PREFIX = "ledgr_form_";

export function useFormPersistence<T extends Record<string, string>>(
  pagePath: string,
  defaults?: T
) {
  const key = `${FORM_STORAGE_PREFIX}${pagePath}`;

  const [values, setValues] = useState<T>(() => {
    if (typeof window === "undefined") return defaults || ({} as T);
    try {
      const saved = localStorage.getItem(key);
      if (saved) {
        const parsed = JSON.parse(saved) as T & { _ts?: number };
        if (parsed._ts && Date.now() - parsed._ts < 24 * 60 * 60 * 1000) {
          const { _ts: _, ...rest } = parsed;
          return rest as T;
        }
      }
    } catch {}
    return defaults || ({} as T);
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const toSave: Record<string, unknown> = { ...values, _ts: Date.now() };
      localStorage.setItem(key, JSON.stringify(toSave));
    } catch {}
  }, [values, key]);

  const update = (field: string, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
  };

  const clear = () => {
    try {
      localStorage.removeItem(key);
    } catch {}
    setValues(defaults || ({} as T));
  };

  return { values, update, clear };
}
