"use client";

import { useEffect, useState } from "react";
import { RefreshCw, MapPin, Users, Activity } from "lucide-react";

interface AnalyticsData {
  totalUnique: number;
  activeToday: number;
  topCities: Array<{ city: string; country: string; count: number }>;
  topSources?: Array<{ source: string; count: number }>;
  recent: Array<{
    city: string;
    country: string;
    lastPath: string;
    source?: string;
    visitCount: number;
    lastVisitedAt: string;
  }>;
}

export default function AdminAnalyticsTab() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/analytics");
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold">Visitor Analytics</h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Unique visitors tracked by salted IP + User-Agent hash (latest visit shown).
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="h-8 px-3 rounded-md bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
          <span>Refresh</span>
        </button>
      </div>

      {loading && !data ? (
        <div className="py-12 text-xs font-mono text-zinc-500">
          Loading analytics...
        </div>
      ) : data ? (
        <>
          {/* Summary Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-md bg-zinc-100/70 dark:bg-zinc-900/60 flex items-center justify-between">
              <div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  Unique Visitors
                </div>
                <div className="text-2xl font-semibold mt-1">
                  {data.totalUnique}
                </div>
              </div>
              <Users size={20} className="text-zinc-400" />
            </div>

            <div className="p-4 rounded-md bg-zinc-100/70 dark:bg-zinc-900/60 flex items-center justify-between">
              <div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  Active Today
                </div>
                <div className="text-2xl font-semibold mt-1">
                  {data.activeToday}
                </div>
              </div>
              <Activity size={20} className="text-zinc-400" />
            </div>
          </div>

          {/* Top Cities */}
          {data.topCities.length > 0 && (
            <div>
              <h3 className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-3">
                Top Cities
              </h3>
              <div className="flex flex-wrap gap-2">
                {data.topCities.map((c, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-md bg-zinc-100 dark:bg-zinc-900 text-xs font-mono inline-flex items-center gap-1.5"
                  >
                    <MapPin size={12} className="text-zinc-400" />
                    <span>
                      {c.city}
                      {c.country ? `, ${c.country}` : ""}
                    </span>
                    <span className="text-zinc-400">({c.count})</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Top Sources */}
          {data.topSources && data.topSources.length > 0 && (
            <div>
              <h3 className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-3">
                Top Sources
              </h3>
              <div className="flex flex-wrap gap-2">
                {data.topSources.map((s, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-md bg-zinc-100 dark:bg-zinc-900 text-xs font-mono inline-flex items-center gap-1.5"
                  >
                    <span>{s.source}</span>
                    <span className="text-zinc-400">({s.count})</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Recent Visitors */}
          <div>
            <h3 className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-3">
              Recent Unique Visitors
            </h3>
            {data.recent.length === 0 ? (
              <p className="text-sm text-zinc-500">No visits recorded yet.</p>
            ) : (
              <div className="flex flex-col divide-y divide-zinc-200/70 dark:divide-zinc-800/70">
                {data.recent.map((v, idx) => (
                  <div
                    key={idx}
                    className="py-3 flex items-center justify-between gap-4 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <MapPin size={13} className="text-zinc-400 shrink-0" />
                      <span className="font-medium truncate">
                        {v.city}
                        {v.country ? `, ${v.country}` : ""}
                      </span>
                      <span className="font-mono text-zinc-400 truncate">
                        {v.lastPath}
                      </span>
                      {v.source && (
                        <span className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-[10px] font-mono text-zinc-500 dark:text-zinc-400 shrink-0">
                          {v.source}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 shrink-0 font-mono text-zinc-500">
                      <span>{v.visitCount}x</span>
                      <span>
                        {new Date(v.lastVisitedAt).toLocaleString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
