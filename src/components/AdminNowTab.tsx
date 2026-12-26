"use client";

import { useEffect, useState } from "react";
import { Check, Loader2, ExternalLink } from "lucide-react";
import RichTextEditor from "./RichTextEditor";

export default function AdminNowTab() {
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/now")
      .then((r) => r.json())
      .then((j) => {
        if (j.now?.content) setContent(j.now.content);
      })
      .finally(() => setLoading(false));
  }, []);

  const uploadImage = async (file: File): Promise<string | null> => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch("/api/admin/blogs/upload", {
      method: "POST",
      body: formData,
    });
    const json = await res.json();
    return res.ok ? json.url : null;
  };

  const handleSave = async () => {
    setSaving(true);
    setSavedMsg(null);
    try {
      const res = await fetch("/api/admin/now", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      if (res.ok) setSavedMsg("Saved.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold">/now Page</h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Share what you&apos;re currently building, reading, and focused on.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/now"
            target="_blank"
            rel="noreferrer"
            className="h-8 px-3 rounded-md text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5"
          >
            <span>View</span>
            <ExternalLink size={12} />
          </a>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="h-8 px-4 rounded-md bg-zinc-900 dark:bg-zinc-50 text-zinc-50 dark:text-zinc-900 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {saving ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
            <span>{saving ? "Saving..." : "Save /now"}</span>
          </button>
        </div>
      </div>

      {savedMsg && (
        <div className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
          {savedMsg}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-xs font-mono text-zinc-500">Loading...</div>
      ) : (
        <RichTextEditor
          value={content}
          onChange={setContent}
          onUploadImage={uploadImage}
        />
      )}
    </div>
  );
}
