"use client";

import { startTransition, useEffect, useOptimistic, useState } from "react";
import { useI18n } from "@/components/i18n-provider";

export function OptimisticBookmark({ id, label }: { id: string; label: string }) {
  const { dictionary: t } = useI18n();
  const storageKey = `radio-pacis-bookmark:${id}`;
  const [saved, setSaved] = useState(false);
  const [optimisticSaved, setOptimisticSaved] = useOptimistic(saved, (_current, next: boolean) => next);

  useEffect(() => {
    const task = window.setTimeout(() => {
      try { setSaved(localStorage.getItem(storageKey) === "1"); } catch {}
    }, 0);
    return () => window.clearTimeout(task);
  }, [storageKey]);

  function toggle() {
    const next = !optimisticSaved;
    startTransition(() => {
      setOptimisticSaved(next);
      setSaved(next);
      try { localStorage.setItem(storageKey, next ? "1" : "0"); } catch {}
    });
  }

  return <button className={`optimistic-bookmark ${optimisticSaved ? "saved" : ""}`} type="button" onClick={toggle} aria-pressed={optimisticSaved} aria-label={`${optimisticSaved ? t.common.remove : t.common.save} ${label}`}>
    <span aria-hidden="true">{optimisticSaved ? "★" : "☆"}</span>{optimisticSaved ? t.common.saved : t.common.save}
  </button>;
}
