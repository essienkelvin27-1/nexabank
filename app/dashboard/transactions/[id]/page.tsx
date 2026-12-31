
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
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
  completed_at: string | null;
  metadata: Record<string, unknown> | null;
};

function formatMoney(amountMinor: number, currency: string) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amountMinor / 100);
}

function formatDate(value: string | null) {
  if (!value) return "Not available";

  return new Intl.DateTimeFormat("en", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function TransactionDetailsPage() {
  const params = useParams<{ id: string }>();
  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadTransaction() {
      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setError("Please sign in to view this transaction.");
        setLoading(false);
        return;
      }

      const { data, error: queryError } = await supabase
        .from("ledger_transactions")
        .select(
          "id, reference, transaction_type, status, description, currency, amount_minor, created_at, completed_at, metadata"
        )
        .eq("id", params.id)
        .eq("user_id", user.id)
        .maybeSingle();

      if (queryError || !data) {
        setError("Transaction not found or you do not have permission to view it.");
      } else {
        setTransaction(data as Transaction);
      }

      setLoading(false);
    }

    loadTransaction();
  }, [params.id]);

  function downloadReceipt() {
    if (!transaction) return;
    window.print();
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
        Loading transaction details...
      </div>
    );
  }

  if (error || !transaction) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <h1 className="text-xl font-bold text-slate-900">
          Transaction unavailable
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          {error || "We could not find this transaction."}
        </p>
        <Link
          href="/dashboard/transactions"
          className="mt-5 inline-block rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white"
        >
          Back to transactions
        </Link>
      </div>
    );
  }

  const moneyIn = transaction.metadata?.wallet_direction === "credit";
  const reason =
    typeof transaction.metadata?.reason === "string"
      ? transaction.metadata.reason
      : null;

  const balanceAfter =
    typeof transaction.metadata?.balance_after_minor === "number"
      ? transaction.metadata.balance_after_minor
      : null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <p className="text-xs font-bold tracking-[2px] text-blue-700">
            ACCOUNT ACTIVITY
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">
            Transaction details
          </h1>
        </div>

        <Link
          href="/dashboard/transactions"
          className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700"
        >
          ← Back
        </Link>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="bg-gradient-to-br from-[#102C60] via-[#174F99] to-[#287BC2] p-7 text-white sm:p-9">
          <div className="flex items-center justify-between">
            <span className="text-xl font-extrabold tracking-tight">
              NexaBank
            </span>
            <span className="text-sm font-semibold tracking-widest">
              RECEIPT
            </span>
          </div>

          <div className="mt-10">
            <p className="text-sm text-blue-100">
              Transaction amount
            </p>
            <h2 className="mt-2 text-4xl font-bold tracking-tight">
              {formatMoney(transaction.amount_minor, transaction.currency)}
            </h2>
            <span className="mt-4 inline-flex rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold uppercase tracking-wide">
              {transaction.status}
            </span>
          </div>
        </div>

        <div className="p-6 sm:p-9">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Transaction reference
              </p>
              <p className="mt-2 break-all font-mono text-sm font-bold text-slate-800">
                {transaction.reference}
              </p>
            </div>
            <div className="rounded-xl bg-blue-50 px-3 py-2 text-sm font-bold text-blue-700">
              {transaction.currency}
            </div>
          </div>

          <div className="mt-6 space-y-5">
            <Detail label="Description">
              {transaction.description || "Account transaction"}
            </Detail>

            <Detail label="Transaction type">
              {transaction.transaction_type.replaceAll("_", " ")}
            </Detail>

            <Detail label="Date initiated">
              {formatDate(transaction.created_at)}
            </Detail>

            <Detail label="Date completed">
              {formatDate(transaction.completed_at)}
            </Detail>

            <Detail label="Direction">
              {transaction.metadata?.wallet_direction
                ? String(transaction.metadata.wallet_direction)
                : moneyIn
                  ? "Money received"
                  : "Transaction adjustment"}
            </Detail>

            {reason && (
              <Detail label="Reason">
                {reason}
              </Detail>
            )}

            {balanceAfter !== null && (
              <Detail label="Balance after transaction">
                {formatMoney(balanceAfter, transaction.currency)}
              </Detail>
            )}
          </div>

          <div className="mt-8 rounded-xl border border-blue-100 bg-blue-50 p-4 text-xs leading-5 text-blue-800">
            This receipt confirms an internal NexaBank platform transaction.
            It is not proof of a real-world bank transfer, cash deposit or
            withdrawal.
          </div>

          <div className="mt-7 flex flex-wrap gap-3 print:hidden">
            <button
              type="button"
              onClick={downloadReceipt}
              className="flex-1 rounded-xl bg-blue-700 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-blue-800"
            >
              ↓ Download receipt (PDF)
            </button>

            <Link
              href="/dashboard/transactions"
              className="rounded-xl border border-slate-200 px-5 py-3.5 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Close
            </Link>
          </div>
        </div>
      </section>

      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 15mm;
          }

          body {
            background: white !important;
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }

          body * {
            visibility: hidden;
          }

          body main,
          body main * {
            visibility: visible;
          }

          body main {
            position: absolute;
            inset: 0;
            width: 100%;
          }
        }
      `}</style>
    </div>
  );
}

function Detail({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap justify-between gap-2">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="max-w-[65%] text-right text-sm font-semibold capitalize text-slate-800">
        {children}
      </span>
    </div>
  );
}
