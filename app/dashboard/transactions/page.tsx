"use client";

import Link from "next/link";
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
  metadata: Record<string, unknown> | null;
};

const currencies = ["ALL", "NGN", "USD", "GBP", "EUR", "CAD", "GHS"];

function formatMoney(amountMinor: number, currency: string): string {
  const amount = amountMinor / 100;

  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return currency + " " + amount.toFixed(2);
  }
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function isMoneyIn(transaction: Transaction): boolean {
  const direction = transaction.metadata?.wallet_direction;

  if (direction === "credit") return true;
  if (direction === "debit") return false;

  return [
    "deposit",
    "credit",
    "loan_disbursement",
    "refund",
  ].includes(transaction.transaction_type);
}

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [currency, setCurrency] = useState("ALL");
  const [status, setStatus] = useState("ALL");

  useEffect(() => {
    async function loadTransactions() {
      setLoading(true);
      setError("");

      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setError("Please sign in again to view your transactions.");
        setLoading(false);
        return;
      }

      const { data, error: queryError } = await supabase
        .from("ledger_transactions")
        .select(
          "id, reference, transaction_type, status, description, currency, amount_minor, created_at, metadata"
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(500);

      if (queryError) {
        console.error(queryError);
        setError("Unable to load your transactions. Please try again.");
      } else {
        setTransactions((data ?? []) as Transaction[]);
      }

      setLoading(false);
    }

    loadTransactions();
  }, []);

  const filteredTransactions = useMemo(() => {
    const term = search.trim().toLowerCase();

    return transactions.filter((transaction) => {
      const matchesCurrency =
        currency === "ALL" || transaction.currency === currency;

      const matchesStatus =
        status === "ALL" ||
        transaction.status.toLowerCase() === status.toLowerCase();

      const searchableText = [
        transaction.reference,
        transaction.description ?? "",
        transaction.transaction_type,
        transaction.currency,
      ]
        .join(" ")
        .toLowerCase();

      return (
        matchesCurrency &&
        matchesStatus &&
        (!term || searchableText.includes(term))
      );
    });
  }, [transactions, search, currency, status]);

  return (
    <div className="space-y-7">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[2px] text-blue-700">
            ACCOUNT ACTIVITY
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Transactions
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            View and track activity across all your currency wallets.
          </p>
        </div>

        <Link
          href="/dashboard"
          className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:text-blue-700"
        >
          ← Dashboard
        </Link>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Total transactions
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {transactions.length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Money received</p>
          <p className="mt-2 text-sm font-semibold text-emerald-700">
            Across all currencies
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Check individual transaction currencies below.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Money sent</p>
          <p className="mt-2 text-sm font-semibold text-blue-700">
            Across all currencies
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Check individual transaction currencies below.
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Transaction history
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Select a transaction to view its details and receipt.
            </p>
          </div>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            ↻ Refresh
          </button>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-[minmax(0,1fr)_180px_180px]">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search reference or description..."
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />

          <select
            value={currency}
            onChange={(event) => setCurrency(event.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
          >
            {currencies.map((item) => (
              <option key={item} value={item}>
                {item === "ALL" ? "All currencies" : item}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
          >
            <option value="ALL">All statuses</option>
            <option value="posted">Posted</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
            <option value="reversed">Reversed</option>
          </select>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="border-y border-slate-100 bg-slate-50 text-xs text-slate-500">
              <tr>
                <th className="px-4 py-4 font-semibold">Transaction</th>
                <th className="px-4 py-4 font-semibold">Reference</th>
                <th className="px-4 py-4 font-semibold">Date</th>
                <th className="px-4 py-4 font-semibold">Currency</th>
                <th className="px-4 py-4 font-semibold">Amount</th>
                <th className="px-4 py-4 font-semibold">Status</th>
                <th className="px-4 py-4 text-right font-semibold">Receipt</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-16 text-center text-slate-500">
                    Loading transactions...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={7} className="px-4 py-16 text-center text-red-600">
                    {error}
                  </td>
                </tr>
              ) : filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-16 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-xl text-slate-500">
                      ◷
                    </div>
                    <p className="mt-3 font-semibold text-slate-700">
                      No transactions found
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Try changing your search or filters.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((transaction) => {
                  const moneyIn = isMoneyIn(transaction);
                  const receiptUrl =
                    "/dashboard/transactions/" + transaction.id;

                  return (
                    <tr
                      key={transaction.id}
                      className="transition hover:bg-blue-50/60"
                    >
                      <td className="px-4 py-4">
                        <Link
                          href={receiptUrl}
                          className="block rounded-md outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                        >
                          <p className="font-semibold text-slate-800 hover:text-blue-700">
                            {transaction.description ||
                              transaction.transaction_type}
                          </p>
                          <p className="mt-1 text-xs capitalize text-slate-500">
                            {transaction.transaction_type.replaceAll("_", " ")}
                          </p>
                        </Link>
                      </td>

                      <td className="px-4 py-4 font-mono text-xs text-slate-500">
                        {transaction.reference}
                      </td>

                      <td className="px-4 py-4 text-xs text-slate-500">
                        {formatDate(transaction.created_at)}
                      </td>

                      <td className="px-4 py-4">
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                          {transaction.currency}
                        </span>
                      </td>

                      <td
                        className={
                          "px-4 py-4 font-bold " +
                          (moneyIn ? "text-emerald-700" : "text-slate-900")
                        }
                      >
                        {moneyIn ? "+" : "−"}
                        {formatMoney(
                          transaction.amount_minor,
                          transaction.currency
                        )}
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={
                            "rounded-full px-2.5 py-1 text-xs font-semibold " +
                            (transaction.status === "posted"
                              ? "bg-emerald-50 text-emerald-700"
                              : transaction.status === "pending"
                              ? "bg-amber-50 text-amber-700"
                              : transaction.status === "failed"
                              ? "bg-red-50 text-red-700"
                              : "bg-slate-100 text-slate-600")
                          }
                        >
                          {transaction.status}
                        </span>
                      </td>

                      <td className="px-4 py-4 text-right">
                        <Link
                          href={receiptUrl}
                          className="inline-flex whitespace-nowrap rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
                        >
                          View receipt →
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {!loading && !error && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <p className="text-xs text-slate-500">
              Showing {filteredTransactions.length} of {transactions.length} transactions
            </p>

            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCurrency("ALL");
                setStatus("ALL");
              }}
              className="text-xs font-semibold text-blue-700 hover:underline"
            >
              Clear filters
            </button>
          </div>
        )}
      </section>

      <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-xs leading-5 text-blue-800">
        NexaBank transaction history records internal platform activity.
        These balances and transactions represent internal demo funds, not
        real bank deposits or cash withdrawals.
      </div>
    </div>
  );
}
