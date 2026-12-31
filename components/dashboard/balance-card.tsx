
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function BalanceCard() {
  const [hidden, setHidden] = useState(true);
  const [balance, setBalance] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    async function loadBalance() {
      try {
        const supabase = createClient();

        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          setError(true);
          return;
        }

        const { data, error: walletError } = await supabase
          .from("internal_wallets")
          .select("balance_minor")
          .eq("user_id", user.id)
          .eq("currency", "NGN")
          .maybeSingle();

        if (walletError) {
          console.error("Wallet loading error:", walletError);
          setError(true);
          return;
        }

        setBalance(data ? Number(data.balance_minor) / 100 : 0);
      } catch (err) {
        console.error("Unable to load wallet:", err);
        setError(true);
      } finally {
        setLoading(false);
      }
    }

    loadBalance();
  }, []);

  const formattedBalance =
    balance === null
      ? "—"
      : new Intl.NumberFormat("en-NG", {
          style: "currency",
          currency: "NGN",
          minimumFractionDigits: 2,
        }).format(balance);

  return (
    <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#123B80] via-[#1556A5] to-[#1675C5] p-6 text-white shadow-xl sm:p-8">

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-blue-100">
            INTERNAL DEMO BALANCE
          </p>

          <div className="mt-3 flex items-center gap-3">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {hidden
                ? "••••••••"
                : loading
                  ? "Loading..."
                  : error
                    ? "Unavailable"
                    : formattedBalance}
            </h2>

            <button
              type="button"
              onClick={() => setHidden(!hidden)}
              aria-label={hidden ? "Show balance" : "Hide balance"}
              title={hidden ? "Show balance" : "Hide balance"}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-lg transition hover:bg-white/25"
            >
              {hidden ? "◉" : "◎"}
            </button>
          </div>

          <p className="mt-3 max-w-md text-sm leading-6 text-blue-100">
            {error
              ? "We couldn't retrieve your wallet balance. Please refresh and try again."
              : "Your NexaBank site-only credits. These are internal demo funds, not real bank deposits or withdrawable cash."}
          </p>
        </div>

        <div className="rounded-2xl border border-white/20 bg-white/10 p-4">
          <p className="text-xs text-blue-100">Wallet currency</p>
          <p className="mt-2 text-sm font-semibold">NGN · Naira</p>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap gap-3 border-t border-white/20 pt-6">
        <Link
          href="/dashboard/transfers"
          className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-blue-800 transition hover:bg-blue-50"
        >
          ↗ Send Money
        </Link>

        <Link
          href="/dashboard/transactions"
          className="rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
        >
          View Activity
        </Link>

        <Link
          href="/dashboard/transactions"
          className="rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
        >
          Transaction History
        </Link>
      </div>
    </section>
  );
}
