
"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type TopbarProps = {
  fullName: string;
  email: string;
};

export default function Topbar({ fullName, email }: TopbarProps) {
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  const loadUnreadCount = useCallback(async () => {
    const supabase = createClient();

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      setUnreadCount(0);
      setLoading(false);
      return;
    }

    const { count, error } = await supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .is("read_at", null);

    if (!error) {
      setUnreadCount(count ?? 0);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    const supabase = createClient();
    let channel: ReturnType<typeof supabase.channel> | undefined;
    let cancelled = false;

    async function startRealtime() {
      await loadUnreadCount();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user || cancelled) return;

      channel = supabase
        .channel(`nexa-notifications-${user.id}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "notifications",
            filter: `user_id=eq.${user.id}`,
          },
          () => {
            loadUnreadCount();
          }
        )
        .subscribe();
    }

    startRealtime();

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        loadUnreadCount();
      }
    };

    window.addEventListener("focus", loadUnreadCount);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      cancelled = true;

      if (channel) {
        supabase.removeChannel(channel);
      }

      window.removeEventListener("focus", loadUnreadCount);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [loadUnreadCount]);

  return (
    <header className="sticky top-0 z-40 flex h-[76px] items-center border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-xl sm:px-7 lg:px-9">
      <div className="hidden w-full max-w-md sm:block">
        <form action="/dashboard/transactions" method="GET">
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 transition focus-within:border-blue-400 focus-within:bg-white">
            <svg
              className="h-4 w-4 shrink-0 text-slate-400"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </svg>
            <input
              name="search"
              type="search"
              placeholder="Search transactions..."
              className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
            />
            <span className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-400">
              /
            </span>
          </div>
        </form>
      </div>

      <div className="ml-auto flex items-center gap-3 sm:gap-5">
        <Link
          href="/dashboard/notifications"
          aria-label={
            unreadCount > 0
              ? `${unreadCount} unread notifications`
              : "Notifications"
          }
          className="relative flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
        >
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
            <path d="M10 21h4" />
          </svg>

          {!loading && unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-rose-500 px-1 text-[10px] font-bold text-white">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
          <span className="sr-only">Open notifications</span>
        </Link>

        <div className="hidden h-9 w-px bg-slate-200 sm:block" />

        <Link
          href="/dashboard/settings"
          className="group flex items-center gap-3 rounded-2xl py-1.5 pl-1.5 pr-2 transition hover:bg-slate-50"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-700 to-indigo-600 text-sm font-bold text-white shadow-lg shadow-blue-900/10">
            {initials || "N"}
          </div>

          <div className="hidden min-w-0 text-left sm:block">
            <p className="max-w-[150px] truncate text-sm font-bold text-slate-800">
              {fullName}
            </p>
            <p className="max-w-[150px] truncate text-xs text-slate-400">
              {email}
            </p>
          </div>

          <svg
            className="hidden h-4 w-4 text-slate-400 transition group-hover:text-slate-700 sm:block"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="m7 10 5 5 5-5" />
          </svg>
        </Link>
      </div>
    </header>
  );
}
