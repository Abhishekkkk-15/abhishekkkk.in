"use client";

import { useEffect, useRef, useState } from "react";
import {
  Plus,
  Trash2,
  Image as ImageIcon,
  Eye,
  Edit3,
  ExternalLink,
  Upload,
  Check,
  Loader2,
} from "lucide-react";
import RichTextEditor from "./RichTextEditor";

interface BlogPostItem {
  _id?: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImage: string;
  tags: string[];
  published: boolean;
  createdAt?: string;
}

const emptyPost: BlogPostItem = {
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  coverImage: "",
  tags: [],
  published: false,
};

export default function AdminBlogManager() {
  const [posts, setPosts] = useState<BlogPostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<BlogPostItem | null>(null);
  const [tagsInput, setTagsInput] = useState("");
  const [preview, setPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const fetchPosts = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/blogs");
      const json = await res.json();
      if (res.ok) setPosts(json.posts || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  const openEditor = (post?: BlogPostItem) => {
    const target = post ? { ...post } : { ...emptyPost };
    setEditing(target);
    setTagsInput((target.tags || []).join(", "));
    setPreview(false);
    setMessage(null);
  };

  const uploadImageFile = async (file: File): Promise<string | null> => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch("/api/admin/blogs/upload", {
      method: "POST",
      body: formData,
    });
    const json = await res.json();
    if (!res.ok) {
      setMessage(json.error || "Image upload failed");
      return null;
    }
    return json.url;
  };

  const handleInsertImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    setUploadingImage(true);
    setMessage(null);
    try {
      const url = await uploadImageFile(file);
      if (url) {
        const snippet = `\n![${file.name.replace(/\.[^/.]+$/, "")}](${url})\n`;
        const ta = textareaRef.current;
        if (ta) {
          const start = ta.selectionStart ?? editing.content.length;
          const end = ta.selectionEnd ?? editing.content.length;
          const next =
            editing.content.slice(0, start) +
            snippet +
            editing.content.slice(end);
          setEditing({ ...editing, content: next });
        } else {
          setEditing({ ...editing, content: editing.content + snippet });
        }
      }
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    setUploadingCover(true);
    setMessage(null);
    try {
      const url = await uploadImageFile(file);
      if (url) setEditing({ ...editing, coverImage: url });
    } finally {
      setUploadingCover(false);
      e.target.value = "";
    }
  };

  const wrapSelection = (before: string, after = "") => {
    if (!editing || !textareaRef.current) return;
    const ta = textareaRef.current;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = editing.content.slice(start, end) || "text";
    const next =
      editing.content.slice(0, start) +
      before +
      selected +
      after +
      editing.content.slice(end);
    setEditing({ ...editing, content: next });
  };

  const handleSavePost = async () => {
    if (!editing || !editing.title.trim()) {
      setMessage("Title is required.");
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const payload = {
        ...editing,
        tags: tagsInput
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      };

      const isNew = !editing._id;
      const res = await fetch(
        isNew ? "/api/admin/blogs" : `/api/admin/blogs/${editing._id}`,
        {
          method: isNew ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        setMessage(json.error || "Failed to save post.");
        return;
      }
      setEditing(json.post);
      setMessage("Saved.");
      await fetchPosts();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this post?")) return;
    await fetch(`/api/admin/blogs/${id}`, { method: "DELETE" });
    if (editing?._id === id) setEditing(null);
    await fetchPosts();
  };

  if (editing) {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setEditing(null)}
            className="text-xs font-mono text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
          >
            ← all posts
          </button>

          <div className="flex items-center gap-2">
            {editing.published && editing.slug && (
              <a
                href={`/blogs/${editing.slug}`}
                target="_blank"
                rel="noreferrer"
                className="h-8 px-3 rounded-md text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5"
              >
                <span>View</span>
                <ExternalLink size={12} />
              </a>
            )}
            <button
              type="button"
              onClick={() =>
                setEditing({ ...editing, published: !editing.published })
              }
              className={`h-8 px-3 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                editing.published
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                  : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
              }`}
            >
              {editing.published ? "Published" : "Draft"}
            </button>
            <button
              type="button"
              onClick={handleSavePost}
              disabled={saving}
              className="h-8 px-4 rounded-md bg-zinc-900 dark:bg-zinc-50 text-zinc-50 dark:text-zinc-900 text-xs font-medium cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              {saving ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
              <span>{saving ? "Saving..." : "Save Post"}</span>
            </button>
          </div>
        </div>

        {message && (
          <div className="text-xs font-mono text-zinc-600 dark:text-zinc-400">
            {message}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Title
            </label>
            <input
              type="text"
              value={editing.title}
              onChange={(e) => {
                const title = e.target.value;
                setEditing({
                  ...editing,
                  title,
                  slug: editing._id
                    ? editing.slug
                    : title
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/^-+|-+$/g, ""),
                });
              }}
              placeholder="Post title..."
              className="h-9 px-3 rounded-md bg-zinc-100/70 dark:bg-zinc-900 text-sm outline-none focus:ring-1 focus:ring-zinc-400"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Slug
            </label>
            <input
              type="text"
              value={editing.slug}
              onChange={(e) =>
                setEditing({ ...editing, slug: e.target.value })
              }
              placeholder="post-slug"
              className="h-9 px-3 rounded-md bg-zinc-100/70 dark:bg-zinc-900 text-sm font-mono outline-none focus:ring-1 focus:ring-zinc-400"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Excerpt
            </label>
            <input
              type="text"
              value={editing.excerpt}
              onChange={(e) =>
                setEditing({ ...editing, excerpt: e.target.value })
              }
              placeholder="Short summary..."
              className="h-9 px-3 rounded-md bg-zinc-100/70 dark:bg-zinc-900 text-sm outline-none focus:ring-1 focus:ring-zinc-400"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Tags (comma separated)
            </label>
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="architecture, systems, notes"
              className="h-9 px-3 rounded-md bg-zinc-100/70 dark:bg-zinc-900 text-sm outline-none focus:ring-1 focus:ring-zinc-400"
            />
          </div>
        </div>

        {/* Cover Image */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
            Cover Image
          </label>
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={editing.coverImage}
              onChange={(e) =>
                setEditing({ ...editing, coverImage: e.target.value })
              }
              placeholder="Paste image URL or upload..."
              className="flex-1 h-9 px-3 rounded-md bg-zinc-100/70 dark:bg-zinc-900 text-sm outline-none focus:ring-1 focus:ring-zinc-400"
            />
            <label className="h-9 px-3 rounded-md bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer">
              <Upload size={13} />
              <span>{uploadingCover ? "Uploading..." : "Upload"}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleCoverUpload}
                className="hidden"
              />
            </label>
          </div>
          {editing.coverImage && (
            <img
              src={editing.coverImage}
              alt="Cover preview"
              className="mt-1 max-h-48 w-auto rounded-md object-cover"
            />
          )}
        </div>

        {/* Rich Text Editor (Tiptap) */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
            Content
          </label>
          <RichTextEditor
            value={editing.content}
            onChange={(html) => setEditing({ ...editing, content: html })}
            onUploadImage={uploadImageFile}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold">Blog Posts</h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Write and publish articles with embedded images.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openEditor()}
          className="h-8 px-3.5 rounded-md bg-zinc-900 dark:bg-zinc-50 text-zinc-50 dark:text-zinc-900 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus size={14} />
          <span>New Post</span>
        </button>
      </div>

      {loading ? (
        <div className="py-12 text-xs font-mono text-zinc-500">
          Loading posts...
        </div>
      ) : posts.length === 0 ? (
        <div className="py-12 text-sm text-zinc-500 dark:text-zinc-400">
          No posts yet. Click &ldquo;New Post&rdquo; to write your first article.
        </div>
      ) : (
        <div className="flex flex-col divide-y divide-zinc-200/70 dark:divide-zinc-800/70">
          {posts.map((post) => (
            <div
              key={post._id}
              className="py-4 flex items-center justify-between gap-4"
            >
              <div
                onClick={() => openEditor(post)}
                className="flex-1 min-w-0 cursor-pointer group"
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium group-hover:underline truncate">
                    {post.title}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                      post.published
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        : "bg-zinc-200/70 dark:bg-zinc-800 text-zinc-500"
                    }`}
                  >
                    {post.published ? "Published" : "Draft"}
                  </span>
                </div>
                <div className="text-xs font-mono text-zinc-500 truncate mt-0.5">
                  /blogs/{post.slug}
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => openEditor(post)}
                  className="p-2 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                  title="Edit"
                >
                  <Edit3 size={14} />
                </button>
                {post._id && (
                  <button
                    type="button"
                    onClick={() => handleDelete(post._id!)}
                    className="p-2 rounded-md text-zinc-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
