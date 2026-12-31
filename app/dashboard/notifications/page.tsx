
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Notification = {
  id: string;
  title: string;
  body: string;
  category: "account" | "loan" | "savings" | "security" | "system";
  read_at: string | null;
  created_at: string;
};

const categoryStyles: Record<string, string> = {
  account: "bg-blue-400/10 text-blue-300",
  loan: "bg-purple-400/10 text-purple-300",
  savings: "bg-emerald-400/10 text-emerald-300",
  security: "bg-amber-400/10 text-amber-300",
  system: "bg-cyan-400/10 text-cyan-300",
};

const categoryIcons: Record<string, string> = {
  account: "◈",
  loan: "▣",
  savings: "◆",
  security: "⬡",
  system: "✦",
};

function timeLabel(date: string) {
  const value = new Date(date);
  const now = Date.now();
  const difference = Math.max(0, now - value.getTime());

  if (difference < 60_000) return "Just now";
  if (difference < 3_600_000) {
    return `${Math.floor(difference / 60_000)} minutes ago`;
  }
  if (difference < 86_400_000) {
    return `${Math.floor(difference / 3_600_000)} hours ago`;
  }
  if (difference < 172_800_000) return "Yesterday";

  return value.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [busyId, setBusyId] = useState("");
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError("");

    const supabase = createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      setError("Your session could not be verified. Please sign in again.");
      setLoading(false);
      return;
    }

    const { data, error: queryError } = await supabase
      .from("notifications")
      .select("id, title, body, category, read_at, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (queryError) {
      setError(queryError.message);
    } else {
      setNotifications((data || []) as Notification[]);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.read_at).length,
    [notifications]
  );

  const filtered = useMemo(() => {
    if (filter === "unread") {
      return notifications.filter((item) => !item.read_at);
    }

    if (filter === "read") {
      return notifications.filter((item) => Boolean(item.read_at));
    }

    return notifications;
  }, [notifications, filter]);

  async function markAsRead(id: string) {
    setBusyId(id);
    setError("");

    const supabase = createClient();
    const readAt = new Date().toISOString();

    const { data, error: updateError } = await supabase
      .from("notifications")
      .update({ read_at: readAt })
      .eq("id", id)
      .is("read_at", null)
      .select("id, read_at")
      .maybeSingle();

    if (updateError) {
      setError(updateError.message);
    } else if (data) {
      setNotifications((current) =>
        current.map((item) =>
          item.id === id ? { ...item, read_at: data.read_at } : item
        )
      );
    }

    setBusyId("");
  }

  async function markAllAsRead() {
    const unread = notifications.filter((item) => !item.read_at);

    if (unread.length === 0) return;

    setMarkingAll(true);
    setError("");

    const supabase = createClient();
    const readAt = new Date().toISOString();

    const { error: updateError } = await supabase
      .from("notifications")
      .update({ read_at: readAt })
      .eq("read_at", null)
      .select("id");

    if (updateError) {
      setError(updateError.message);
    } else {
      await loadNotifications();
    }

    setMarkingAll(false);
  }

  return (
    <main className="min-h-screen bg-[#080d19] px-4 py-8 text-white sm:px-7 lg:px-9">
      <div className="mx-auto max-w-6xl space-y-8">
        <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-cyan-400">
              Your activity
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              Notifications
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              Important updates and messages about your NexaBank account.
            </p>
          </div>

          <button
            onClick={markAllAsRead}
            disabled={unreadCount === 0 || markingAll}
            className="rounded-xl border border-cyan-400/20 bg-cyan-400/10 px-5 py-3 text-sm font-medium text-cyan-300 transition hover:bg-cyan-400/20 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {markingAll ? "Updating..." : "Mark all as read"}
          </button>
        </header>

        <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#172b47] via-[#122039] to-[#0d1424] p-6 sm:p-8">
          <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-cyan-400/10 blur-3xl" />

          <div className="relative grid gap-6 sm:grid-cols-3">
            <div>
              <p className="text-sm text-slate-400">Total notifications</p>
              <p className="mt-3 text-4xl font-semibold">
                {notifications.length}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-400">Unread messages</p>
              <p className="mt-3 text-4xl font-semibold text-cyan-300">
                {unreadCount}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-400">Read messages</p>
              <p className="mt-3 text-4xl font-semibold">
                {notifications.length - unreadCount}
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-white/[0.07] bg-[#111a2b] p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold">Notification inbox</h2>
              <p className="mt-1 text-xs text-slate-500">
                Your saved notification history
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { value: "all", label: "All" },
                { value: "unread", label: "Unread" },
                { value: "read", label: "Read" },
              ].map((item) => (
                <button
                  key={item.value}
                  onClick={() => setFilter(item.value)}
                  className={`rounded-xl px-4 py-2 text-xs font-medium transition ${
                    filter === item.value
                      ? "bg-cyan-400 text-[#07111f]"
                      : "border border-white/10 bg-white/[0.03] text-slate-400 hover:text-white"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="mt-5 rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-300">
              {error}
            </div>
          )}

          {loading ? (
            <div className="mt-7 animate-pulse space-y-4">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-24 rounded-2xl bg-white/[0.04]"
                />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="mt-7 rounded-2xl border border-dashed border-white/10 px-5 py-14 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-400/10 text-2xl text-cyan-300">
                ✦
              </div>
              <h3 className="mt-5 text-lg font-semibold">
                {filter === "unread"
                  ? "You're all caught up"
                  : filter === "read"
                  ? "No read notifications"
                  : "No notifications yet"}
              </h3>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
                {filter === "unread"
                  ? "You have no unread messages at the moment."
                  : "When NexaBank has an update for your account, it will appear here."}
              </p>
            </div>
          ) : (
            <div className="mt-7 space-y-3">
              {filtered.map((item) => (
                <article
                  key={item.id}
                  className={`rounded-2xl border p-4 transition sm:p-5 ${
                    item.read_at
                      ? "border-white/[0.06] bg-[#0b1322]"
                      : "border-cyan-400/20 bg-cyan-400/[0.045]"
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg ${
                        categoryStyles[item.category] ||
                        categoryStyles.system
                      }`}
                    >
                      {categoryIcons[item.category] ||
                        categoryIcons.system}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold">{item.title}</h3>
                        {!item.read_at && (
                          <span className="h-2 w-2 rounded-full bg-cyan-400" />
                        )}
                      </div>

                      <p className="mt-2 text-sm leading-6 text-slate-400">
                        {item.body}
                      </p>

                      <div className="mt-4 flex flex-wrap items-center gap-3">
                        <span
                          className={`rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-wider ${
                            categoryStyles[item.category] ||
                            categoryStyles.system
                          }`}
                        >
                          {item.category}
                        </span>

                        <span className="text-xs text-slate-500">
                          {timeLabel(item.created_at)}
                        </span>

                        {item.read_at ? (
                          <span className="text-xs text-emerald-400">
                            Read
                          </span>
                        ) : (
                          <button
                            onClick={() => markAsRead(item.id)}
                            disabled={busyId === item.id}
                            className="text-xs font-medium text-cyan-300 hover:text-cyan-200 disabled:opacity-50"
                          >
                            {busyId === item.id
                              ? "Updating..."
                              : "Mark as read"}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <p className="pb-5 text-center text-xs leading-6 text-slate-500">
          Notifications are private to your account. Official account updates
          will appear here when generated by NexaBank's trusted backend.
        </p>
      </div>
    </main>
  );
}
