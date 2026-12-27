"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export default function VisitorTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;

    const params = new URLSearchParams(window.location.search);
    const refParam = params.get("utm_source") || params.get("ref") || "";

    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        path: pathname,
        referrer: document.referrer || "",
        refParam,
      }),
    }).catch(() => {});
  }, [pathname]);

  return null;
}
