"use client";

import { useEffect } from "react";

/** Enregistre le service worker minimal (installation seulement, aucun cache de contenu). */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
  }, []);
  return null;
}
