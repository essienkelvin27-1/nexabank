
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Wallet = {
  currency: string;
  balance_minor: number;
};

type Transaction = {
  id: string;
  reference: string;
  transaction_type: string;
  description: string;
  amount_minor: number;
  currency: string;
  status: string;
  created_at: string;
  metadata: {
    wallet_direction?: string;
    reason?: string;
    internal_demo_funds?: boolean;
  } | null;
};

export default function WalletPage() {
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const loadWallet = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const supabase = createClient();

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        setError("Please log in to view your wallet.");
        return;
      }

      const userId = authData.user.id;

      const { data: walletData, error: walletError } = await supabase
        .from("internal_wallets")
        .select("currency, balance_minor")
        .eq("user_id", userId)
        .eq("currency", "NGN")
        .maybeSingle();

      if (walletError) {
        setError(walletError.message);
        return;
      }

      const { data: transactionData, error: transactionError } =
        await supabase
          .from("ledger_transactions")
          .select(
            "id, reference, transaction_type, description, amount_minor, currency, status, created_at, metadata"
          )
          .eq("user_id", userId)
          .eq("currency", "NGN")
          .order("created_at", { ascending: false })
          .limit(100);

      if (transactionError) {
        setError(transactionError.message);
        return;
      }

      setWallet(walletData as Wallet | null);
      setTransactions((transactionData || []) as Transaction[]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading your wallet."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWallet();
  }, [loadWallet]);

  const filteredTransactions = useMemo(() => {
    const term = search.trim().toLowerCase();

    return transactions.filter((transaction) => {
      const isCredit =
        transaction.metadata?.wallet_direction === "credit";

      const matchesType =
        typeFilter === "all" ||
        (typeFilter === "credit" && isCredit) ||
        (typeFilter === "debit" && !isCredit);

      const matchesStatus =
        statusFilter === "all" ||
        transaction.status.toLowerCase() === statusFilter;

      const matchesSearch =
        !term ||
        transaction.reference?.toLowerCase().includes(term) ||
        transaction.description?.toLowerCase().includes(term) ||
        transaction.transaction_type?.toLowerCase().includes(term);

      return matchesType && matchesStatus && matchesSearch;
    });
  }, [transactions, search, typeFilter, statusFilter]);

  function money(amount: number) {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 2,
    }).format(Number(amount) / 100);
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleString("en-NG", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  function clearFilters() {
    setSearch("");
    setTypeFilter("all");
    setStatusFilter("all");
  }

  return (
    <main className="min-h-screen space-y-8 bg-[#080d19] px-4 py-8 text-white sm:px-8">
      {/* Page heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-cyan-400">
            NEXABANK · INTERNAL WALLET
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            My Wallet
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            View your available site-only demo credits and wallet activity.
          </p>
        </div>

        <button
          type="button"
          onClick={loadWallet}
          disabled={loading}
          className="rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold transition hover:bg-white/10 disabled:opacity-50"
        >
          {loading ? "Refreshing..." : "Refresh wallet"}
        </button>
      </div>

      {/* Error message */}
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Wallet balance */}
      <section className="relative overflow-hidden rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-[#142b48] via-[#102039] to-[#101729] p-7 shadow-2xl sm:p-10">
        <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-cyan-400/10 blur-3xl" />

        <div className="relative">
          <div className="flex items-center gap-2 text-sm text-cyan-200">
            <span className="h-2 w-2 rounded-full bg-cyan-400" />
            Available internal credits
          </div>

          <p className="mt-6 text-4xl font-bold tracking-tight sm:text-5xl">
            {loading
              ? "Loading..."
              : money(wallet?.balance_minor ?? 0)}
          </p>

          <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-widest text-slate-400">
                Wallet currency
              </p>

              <p className="mt-1 text-lg font-semibold">
                NGN · Nigerian Naira
              </p>
            </div>

            <div className="rounded-xl border border-cyan-300/20 bg-cyan-300/10 px-4 py-2 text-xs font-semibold text-cyan-200">
              SITE-ONLY FUNDS
            </div>
          </div>
        </div>
      </section>

      {/* Internal funds notice */}
      <div className="rounded-xl border border-blue-400/20 bg-blue-400/[0.06] p-4">
        <p className="text-sm font-semibold text-blue-300">
          About your NexaBank wallet
        </p>

        <p className="mt-2 text-xs leading-6 text-slate-400">
          These are internal demo credits used within the NexaBank
          website. They are not bank deposits or real cash and cannot
          be withdrawn as money.
        </p>
      </div>

      {/* Wallet activity */}
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">Wallet activity</h2>

            <p className="mt-1 text-sm text-slate-400">
              Search and filter your latest transactions.
            </p>
          </div>

          <span className="rounded-full bg-white/5 px-3 py-1 text-xs text-slate-400">
            {filteredTransactions.length} of {transactions.length} shown
          </span>
        </div>

        {/* Search and filters */}
        <div
          className="mt-6 grid gap-3 md:grid-cols-3"
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              event.stopPropagation();
            }
          }}
        >
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                event.stopPropagation();
              }
            }}
            placeholder="Search reference or description..."
            autoComplete="off"
            className="w-full rounded-xl border border-white/10 bg-[#101827] px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400"
          />

          <select
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#101827] px-4 py-3 text-sm text-white outline-none focus:border-cyan-400"
          >
            <option value="all">All transaction types</option>
            <option value="credit">Credits only</option>
            <option value="debit">Debits only</option>
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#101827] px-4 py-3 text-sm text-white outline-none focus:border-cyan-400"
          >
            <option value="all">All statuses</option>
            <option value="posted">Posted</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
            <option value="reversed">Reversed</option>
          </select>
        </div>

        {/* Transaction list */}
        <div className="mt-6 space-y-3">
          {loading ? (
            <p className="py-8 text-center text-sm text-slate-400">
              Loading wallet activity...
            </p>
          ) : filteredTransactions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 py-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white/5 text-xl text-slate-400">
                ↗
              </div>

              <p className="mt-4 text-sm font-semibold text-slate-300">
                No matching transactions
              </p>

              <p className="mt-2 text-xs text-slate-500">
                Try changing your search or filters.
              </p>

              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 text-xs font-semibold text-cyan-400 hover:text-cyan-300"
              >
                Clear filters
              </button>
            </div>
          ) : (
            filteredTransactions.map((transaction) => {
              const isCredit =
                transaction.metadata?.wallet_direction === "credit";

              const isPosted = transaction.status === "posted";

              return (
                <div
                  key={transaction.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/5 bg-white/[0.025] p-4 transition hover:border-cyan-400/20 hover:bg-white/[0.04]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg ${
                        isCredit
                          ? "bg-emerald-500/10 text-emerald-400"
                          : "bg-amber-500/10 text-amber-400"
                      }`}
                    >
                      {isCredit ? "+" : "−"}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {transaction.description}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {formatDate(transaction.created_at)}
                      </p>

                      <p className="mt-1 break-all text-xs text-cyan-400">
                        Reference: {transaction.reference}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${
                            isCredit
                              ? "bg-emerald-500/10 text-emerald-400"
                              : "bg-amber-500/10 text-amber-400"
                          }`}
                        >
                          {isCredit ? "Credit" : "Debit"}
                        </span>

                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${
                            isPosted
                              ? "bg-emerald-500/10 text-emerald-400"
                              : "bg-slate-500/10 text-slate-400"
                          }`}
                        >
                          {transaction.status}
                        </span>
                      </div>
                    </div>
                  </div>

                  <p
                    className={`font-bold ${
                      isCredit
                        ? "text-emerald-400"
                        : "text-amber-400"
                    }`}
                  >
                    {isCredit ? "+" : "−"}
                    {money(transaction.amount_minor)}
                  </p>
                </div>
              );
            })
          )}
        </div>
      </section>
    </main>
  );
}
