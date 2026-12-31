
"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Transaction = {
  id: string;
  reference: string;
  transaction_type: string;
  status: string;
  description: string | null;
  currency: string;
  amount_minor: number;
  created_at: string;
};

const money = (minor: number, currency: string) => {
  const amount = Number(minor || 0) / 100;

  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
};

const dateLabel = (date: string) =>
  new Date(date).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export default function AnalyticsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [period, setPeriod] = useState("all");

  useEffect(() => {
    let active = true;

    async function loadAnalytics() {
      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        if (active) {
          setError("Please sign in again to view your analytics.");
          setLoading(false);
        }
        return;
      }

      const { data, error: queryError } = await supabase
        .from("ledger_transactions")
        .select(
          "id, reference, transaction_type, status, description, currency, amount_minor, created_at"
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (!active) return;

      if (queryError) {
        setError(queryError.message);
      } else {
        setTransactions((data || []) as Transaction[]);
      }

      setLoading(false);
    }

    loadAnalytics();

    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    if (period === "all") return transactions;

    const days = Number(period);
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;

    return transactions.filter(
      (transaction) =>
        new Date(transaction.created_at).getTime() >= cutoff
    );
  }, [transactions, period]);

  const posted = filtered.filter((item) => item.status === "posted");
  const pending = filtered.filter((item) => item.status === "pending");
  const failed = filtered.filter(
    (item) => ["failed", "reversed"].includes(item.status)
  );

  const currencies = useMemo(() => {
    const totals = new Map<string, number>();

    posted.forEach((transaction) => {
      const current = totals.get(transaction.currency) || 0;
      totals.set(
        transaction.currency,
        current + Number(transaction.amount_minor || 0)
      );
    });

    return Array.from(totals.entries()).sort((a, b) =>
      a[0].localeCompare(b[0])
    );
  }, [posted]);

  const typeBreakdown = useMemo(() => {
    const totals = new Map<string, number>();

    filtered.forEach((transaction) => {
      const type = transaction.transaction_type || "other";
      totals.set(type, (totals.get(type) || 0) + 1);
    });

    return Array.from(totals.entries()).sort((a, b) => b[1] - a[1]);
  }, [filtered]);

  return (
    <main className="min-h-screen bg-[#080d19] px-4 py-7 text-white sm:px-7 lg:px-9">
      <div className="mx-auto max-w-7xl space-y-8">
        <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-cyan-400">
              Financial overview
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              Analytics
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              Understand your recorded transaction activity.
            </p>
          </div>

          <select
            value={period}
            onChange={(event) => setPeriod(event.target.value)}
            className="rounded-xl border border-white/10 bg-[#111a2b] px-4 py-3 text-sm text-white outline-none focus:border-cyan-400"
          >
            <option value="all">All time</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="365">Last 12 months</option>
          </select>
        </section>

        {loading ? (
          <div className="rounded-3xl border border-white/10 bg-[#111a2b] p-12 text-center text-slate-400">
            Loading your analytics...
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-400/20 bg-red-400/10 p-5 text-sm text-red-300">
            {error}
          </div>
        ) : (
          <>
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                {
                  label: "Total transactions",
                  value: filtered.length.toString(),
                  note: "Recorded activity",
                },
                {
                  label: "Posted transactions",
                  value: posted.length.toString(),
                  note: "Marked as posted",
                },
                {
                  label: "Pending transactions",
                  value: pending.length.toString(),
                  note: "Awaiting processing",
                },
                {
                  label: "Failed / reversed",
                  value: failed.length.toString(),
                  note: "Not completed",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl border border-white/[0.07] bg-gradient-to-br from-[#17243a] to-[#101827] p-5 shadow-xl"
                >
                  <p className="text-sm text-slate-400">{item.label}</p>
                  <p className="mt-4 text-3xl font-semibold tracking-tight">
                    {item.value}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">{item.note}</p>
                </div>
              ))}
            </section>

            <section className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
              <div className="rounded-3xl border border-white/[0.07] bg-[#111a2b] p-6">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold">
                      Posted transaction value
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Totals grouped separately by currency
                    </p>
                  </div>
                  <span className="rounded-full bg-cyan-400/10 px-3 py-1 text-xs text-cyan-300">
                    Verified records
                  </span>
                </div>

                {currencies.length === 0 ? (
                  <div className="mt-8 rounded-2xl border border-dashed border-white/10 p-8 text-center">
                    <p className="text-sm text-slate-300">
                      No posted transactions yet.
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                      Your transaction totals will appear here when posted
                      records are available.
                    </p>
                  </div>
                ) : (
                  <div className="mt-7 space-y-5">
                    {currencies.map(([currency, total]) => (
                      <div key={currency}>
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-sm font-medium text-slate-300">
                            {currency}
                          </span>
                          <span className="text-lg font-semibold">
                            {money(total, currency)}
                          </span>
                        </div>
                        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/5">
                          <div className="h-full w-full rounded-full bg-gradient-to-r from-cyan-500 to-blue-500" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-3xl border border-white/[0.07] bg-[#111a2b] p-6">
                <h2 className="text-lg font-semibold">
                  Transaction categories
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Grouped by recorded transaction type
                </p>

                {typeBreakdown.length === 0 ? (
                  <div className="mt-8 rounded-2xl border border-dashed border-white/10 p-8 text-center text-sm text-slate-400">
                    No transaction activity to analyse yet.
                  </div>
                ) : (
                  <div className="mt-6 space-y-4">
                    {typeBreakdown.map(([type, count]) => (
                      <div key={type}>
                        <div className="mb-2 flex justify-between gap-3 text-sm">
                          <span className="capitalize text-slate-300">
                            {type.replaceAll("_", " ")}
                          </span>
                          <span className="font-semibold">{count}</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-white/5">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-blue-500"
                            style={{
                              width: `${(count / filtered.length) * 100}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            <section className="rounded-3xl border border-white/[0.07] bg-[#111a2b] p-6">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-lg font-semibold">
                    Recent transaction activity
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Your latest records from NexaBank
                  </p>
                </div>
                <span className="text-xs text-slate-500">
                  {filtered.length} record(s)
                </span>
              </div>

              {filtered.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-dashed border-white/10 p-10 text-center">
                  <p className="text-sm text-slate-300">
                    Nothing to analyse yet
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    Your transaction activity will appear here when records
                    exist.
                  </p>
                </div>
              ) : (
                <div className="mt-6 overflow-x-auto">
                  <table className="w-full min-w-[620px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-slate-500">
                        <th className="pb-4 font-medium">Transaction</th>
                        <th className="pb-4 font-medium">Date</th>
                        <th className="pb-4 font-medium">Amount</th>
                        <th className="pb-4 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.slice(0, 20).map((transaction) => (
                        <tr
                          key={transaction.id}
                          className="border-b border-white/[0.05] last:border-0"
                        >
                          <td className="py-4">
                            <p className="font-medium text-white">
                              {transaction.description ||
                                transaction.transaction_type}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {transaction.reference}
                            </p>
                          </td>
                          <td className="py-4 text-slate-400">
                            {dateLabel(transaction.created_at)}
                          </td>
                          <td className="py-4 font-medium">
                            {money(
                              transaction.amount_minor,
                              transaction.currency
                            )}
                          </td>
                          <td className="py-4">
                            <span
                              className={`rounded-full px-3 py-1 text-xs ${
                                transaction.status === "posted"
                                  ? "bg-emerald-400/10 text-emerald-300"
                                  : transaction.status === "pending"
                                  ? "bg-amber-400/10 text-amber-300"
                                  : "bg-red-400/10 text-red-300"
                              }`}
                            >
                              {transaction.status.replaceAll("_", " ")}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <p className="text-xs leading-6 text-slate-500">
              Analytics are calculated from transaction records currently
              stored in your account. They are not a statement of available
              funds. Income and spending classifications will be added when
              the transaction ledger has the required verified debit and
              credit data.
            </p>
          </>
        )}
      </div>
    </main>
  );
}
