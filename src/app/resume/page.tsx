"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

export default function ResumePage() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function renderPdf() {
      try {
        setLoading(true);
        setError(null);

        const pdfjsLib = await import("pdfjs-dist");
        pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

        const loadingTask = pdfjsLib.getDocument({ url: "/api/resume" });
        const pdf = await loadingTask.promise;

        if (cancelled || !containerRef.current) return;
        containerRef.current.innerHTML = "";

        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        const targetWidth = Math.min(window.innerWidth - 32, 860);

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          const page = await pdf.getPage(pageNum);
          if (cancelled || !containerRef.current) return;

          const baseViewport = page.getViewport({ scale: 1 });
          const scale = targetWidth / baseViewport.width;
          const viewport = page.getViewport({ scale: scale * dpr });

          const canvas = document.createElement("canvas");
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          canvas.style.width = `${targetWidth}px`;
          canvas.style.height = `${Math.round(
            (baseViewport.height / baseViewport.width) * targetWidth
          )}px`;
          canvas.className =
            "block bg-white shadow-sm border border-[#e5e5e5] dark:border-[#26262a] rounded-[2px]";

          const ctx = canvas.getContext("2d");
          if (!ctx) continue;

          containerRef.current.appendChild(canvas);

          await page.render({
            canvasContext: ctx,
            viewport,
            canvas,
          }).promise;
        }

        if (!cancelled) setLoading(false);
      } catch (err: any) {
        if (!cancelled) {
          console.error("Failed to render resume:", err);
          setError("Could not load resume.");
          setLoading(false);
        }
      }
    }

    renderPdf();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="min-h-screen py-10 px-4 flex flex-col items-center">
      <div className="w-full max-w-[860px] flex items-center justify-between mb-6 text-sm text-[#5e5e5e] dark:text-[#9e9ea6]">
        <Link
          href="/"
          className="hover:text-[#1a1c1c] dark:hover:text-[#f0f0f2] transition-colors"
        >
          ← back
        </Link>
        <a
          href="/api/resume"
          download="resume.pdf"
          className="hover:text-[#1a1c1c] dark:hover:text-[#f0f0f2] transition-colors"
        >
          download pdf ↓
        </a>
      </div>

      {loading && (
        <div className="py-24 text-sm text-[#5e5e5e] dark:text-[#9e9ea6]">
          rendering resume...
        </div>
      )}

      {error && (
        <div className="py-24 text-sm text-red-500">
          {error}{" "}
          <a href="/api/resume" className="underline">
            open pdf directly
          </a>
        </div>
      )}

      <div ref={containerRef} className="flex flex-col items-center gap-6" />
    </main>
  );
}
