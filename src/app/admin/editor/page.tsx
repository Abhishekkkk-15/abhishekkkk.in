"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Save,
  LogOut,
  ExternalLink,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Sun,
  Moon,
  User,
  Briefcase,
  FolderGit2,
  GitCommit,
  ShieldCheck,
  Key,
  Upload,
  Loader2,
  GripVertical,
  ArrowUp,
  ArrowDown,
  X,
  Edit3,
  FileText,
  Clock,
  BarChart3,
} from "lucide-react";
import AdminBlogManager from "@/components/AdminBlogManager";
import AdminNowTab from "@/components/AdminNowTab";
import AdminAnalyticsTab from "@/components/AdminAnalyticsTab";
import type { IPortfolioData } from "@/models/Portfolio";
import { useModeAnimation, ThemeAnimationType } from "react-theme-switch-animation";

type TabKey = "profile" | "experience" | "projects" | "blogs" | "now" | "activity" | "analytics" | "security";

export default function EditorPage() {
  const router = useRouter();
  const [data, setData] = useState<IPortfolioData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>("profile");
  const [draggedProjectIndex, setDraggedProjectIndex] = useState<number | null>(null);
  const [editingProjectIndex, setEditingProjectIndex] = useState<number | null>(null);

  // Dark/Light Mode State with react-theme-switch-animation
  const { ref: themeToggleRef, toggleSwitchTheme, isDarkMode } = useModeAnimation({
    animationType: ThemeAnimationType.BLUR_CIRCLE,
    blurAmount: 2.5,
    duration: 650,
  });
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Security & Password Change State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Resume PDF Direct Upload State
  const [uploadingResume, setUploadingResume] = useState(false);
  const [resumeUploadStatus, setResumeUploadStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setEditingProjectIndex(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);


  useEffect(() => {
    async function loadPortfolio() {
      try {
        const res = await fetch("/api/admin/portfolio");
        if (res.status === 401) {
          router.push("/admin/login");
          return;
        }
        const json = await res.json();
        setData(json);
      } catch {
        setStatusMessage({
          type: "error",
          text: "failed to load portfolio data.",
        });
      } finally {
        setLoading(false);
      }
    }
    loadPortfolio();
  }, [router]);

  const handleSave = async () => {
    if (!data) return;
    setSaving(true);
    setStatusMessage(null);

    try {
      const res = await fetch("/api/admin/portfolio", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || "Save failed");
      }

      setStatusMessage({
        type: "success",
        text: "portfolio changes published successfully.",
      });
      setTimeout(() => setStatusMessage(null), 4000);
    } catch (err: any) {
      setStatusMessage({
        type: "error",
        text: err.message || "an unexpected error occurred while saving.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/admin/auth/logout", { method: "POST" });
      router.push("/admin/login");
      router.refresh();
    } catch (err) {
      console.error("Logout error:", err);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordStatus(null);

    if (newPassword !== confirmPassword) {
      setPasswordStatus({
        type: "error",
        text: "new passwords do not match.",
      });
      return;
    }

    if (newPassword.length < 8) {
      setPasswordStatus({
        type: "error",
        text: "new password must be at least 8 characters long.",
      });
      return;
    }

    setPasswordSaving(true);
    try {
      const res = await fetch("/api/admin/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Password change failed");
      }

      setPasswordStatus({
        type: "success",
        text: "admin password successfully updated.",
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => setPasswordStatus(null), 4000);
    } catch (err: any) {
      setPasswordStatus({
        type: "error",
        text: err.message || "failed to update password.",
      });
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleResumeFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (
      !file.name.toLowerCase().endsWith(".pdf") &&
      file.type !== "application/pdf"
    ) {
      setResumeUploadStatus({
        type: "error",
        text: "only pdf documents (.pdf) can be uploaded.",
      });
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setResumeUploadStatus({
        type: "error",
        text: "file exceeds 15mb maximum limit.",
      });
      return;
    }

    setUploadingResume(true);
    setResumeUploadStatus(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/admin/resume/upload", {
        method: "POST",
        body: formData,
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "failed to upload resume.");
      }

      if (data) {
        setData({
          ...data,
          profile: {
            ...data.profile,
            resumeUrl: json.url,
          },
        });
      }

      const kb = Math.round(json.size / 1024);
      setResumeUploadStatus({
        type: "success",
        text: `uploaded "${json.filename}" (${kb} KB) successfully.`,
      });
      setTimeout(() => setResumeUploadStatus(null), 5000);
    } catch (err: any) {
      setResumeUploadStatus({
        type: "error",
        text: err.message || "failed to upload resume.",
      });
    } finally {
      setUploadingResume(false);
      e.target.value = "";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f9f9f9] dark:bg-[#0d0d0e] flex flex-col items-center justify-center font-mono text-xs text-[#5e5e5e] dark:text-[#9e9ea6]">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
          <span>authenticating cms session...</span>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const moveProject = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex || toIndex < 0 || toIndex >= data.projects.length) return;
    const projects = [...data.projects];
    const [movedProject] = projects.splice(fromIndex, 1);
    projects.splice(toIndex, 0, movedProject);
    setData({ ...data, projects });
  };

  const tabs: Array<{ id: TabKey; label: string; icon: any }> = [
    { id: "profile", label: "profile & bio", icon: User },
    { id: "experience", label: "trajectory", icon: Briefcase },
    { id: "projects", label: "projects & engines", icon: FolderGit2 },
    { id: "blogs", label: "blogs", icon: FileText },
    { id: "now", label: "now page", icon: Clock },
    { id: "activity", label: "github activity", icon: GitCommit },
    { id: "analytics", label: "analytics", icon: BarChart3 },
    { id: "security", label: "security", icon: ShieldCheck },
  ];

  const activeTabLabel = tabs.find((t) => t.id === activeTab)?.label || "profile";

  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50 antialiased flex">
      {/* SHADCN-STYLE LEFT SIDEBAR */}
      <aside className="w-64 shrink-0 hidden md:flex flex-col bg-zinc-100/60 dark:bg-zinc-900/40 sticky top-0 h-screen">
        {/* Sidebar Brand */}
        <div className="h-14 px-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-md bg-zinc-900 dark:bg-zinc-100 text-zinc-50 dark:text-zinc-900 flex items-center justify-center font-mono text-xs font-bold">
              {(data.profile.shortName || "a")[0].toUpperCase()}
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-semibold tracking-tight leading-none">
                {data.profile.shortName || "abhishek"}
              </span>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Portfolio CMS
              </span>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Live
          </span>
        </div>

        {/* Sidebar Navigation */}
        <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-1">
          <div className="px-2 py-1.5 text-[11px] font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
            Content
          </div>
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full px-3 py-2 rounded-md text-sm flex items-center gap-2.5 transition-colors cursor-pointer ${
                  isActive
                    ? "bg-zinc-100 dark:bg-zinc-800/80 text-zinc-900 dark:text-zinc-50 font-medium"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50 hover:bg-zinc-100/60 dark:hover:bg-zinc-800/40"
                }`}
              >
                <Icon size={15} />
                <span className="capitalize">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Sidebar Footer */}
        <div className="p-3 flex flex-col gap-1">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="w-full px-3 py-2 rounded-md text-sm text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50 hover:bg-zinc-100/60 dark:hover:bg-zinc-800/40 flex items-center justify-between transition-colors"
          >
            <span>View Live Site</span>
            <ExternalLink size={14} />
          </a>
          <div className="flex items-center gap-1 pt-1">
            <button
              ref={themeToggleRef as any}
              type="button"
              onClick={toggleSwitchTheme}
              aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
              className="flex-1 px-3 py-2 rounded-md text-xs text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50 hover:bg-zinc-100/60 dark:hover:bg-zinc-800/40 flex items-center gap-2 transition-colors cursor-pointer"
            >
              {mounted && isDarkMode ? <Sun size={14} /> : <Moon size={14} />}
              <span>{mounted && isDarkMode ? "Light" : "Dark"}</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out of CMS"
              className="px-3 py-2 rounded-md text-xs text-zinc-600 dark:text-zinc-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <LogOut size={14} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* RIGHT CONTENT SHELL */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Utility Bar */}
        <header className="sticky top-0 z-40 h-14 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="text-zinc-500 dark:text-zinc-400 hidden sm:inline">
              Dashboard
            </span>
            <span className="text-zinc-400 dark:text-zinc-600 hidden sm:inline">
              /
            </span>
            <span className="font-medium capitalize truncate">
              {activeTabLabel}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Mobile Tab Select */}
            <select
              value={activeTab}
              onChange={(e) => setActiveTab(e.target.value as TabKey)}
              className="md:hidden h-8 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2 text-xs font-medium"
            >
              {tabs.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="h-8 px-3.5 rounded-md bg-zinc-900 dark:bg-zinc-50 hover:bg-zinc-800 dark:hover:bg-zinc-200 text-zinc-50 dark:text-zinc-900 text-xs font-medium transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shadow-xs"
            >
              <Save size={13} />
              <span>{saving ? "Saving..." : "Save Changes"}</span>
            </button>
          </div>
        </header>

        {/* Status Notification */}
        {statusMessage && (
          <div className="w-full px-6 sm:px-10 pt-4">
            <div
              className={`p-3 rounded-md text-xs flex items-center gap-2 border ${
                statusMessage.type === "success"
                  ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-300"
                  : "bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900/50 text-red-800 dark:text-red-300"
              }`}
            >
              {statusMessage.type === "success" ? (
                <CheckCircle2 size={15} className="shrink-0" />
              ) : (
                <AlertCircle size={15} className="shrink-0" />
              )}
              <span>{statusMessage.text}</span>
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <main className="flex-1 w-full px-6 sm:px-10 py-6 sm:py-8">
        
        {/* ========================================================= */}
        {/* TAB 1: PROFILE & BIO                                     */}
        {/* ========================================================= */}
        {activeTab === "profile" && (
          <div className="space-y-6">
            <div className="space-y-1">
              <h2 className="font-serif text-2xl sm:text-3xl font-normal lowercase tracking-tight text-[#1a1c1c] dark:text-[#f0f0f2]">
                profile &amp; bio
              </h2>
              <p className="text-sm font-sans text-[#5e5e5e] dark:text-[#9e9ea6]">
                manage your core identity, editorial headline, ethos paragraphs, and public handles.
              </p>
            </div>

            <div className="bg-transparent p-6 sm:p-8 space-y-6 shadow-2xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 font-mono text-xs">
                {/* Full Name */}
                <div className="space-y-1.5">
                  <label className="text-[#5e5e5e] dark:text-[#9e9ea6] lowercase block">
                    full name
                  </label>
                  <input
                    type="text"
                    value={data.profile.name}
                    onChange={(e) =>
                      setData({
                        ...data,
                        profile: { ...data.profile, name: e.target.value },
                      })
                    }
                    className="w-full bg-[#f9f9f9] dark:bg-[#19191c] border border-[#E5E5E5] dark:border-[#26262a] text-[#1a1c1c] dark:text-[#f0f0f2] px-3.5 py-2.5 rounded-lg text-sm font-sans focus:outline-none focus:border-black dark:focus:border-white transition-colors"
                  />
                </div>

                {/* Short Name */}
                <div className="space-y-1.5">
                  <label className="text-[#5e5e5e] dark:text-[#9e9ea6] lowercase block">
                    short name / brandmark
                  </label>
                  <input
                    type="text"
                    value={data.profile.shortName || "abhishek"}
                    onChange={(e) =>
                      setData({
                        ...data,
                        profile: { ...data.profile, shortName: e.target.value },
                      })
                    }
                    className="w-full bg-[#f9f9f9] dark:bg-[#19191c] border border-[#E5E5E5] dark:border-[#26262a] text-[#1a1c1c] dark:text-[#f0f0f2] px-3.5 py-2.5 rounded-lg text-sm font-sans focus:outline-none focus:border-black dark:focus:border-white transition-colors"
                  />
                </div>

                {/* Lead Headline Statement */}
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-[#5e5e5e] dark:text-[#9e9ea6] lowercase block">
                    editorial headline statement
                  </label>
                  <textarea
                    rows={2}
                    value={data.profile.headline}
                    onChange={(e) =>
                      setData({
                        ...data,
                        profile: { ...data.profile, headline: e.target.value },
                      })
                    }
                    placeholder="i do applied ai & systems engineering, & build the autonomous agents & inference runtimes that serve them."
                    className="w-full bg-[#f9f9f9] dark:bg-[#19191c] border border-[#E5E5E5] dark:border-[#26262a] text-[#1a1c1c] dark:text-[#f0f0f2] px-3.5 py-2.5 rounded-lg text-sm font-serif focus:outline-none focus:border-black dark:focus:border-white transition-colors"
                  />
                </div>

                {/* Tagline / Subtitle */}
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-[#5e5e5e] dark:text-[#9e9ea6] lowercase block">
                    tagline / focus domains
                  </label>
                  <input
                    type="text"
                    value={data.profile.tagline || ""}
                    placeholder="Autonomous AI Agents · Distributed Systems · Developer Tooling"
                    onChange={(e) =>
                      setData({
                        ...data,
                        profile: { ...data.profile, tagline: e.target.value },
                      })
                    }
                    className="w-full bg-[#f9f9f9] dark:bg-[#19191c] border border-[#E5E5E5] dark:border-[#26262a] text-[#1a1c1c] dark:text-[#f0f0f2] px-3.5 py-2.5 rounded-lg text-sm font-sans focus:outline-none focus:border-black dark:focus:border-white transition-colors"
                  />
                </div>

                {/* Email */}
                <div className="space-y-1.5">
                  <label className="text-[#5e5e5e] dark:text-[#9e9ea6] lowercase block">
                    contact email
                  </label>
                  <input
                    type="email"
                    value={data.profile.email}
                    onChange={(e) =>
                      setData({
                        ...data,
                        profile: { ...data.profile, email: e.target.value },
                      })
                    }
                    className="w-full bg-[#f9f9f9] dark:bg-[#19191c] border border-[#E5E5E5] dark:border-[#26262a] text-[#1a1c1c] dark:text-[#f0f0f2] px-3.5 py-2.5 rounded-lg text-sm font-sans focus:outline-none focus:border-black dark:focus:border-white transition-colors"
                  />
                </div>

                {/* Location */}
                <div className="space-y-1.5">
                  <label className="text-[#5e5e5e] dark:text-[#9e9ea6] lowercase block">
                    location / timezone
                  </label>
                  <input
                    type="text"
                    value={data.profile.location}
                    placeholder="Jaipur, India · Remote"
                    onChange={(e) =>
                      setData({
                        ...data,
                        profile: { ...data.profile, location: e.target.value },
                      })
                    }
                    className="w-full bg-[#f9f9f9] dark:bg-[#19191c] border border-[#E5E5E5] dark:border-[#26262a] text-[#1a1c1c] dark:text-[#f0f0f2] px-3.5 py-2.5 rounded-lg text-sm font-sans focus:outline-none focus:border-black dark:focus:border-white transition-colors"
                  />
                </div>

                {/* GitHub URL */}
                <div className="space-y-1.5">
                  <label className="text-[#5e5e5e] dark:text-[#9e9ea6] lowercase block">
                    github profile url
                  </label>
                  <input
                    type="text"
                    value={data.profile.socials?.github || ""}
                    placeholder="https://github.com/..."
                    onChange={(e) =>
                      setData({
                        ...data,
                        profile: {
                          ...data.profile,
                          socials: {
                            ...(data.profile.socials || {}),
                            github: e.target.value,
                            linkedin: data.profile.socials?.linkedin || "",
                          },
                        },
                      })
                    }
                    className="w-full bg-[#f9f9f9] dark:bg-[#19191c] border border-[#E5E5E5] dark:border-[#26262a] text-[#1a1c1c] dark:text-[#f0f0f2] px-3.5 py-2.5 rounded-lg text-sm font-sans focus:outline-none focus:border-black dark:focus:border-white transition-colors"
                  />
                </div>

                {/* LinkedIn URL */}
                <div className="space-y-1.5">
                  <label className="text-[#5e5e5e] dark:text-[#9e9ea6] lowercase block">
                    linkedin url
                  </label>
                  <input
                    type="text"
                    value={data.profile.socials?.linkedin || ""}
                    placeholder="https://linkedin.com/in/..."
                    onChange={(e) =>
                      setData({
                        ...data,
                        profile: {
                          ...data.profile,
                          socials: {
                            ...(data.profile.socials || {}),
                            linkedin: e.target.value,
                            github: data.profile.socials?.github || "",
                          },
                        },
                      })
                    }
                    className="w-full bg-[#f9f9f9] dark:bg-[#19191c] border border-[#E5E5E5] dark:border-[#26262a] text-[#1a1c1c] dark:text-[#f0f0f2] px-3.5 py-2.5 rounded-lg text-sm font-sans focus:outline-none focus:border-black dark:focus:border-white transition-colors"
                  />
                </div>

                {/* Twitter / X URL */}
                <div className="space-y-1.5">
                  <label className="text-[#5e5e5e] dark:text-[#9e9ea6] lowercase block">
                    x (twitter) url
                  </label>
                  <input
                    type="text"
                    value={data.profile.socials?.twitter || ""}
                    placeholder="https://x.com/..."
                    onChange={(e) =>
                      setData({
                        ...data,
                        profile: {
                          ...data.profile,
                          socials: {
                            ...(data.profile.socials || {}),
                            twitter: e.target.value,
                            github: data.profile.socials?.github || "",
                            linkedin: data.profile.socials?.linkedin || "",
                          },
                        },
                      })
                    }
                    className="w-full bg-[#f9f9f9] dark:bg-[#19191c] border border-[#E5E5E5] dark:border-[#26262a] text-[#1a1c1c] dark:text-[#f0f0f2] px-3.5 py-2.5 rounded-lg text-sm font-sans focus:outline-none focus:border-black dark:focus:border-white transition-colors"
                  />
                </div>

                {/* Resume URL & Direct PDF Upload */}
                <div className="sm:col-span-2 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[#5e5e5e] dark:text-[#9e9ea6] lowercase block">
                      resume document (url or upload new pdf)
                    </label>
                    {data.profile.resumeUrl && (
                      <a
                        href={data.profile.resumeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] font-mono text-[#737373] dark:text-[#8e8e93] hover:text-black dark:hover:text-white underline underline-offset-2 transition-colors flex items-center gap-1"
                      >
                        view current document ↗
                      </a>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <input
                      type="text"
                      value={data.profile.resumeUrl || "/resume.pdf"}
                      placeholder="/resume.pdf or https://..."
                      onChange={(e) =>
                        setData({
                          ...data,
                          profile: { ...data.profile, resumeUrl: e.target.value },
                        })
                      }
                      className="flex-1 bg-[#f9f9f9] dark:bg-[#19191c] border border-[#E5E5E5] dark:border-[#26262a] text-[#1a1c1c] dark:text-[#f0f0f2] px-3.5 py-2.5 rounded-lg text-sm font-sans focus:outline-none focus:border-black dark:focus:border-white transition-colors"
                    />

                    <label
                      className={`relative inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#E5E5E5] dark:border-[#26262a] bg-white dark:bg-[#1e1e22] hover:bg-[#f3f3f4] dark:hover:bg-[#26262a] text-[#1a1c1c] dark:text-[#f0f0f2] text-xs font-mono font-medium transition-colors shrink-0 ${
                        uploadingResume ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
                      }`}
                    >
                      <input
                        type="file"
                        accept="application/pdf"
                        className="sr-only"
                        disabled={uploadingResume}
                        onChange={handleResumeFileUpload}
                      />
                      {uploadingResume ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>uploading...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-3.5 h-3.5" />
                          <span>upload .pdf</span>
                        </>
                      )}
                    </label>
                  </div>

                  {resumeUploadStatus && (
                    <p
                      className={`text-xs font-mono ${
                        resumeUploadStatus.type === "error"
                          ? "text-red-500"
                          : "text-emerald-600 dark:text-emerald-400"
                      }`}
                    >
                      {resumeUploadStatus.text}
                    </p>
                  )}
                </div>

                {/* Bio Paragraph 1 */}
                <div className="sm:col-span-2 space-y-1.5 pt-2 border-t border-[#E5E5E5] dark:border-[#26262a]">
                  <label className="text-[#5e5e5e] dark:text-[#9e9ea6] lowercase block">
                    ethos bio paragraph 1 (work cycle &amp; thoughts)
                  </label>
                  <textarea
                    rows={2}
                    value={data.profile.bioParagraph1 || ""}
                    placeholder="i like working when the world is sleeping. my work cycle is generally 12pm to 4am..."
                    onChange={(e) =>
                      setData({
                        ...data,
                        profile: { ...data.profile, bioParagraph1: e.target.value },
                      })
                    }
                    className="w-full bg-[#f9f9f9] dark:bg-[#19191c] border border-[#E5E5E5] dark:border-[#26262a] text-[#1a1c1c] dark:text-[#f0f0f2] px-3.5 py-2.5 rounded-lg text-sm font-sans focus:outline-none focus:border-black dark:focus:border-white transition-colors"
                  />
                </div>

                {/* Bio Paragraph 2 */}
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-[#5e5e5e] dark:text-[#9e9ea6] lowercase block">
                    ethos bio paragraph 2 (post-launch thrills)
                  </label>
                  <textarea
                    rows={2}
                    value={data.profile.bioParagraph2 || ""}
                    placeholder="i live the part after the launch day. when the reasoning breaks, when the cost skyrockets..."
                    onChange={(e) =>
                      setData({
                        ...data,
                        profile: { ...data.profile, bioParagraph2: e.target.value },
                      })
                    }
                    className="w-full bg-[#f9f9f9] dark:bg-[#19191c] border border-[#E5E5E5] dark:border-[#26262a] text-[#1a1c1c] dark:text-[#f0f0f2] px-3.5 py-2.5 rounded-lg text-sm font-sans focus:outline-none focus:border-black dark:focus:border-white transition-colors"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 2: TRAJECTORY / EXPERIENCE                            */}
        {/* ========================================================= */}
        {activeTab === "experience" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <div className="space-y-1">
                <h2 className="font-serif text-2xl sm:text-3xl font-normal lowercase tracking-tight text-[#1a1c1c] dark:text-[#f0f0f2]">
                  trajectory timeline
                </h2>
                <p className="text-sm font-sans text-[#5e5e5e] dark:text-[#9e9ea6]">
                  chronological milestones connecting previous and current systems engineering roles.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setData({
                    ...data,
                    experience: [
                      {
                        period: "2026 — PRESENT",
                        location: "Remote",
                        role: "Systems Engineer",
                        company: "Company Name",
                        description: "Architected high-throughput agent systems and real-time inference runtimes...",
                        metric: "Key Metric",
                        metricSub: "Latency",
                        tags: ["TypeScript", "Go"],
                      },
                      ...data.experience,
                    ],
                  });
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#1a1c1c] dark:bg-[#f0f0f2] hover:bg-black dark:hover:bg-white text-[#f9f9f9] dark:text-[#0d0d0e] font-mono text-xs font-medium cursor-pointer transition-colors shadow-2xs shrink-0"
              >
                <Plus size={13} />
                <span>add milestone</span>
              </button>
            </div>

            <div className="space-y-4">
              {data.experience.map((item, index) => (
                <div
                  key={index}
                  className="bg-transparent p-6 relative space-y-4 transition-colors shadow-2xs"
                >
                  <div className="flex items-center justify-between border-b border-[#E5E5E5]/60 dark:border-[#26262a]/60 pb-3">
                    <span className="font-mono text-xs text-[#5e5e5e] dark:text-[#9e9ea6] lowercase">
                      milestone #{index + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const updated = data.experience.filter((_, i) => i !== index);
                        setData({ ...data, experience: updated });
                      }}
                      title="Remove milestone"
                      className="text-[#5e5e5e] dark:text-[#9e9ea6] hover:text-red-600 dark:hover:text-red-400 p-1 transition-colors cursor-pointer"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-mono text-xs">
                    <div className="space-y-1">
                      <label className="text-[#5e5e5e] dark:text-[#9e9ea6] lowercase block">period</label>
                      <input
                        type="text"
                        value={item.period}
                        placeholder="2026 — PRESENT"
                        onChange={(e) => {
                          const updated = [...data.experience];
                          updated[index].period = e.target.value;
                          setData({ ...data, experience: updated });
                        }}
                        className="w-full bg-[#f9f9f9] dark:bg-[#19191c] border border-[#E5E5E5] dark:border-[#26262a] px-3 py-2 rounded-lg text-xs font-mono text-[#1a1c1c] dark:text-[#f0f0f2] focus:outline-none focus:border-black dark:focus:border-white"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[#5e5e5e] dark:text-[#9e9ea6] lowercase block">location / office</label>
                      <input
                        type="text"
                        value={item.location}
                        placeholder="Jaipur, India or Remote"
                        onChange={(e) => {
                          const updated = [...data.experience];
                          updated[index].location = e.target.value;
                          setData({ ...data, experience: updated });
                        }}
                        className="w-full bg-[#f9f9f9] dark:bg-[#19191c] border border-[#E5E5E5] dark:border-[#26262a] px-3 py-2 rounded-lg text-xs font-mono text-[#1a1c1c] dark:text-[#f0f0f2] focus:outline-none focus:border-black dark:focus:border-white"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[#5e5e5e] dark:text-[#9e9ea6] lowercase block">company name</label>
                      <input
                        type="text"
                        value={item.company}
                        placeholder="Adiyogi Technosoft"
                        onChange={(e) => {
                          const updated = [...data.experience];
                          updated[index].company = e.target.value;
                          setData({ ...data, experience: updated });
                        }}
                        className="w-full bg-[#f9f9f9] dark:bg-[#19191c] border border-[#E5E5E5] dark:border-[#26262a] px-3 py-2 rounded-lg text-xs font-sans font-semibold text-[#1a1c1c] dark:text-[#f0f0f2] focus:outline-none focus:border-black dark:focus:border-white"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[#5e5e5e] dark:text-[#9e9ea6] lowercase block">role title</label>
                      <input
                        type="text"
                        value={item.role}
                        placeholder="Full Stack Developer"
                        onChange={(e) => {
                          const updated = [...data.experience];
                          updated[index].role = e.target.value;
                          setData({ ...data, experience: updated });
                        }}
                        className="w-full bg-[#f9f9f9] dark:bg-[#19191c] border border-[#E5E5E5] dark:border-[#26262a] px-3 py-2 rounded-lg text-xs font-mono text-[#1a1c1c] dark:text-[#f0f0f2] focus:outline-none focus:border-black dark:focus:border-white"
                      />
                    </div>

                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-[#5e5e5e] dark:text-[#9e9ea6] lowercase block">milestone overview</label>
                      <textarea
                        rows={2}
                        value={item.description}
                        placeholder="Architecting and shipping production full-stack web applications..."
                        onChange={(e) => {
                          const updated = [...data.experience];
                          updated[index].description = e.target.value;
                          setData({ ...data, experience: updated });
                        }}
                        className="w-full bg-[#f9f9f9] dark:bg-[#19191c] border border-[#E5E5E5] dark:border-[#26262a] px-3 py-2 rounded-lg text-xs font-sans text-[#1a1c1c] dark:text-[#f0f0f2] focus:outline-none focus:border-black dark:focus:border-white"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 3: PROJECTS / RUNTIMES & ENGINES                      */}
        {/* ========================================================= */}
        {activeTab === "projects" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <div className="space-y-1">
                <h2 className="font-serif text-2xl sm:text-3xl font-normal lowercase tracking-tight text-[#1a1c1c] dark:text-[#f0f0f2]">
                  projects &amp; engines
                </h2>
                <p className="text-sm font-sans text-[#5e5e5e] dark:text-[#9e9ea6]">
                  drag projects into the order you want on your portfolio, then save changes to publish.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  const newProj = {
                    title: "new-system",
                    version: "v1.0",
                    status: "Active",
                    description: "architecture overview and operational details...",
                    techStack: "TypeScript, Next.js, Node.js",
                    tech: ["TypeScript", "Next.js"],
                    github: data.profile.socials?.github || "https://github.com/Abhishekkkk-15",
                    live: "",
                    metric: "sub-20ms",
                    metricSub: "latency",
                  };
                  setData({
                    ...data,
                    projects: [newProj, ...data.projects],
                  });
                  setEditingProjectIndex(0);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#1a1c1c] dark:bg-[#f0f0f2] hover:bg-black dark:hover:bg-white text-[#f9f9f9] dark:text-[#0d0d0e] font-mono text-xs font-medium cursor-pointer transition-colors shadow-2xs shrink-0"
              >
                <Plus size={13} />
                <span>add project</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {data.projects.map((project, index) => (
                <div
                  key={index}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault();
                    if (draggedProjectIndex !== null) moveProject(draggedProjectIndex, index);
                    setDraggedProjectIndex(null);
                  }}
                  onClick={() => setEditingProjectIndex(index)}
                  className={`group bg-white dark:bg-[#141416] border border-[#E5E5E5] dark:border-[#26262a] hover:border-black/40 dark:hover:border-white/40 rounded-xl px-4 py-3 sm:py-3.5 flex items-center justify-between gap-3 cursor-pointer transition-all shadow-2xs ${
                    draggedProjectIndex === index ? "opacity-40 border-dashed" : ""
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      draggable
                      onDragStart={(event) => {
                        event.stopPropagation();
                        event.dataTransfer.effectAllowed = "move";
                        event.dataTransfer.setData("text/plain", String(index));
                        setDraggedProjectIndex(index);
                      }}
                      onDragEnd={() => setDraggedProjectIndex(null)}
                      onClick={(e) => e.stopPropagation()}
                      title="Drag to reorder project"
                      aria-label={`Drag ${project.title || "project"} to reorder`}
                      className="touch-none cursor-grab active:cursor-grabbing text-[#8e8e93] hover:text-[#1a1c1c] dark:hover:text-[#f0f0f2] p-1 -ml-1 transition-colors"
                    >
                      <GripVertical size={16} />
                    </button>
                    <span className="font-mono text-xs text-[#8e8e93] shrink-0">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0 flex items-baseline gap-2">
                      <span className="font-mono text-sm font-semibold lowercase text-[#1a1c1c] dark:text-[#f0f0f2] truncate">
                        {project.title || "untitled-project"}
                      </span>
                      {project.techStack && (
                        <span className="hidden sm:inline-block font-mono text-xs text-[#8e8e93] truncate max-w-[220px]">
                          // {project.techStack}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {project.metric && (
                      <span className="hidden md:inline-flex items-center text-[10px] font-mono px-2 py-0.5 rounded bg-[#f0f0f2] dark:bg-[#1f1f23] text-[#5e5e5e] dark:text-[#9e9ea6] mr-2">
                        {project.metric} {project.metricSub}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        moveProject(index, index - 1);
                      }}
                      disabled={index === 0}
                      aria-label={`Move ${project.title || "project"} up`}
                      title="Move up"
                      className="text-[#5e5e5e] dark:text-[#9e9ea6] hover:text-[#1a1c1c] dark:hover:text-[#f0f0f2] disabled:opacity-20 p-1.5 rounded transition-colors"
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        moveProject(index, index + 1);
                      }}
                      disabled={index === data.projects.length - 1}
                      aria-label={`Move ${project.title || "project"} down`}
                      title="Move down"
                      className="text-[#5e5e5e] dark:text-[#9e9ea6] hover:text-[#1a1c1c] dark:hover:text-[#f0f0f2] disabled:opacity-20 p-1.5 rounded transition-colors"
                    >
                      <ArrowDown size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingProjectIndex(index);
                      }}
                      title="Edit project details"
                      aria-label={`Edit ${project.title || "project"}`}
                      className="text-[#5e5e5e] dark:text-[#9e9ea6] hover:text-[#1a1c1c] dark:hover:text-[#f0f0f2] p-1.5 rounded transition-colors cursor-pointer"
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        const updated = data.projects.filter((_, i) => i !== index);
                        setData({ ...data, projects: updated });
                        if (editingProjectIndex === index) {
                          setEditingProjectIndex(null);
                        } else if (editingProjectIndex !== null && editingProjectIndex > index) {
                          setEditingProjectIndex(editingProjectIndex - 1);
                        }
                      }}
                      title="Remove project"
                      aria-label={`Remove ${project.title || "project"}`}
                      className="text-[#5e5e5e] dark:text-[#9e9ea6] hover:text-red-600 dark:hover:text-red-400 p-1.5 rounded transition-colors cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Project Edit Pop-up Modal */}
            {editingProjectIndex !== null && data.projects[editingProjectIndex] && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto"
                onClick={() => setEditingProjectIndex(null)}
              >
                <div
                  className="bg-white dark:bg-[#141416] border border-[#E5E5E5] dark:border-[#26262a] rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-7 shadow-2xl relative my-auto space-y-5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between border-b border-[#E5E5E5]/60 dark:border-[#26262a]/60 pb-3">
                    <div className="space-y-0.5 min-w-0 pr-2">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#5e5e5e] dark:text-[#9e9ea6]">
                        project {String(editingProjectIndex + 1).padStart(2, "0")} of {data.projects.length}
                      </span>
                      <h3 className="font-serif text-xl font-normal lowercase tracking-tight text-[#1a1c1c] dark:text-[#f0f0f2] truncate">
                        edit: {data.projects[editingProjectIndex].title || "untitled-project"}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingProjectIndex(null)}
                      className="p-1.5 rounded-lg text-[#5e5e5e] dark:text-[#9e9ea6] hover:text-[#1a1c1c] dark:hover:text-[#f0f0f2] hover:bg-[#f5f5f5] dark:hover:bg-[#1f1f23] transition-colors cursor-pointer shrink-0"
                      aria-label="Close dialog"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-mono text-xs">
                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-[#5e5e5e] dark:text-[#9e9ea6] lowercase block">title (lowercase slug)</label>
                      <input
                        type="text"
                        value={data.projects[editingProjectIndex].title}
                        placeholder="jarvis-assistant"
                        onChange={(e) => {
                          const updated = [...data.projects];
                          updated[editingProjectIndex].title = e.target.value;
                          setData({ ...data, projects: updated });
                        }}
                        className="w-full bg-[#f9f9f9] dark:bg-[#19191c] border border-[#E5E5E5] dark:border-[#26262a] px-3 py-2 rounded-lg text-xs font-mono font-medium text-[#1a1c1c] dark:text-[#f0f0f2] focus:outline-none focus:border-black dark:focus:border-white"
                      />
                    </div>

                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-[#5e5e5e] dark:text-[#9e9ea6] lowercase block">description</label>
                      <textarea
                        rows={3}
                        value={data.projects[editingProjectIndex].description}
                        placeholder="multimodal ai desktop companion that lives on screen..."
                        onChange={(e) => {
                          const updated = [...data.projects];
                          updated[editingProjectIndex].description = e.target.value;
                          setData({ ...data, projects: updated });
                        }}
                        className="w-full bg-[#f9f9f9] dark:bg-[#19191c] border border-[#E5E5E5] dark:border-[#26262a] px-3 py-2 rounded-lg text-xs font-sans text-[#1a1c1c] dark:text-[#f0f0f2] focus:outline-none focus:border-black dark:focus:border-white"
                      />
                    </div>

                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-[#5e5e5e] dark:text-[#9e9ea6] lowercase block">tech stack</label>
                      <input
                        type="text"
                        value={data.projects[editingProjectIndex].techStack}
                        placeholder="TypeScript, LangGraph, Electron, Next.js"
                        onChange={(e) => {
                          const updated = [...data.projects];
                          updated[editingProjectIndex].techStack = e.target.value;
                          setData({ ...data, projects: updated });
                        }}
                        className="w-full bg-[#f9f9f9] dark:bg-[#19191c] border border-[#E5E5E5] dark:border-[#26262a] px-3 py-2 rounded-lg text-xs font-mono text-[#1a1c1c] dark:text-[#f0f0f2] focus:outline-none focus:border-black dark:focus:border-white"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[#5e5e5e] dark:text-[#9e9ea6] lowercase block">benchmark metric</label>
                      <input
                        type="text"
                        value={data.projects[editingProjectIndex].metric}
                        placeholder="sub-50ms"
                        onChange={(e) => {
                          const updated = [...data.projects];
                          updated[editingProjectIndex].metric = e.target.value;
                          setData({ ...data, projects: updated });
                        }}
                        className="w-full bg-[#f9f9f9] dark:bg-[#19191c] border border-[#E5E5E5] dark:border-[#26262a] px-3 py-2 rounded-lg text-xs font-mono text-[#1a1c1c] dark:text-[#f0f0f2] focus:outline-none focus:border-black dark:focus:border-white"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[#5e5e5e] dark:text-[#9e9ea6] lowercase block">metric sub / context</label>
                      <input
                        type="text"
                        value={data.projects[editingProjectIndex].metricSub}
                        placeholder="agent loop"
                        onChange={(e) => {
                          const updated = [...data.projects];
                          updated[editingProjectIndex].metricSub = e.target.value;
                          setData({ ...data, projects: updated });
                        }}
                        className="w-full bg-[#f9f9f9] dark:bg-[#19191c] border border-[#E5E5E5] dark:border-[#26262a] px-3 py-2 rounded-lg text-xs font-mono text-[#1a1c1c] dark:text-[#f0f0f2] focus:outline-none focus:border-black dark:focus:border-white"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[#5e5e5e] dark:text-[#9e9ea6] lowercase block">github repository url</label>
                      <input
                        type="text"
                        value={data.projects[editingProjectIndex].github}
                        placeholder="https://github.com/..."
                        onChange={(e) => {
                          const updated = [...data.projects];
                          updated[editingProjectIndex].github = e.target.value;
                          setData({ ...data, projects: updated });
                        }}
                        className="w-full bg-[#f9f9f9] dark:bg-[#19191c] border border-[#E5E5E5] dark:border-[#26262a] px-3 py-2 rounded-lg text-xs font-mono text-[#1a1c1c] dark:text-[#f0f0f2] focus:outline-none focus:border-black dark:focus:border-white"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[#5e5e5e] dark:text-[#9e9ea6] lowercase block">live demo url (optional)</label>
                      <input
                        type="text"
                        value={data.projects[editingProjectIndex].live || ""}
                        placeholder="https://..."
                        onChange={(e) => {
                          const updated = [...data.projects];
                          updated[editingProjectIndex].live = e.target.value;
                          setData({ ...data, projects: updated });
                        }}
                        className="w-full bg-[#f9f9f9] dark:bg-[#19191c] border border-[#E5E5E5] dark:border-[#26262a] px-3 py-2 rounded-lg text-xs font-mono text-[#1a1c1c] dark:text-[#f0f0f2] focus:outline-none focus:border-black dark:focus:border-white"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E5E5E5]/60 dark:border-[#26262a]/60">
                    <button
                      type="button"
                      onClick={() => setEditingProjectIndex(null)}
                      className="px-4 py-2 rounded-lg bg-[#1a1c1c] dark:bg-[#f0f0f2] hover:bg-black dark:hover:bg-white text-[#f9f9f9] dark:text-[#0d0d0e] font-mono text-xs font-medium cursor-pointer transition-colors"
                    >
                      done
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 4: GITHUB ACTIVITY                                    */}
        {/* ========================================================= */}
        {activeTab === "activity" && (
          <div className="space-y-6">
            <div className="space-y-1">
              <h2 className="font-serif text-2xl sm:text-3xl font-normal lowercase tracking-tight text-[#1a1c1c] dark:text-[#f0f0f2]">
                github &amp; upstream commits
              </h2>
              <p className="text-sm font-sans text-[#5e5e5e] dark:text-[#9e9ea6]">
                live upstream commits are automatically queried across public repositories.
              </p>
            </div>

            <div className="bg-transparent p-6 sm:p-8 space-y-6 shadow-2xs">
              <div className="flex items-center gap-2 p-3 rounded-lg bg-[#f9f9f9] dark:bg-[#19191c] border border-[#E5E5E5] dark:border-[#26262a] font-mono text-xs">
                <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
                <span className="text-[#5e5e5e] dark:text-[#9e9ea6]">connected account:</span>
                <span className="font-semibold text-[#1a1c1c] dark:text-[#f0f0f2]">
                  {data.profile.socials?.github || "not configured"}
                </span>
              </div>

              <div className="space-y-4 font-mono text-xs">
                <div className="space-y-1.5">
                  <label className="text-[#5e5e5e] dark:text-[#9e9ea6] lowercase block">
                    activity status badge (e.g. active development)
                  </label>
                  <input
                    type="text"
                    value={data.githubActivity?.status || ""}
                    placeholder="Active Development"
                    onChange={(e) =>
                      setData({
                        ...data,
                        githubActivity: {
                          ...(data.githubActivity || {}),
                          status: e.target.value,
                        },
                      })
                    }
                    className="w-full bg-[#f9f9f9] dark:bg-[#19191c] border border-[#E5E5E5] dark:border-[#26262a] px-3.5 py-2.5 rounded-lg text-xs font-mono text-[#1a1c1c] dark:text-[#f0f0f2] focus:outline-none focus:border-black dark:focus:border-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[#5e5e5e] dark:text-[#9e9ea6] lowercase block">
                      custom commits display (leave blank for live count)
                    </label>
                    <input
                      type="text"
                      value={data.githubActivity?.customCommits || ""}
                      placeholder="e.g. 500+"
                      onChange={(e) =>
                        setData({
                          ...data,
                          githubActivity: {
                            ...(data.githubActivity || {}),
                            customCommits: e.target.value,
                          },
                        })
                      }
                      className="w-full bg-[#f9f9f9] dark:bg-[#19191c] border border-[#E5E5E5] dark:border-[#26262a] px-3.5 py-2.5 rounded-lg text-xs font-mono text-[#1a1c1c] dark:text-[#f0f0f2] focus:outline-none focus:border-black dark:focus:border-white"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[#5e5e5e] dark:text-[#9e9ea6] lowercase block">
                      custom prs merged (leave blank for live count)
                    </label>
                    <input
                      type="text"
                      value={data.githubActivity?.customPrs || ""}
                      placeholder="e.g. 42"
                      onChange={(e) =>
                        setData({
                          ...data,
                          githubActivity: {
                            ...(data.githubActivity || {}),
                            customPrs: e.target.value,
                          },
                        })
                      }
                      className="w-full bg-[#f9f9f9] dark:bg-[#19191c] border border-[#E5E5E5] dark:border-[#26262a] px-3.5 py-2.5 rounded-lg text-xs font-mono text-[#1a1c1c] dark:text-[#f0f0f2] focus:outline-none focus:border-black dark:focus:border-white"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 5: SECURITY & ACCESS                                 */}
        {/* ========================================================= */}
        {activeTab === "security" && (
          <div className="space-y-6">
            <div className="space-y-1">
              <h2 className="font-serif text-2xl sm:text-3xl font-normal lowercase tracking-tight text-[#1a1c1c] dark:text-[#f0f0f2]">
                security &amp; access
              </h2>
              <p className="text-sm font-sans text-[#5e5e5e] dark:text-[#9e9ea6]">
                manage cms administrator credentials.
              </p>
            </div>

            <div className="bg-transparent p-6 sm:p-8 shadow-2xs">
              {/* Password Change Form */}
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div className="flex items-center gap-2 text-xs font-mono font-medium text-[#1a1c1c] dark:text-[#f0f0f2] lowercase">
                  <Key size={14} />
                  <span>update administrator password</span>
                </div>

                {passwordStatus && (
                  <div
                    className={`p-3 rounded-lg text-xs font-mono flex items-center gap-2 border ${
                      passwordStatus.type === "success"
                        ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-300"
                        : "bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900/50 text-red-800 dark:text-red-300"
                    }`}
                  >
                    {passwordStatus.type === "success" ? (
                      <CheckCircle2 size={15} />
                    ) : (
                      <AlertCircle size={15} />
                    )}
                    <span>{passwordStatus.text}</span>
                  </div>
                )}

                <div className="space-y-3 font-mono text-xs">
                  <div className="space-y-1">
                    <label className="text-[#5e5e5e] dark:text-[#9e9ea6] lowercase block">current password</label>
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="••••••••••••"
                      required
                      className="w-full bg-[#f9f9f9] dark:bg-[#19191c] border border-[#E5E5E5] dark:border-[#26262a] px-3.5 py-2.5 rounded-lg text-xs font-mono text-[#1a1c1c] dark:text-[#f0f0f2] focus:outline-none focus:border-black dark:focus:border-white"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[#5e5e5e] dark:text-[#9e9ea6] lowercase block">new password (min 8 chars)</label>
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="••••••••••••"
                        required
                        className="w-full bg-[#f9f9f9] dark:bg-[#19191c] border border-[#E5E5E5] dark:border-[#26262a] px-3.5 py-2.5 rounded-lg text-xs font-mono text-[#1a1c1c] dark:text-[#f0f0f2] focus:outline-none focus:border-black dark:focus:border-white"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[#5e5e5e] dark:text-[#9e9ea6] lowercase block">confirm new password</label>
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••••••"
                        required
                        className="w-full bg-[#f9f9f9] dark:bg-[#19191c] border border-[#E5E5E5] dark:border-[#26262a] px-3.5 py-2.5 rounded-lg text-xs font-mono text-[#1a1c1c] dark:text-[#f0f0f2] focus:outline-none focus:border-black dark:focus:border-white"
                      />
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={passwordSaving}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1a1c1c] dark:bg-[#f0f0f2] hover:bg-black dark:hover:bg-white text-[#f9f9f9] dark:text-[#0d0d0e] font-mono text-xs font-medium cursor-pointer transition-colors shadow-2xs disabled:opacity-50"
                    >
                      <ShieldCheck size={14} />
                      <span>{passwordSaving ? "updating password..." : "update password"}</span>
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {activeTab === "blogs" && <AdminBlogManager />}
        {activeTab === "now" && <AdminNowTab />}
        {activeTab === "analytics" && <AdminAnalyticsTab />}

      </main>
      </div>
    </div>
  );
}
