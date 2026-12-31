
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

const currencyInfo: Record<
  string,
  { name: string; symbol: string; region: string }
> = {
  NGN: { name: "Nigerian Naira", symbol: "₦", region: "Nigeria" },
  USD: { name: "US Dollar", symbol: "$", region: "United States" },
  GBP: { name: "British Pound", symbol: "£", region: "United Kingdom" },
  EUR: { name: "Euro", symbol: "€", region: "Europe" },
  CAD: { name: "Canadian Dollar", symbol: "C$", region: "Canada" },
  GHS: { name: "Ghanaian Cedi", symbol: "GH₵", region: "Ghana" },
};

type WalletTransaction = {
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
  } | null;
};

function Loading() {
  return (
    <div className="animate-pulse space-y-5">
      <div className="h-8 w-48 rounded bg-slate-200" />
      <div className="h-64 rounded-3xl bg-slate-200" />
      <div className="h-48 rounded-3xl bg-slate-200" />
    </div>
  );
}

export default async function AccountDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<Loading />}>
      <AccountDetailsContent params={params} />
    </Suspense>
  );
}

async function AccountDetailsContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();

  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">
        Your session could not be verified. Please sign in again.
      </div>
    );
  }

  const { data: account, error } = await supabase
    .from("currency_accounts")
    .select(
      "id, currency, account_name, status, created_at, bank_name, account_number"
    )
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !account) {
    notFound();
  }

  // Explicitly establish a non-null account reference for TypeScript.
  const accountDetails = account!;

  const info = currencyInfo[accountDetails.currency] ?? {
    name: accountDetails.currency,
    symbol: accountDetails.currency,
    region: "Not specified",
  };

  const isApproved =
    accountDetails.status === "approved" ||
    accountDetails.status === "active";

  const isPending = accountDetails.status === "pending";
  const isRejected = accountDetails.status === "rejected";

  const hasBankingDetails = Boolean(
    accountDetails.bank_name && accountDetails.account_number
  );

  const isProvisioned = isApproved && hasBankingDetails;

  let balanceMinor = 0;
  let walletAvailable = false;
  let transactions: WalletTransaction[] = [];
  let walletError = "";

  if (isApproved) {
    const { data: wallet, error: balanceError } = await supabase
      .from("internal_wallets")
      .select("balance_minor")
      .eq("user_id", user.id)
      .eq("currency", accountDetails.currency)
      .maybeSingle();

    if (balanceError) {
      walletError = balanceError.message;
    } else if (wallet) {
      balanceMinor = Number(wallet.balance_minor);
      walletAvailable = true;
    }

    const { data: transactionData, error: transactionError } =
      await supabase
        .from("ledger_transactions")
        .select(
          "id, reference, transaction_type, description, amount_minor, currency, status, created_at, metadata"
        )
        .eq("user_id", user.id)
        .eq("currency", accountDetails.currency)
        .order("created_at", { ascending: false })
        .limit(100);

    if (transactionError) {
      walletError = walletError || transactionError.message;
    } else {
      transactions = (transactionData || []) as WalletTransaction[];
    }
  }

  function formatMoney(amountMinor: number) {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency: accountDetails.currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amountMinor / 100);
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleString("en", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  const statusStyle = isApproved
    ? "bg-green-100 text-green-700"
    : isPending
      ? "bg-amber-100 text-amber-700"
      : isRejected
        ? "bg-red-100 text-red-700"
        : "bg-slate-100 text-slate-600";

  return (
    <div className="space-y-7 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/dashboard/accounts"
            className="text-sm font-semibold text-blue-700 hover:text-blue-900"
          >
            ← All accounts
          </Link>

          <p className="mt-4 text-xs font-bold tracking-[3px] text-blue-700">
            NEXABANK / ACCOUNT DETAILS
          </p>

          <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
            {accountDetails.account_name}
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            {info.name} · {accountDetails.currency}
          </p>
        </div>

        <span
          className={`rounded-full px-4 py-2 text-xs font-bold ${statusStyle}`}
        >
          {accountDetails.status.charAt(0).toUpperCase() +
            accountDetails.status.slice(1)}
        </span>
      </div>

      <section className="relative overflow-hidden rounded-[28px] bg-[#101D3A] p-7 text-white shadow-xl sm:p-9">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-5 -top-10 h-44 w-44 rounded-full border border-white/10" />

        <div className="relative">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold tracking-[3px] text-blue-200">
                NEXABANK ACCOUNT
              </p>
              <p className="mt-2 text-sm text-slate-300">
                {accountDetails.currency} account overview
              </p>
            </div>

            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/10 text-2xl font-bold">
              {info.symbol}
            </div>
          </div>

          <div className="mt-12">
            <p className="text-sm text-slate-300">Available balance</p>

            <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
              {isApproved
                ? walletAvailable
                  ? formatMoney(balanceMinor)
                  : "Initializing..."
                : "Not available"}
            </h2>

            <p className="mt-3 max-w-lg text-sm leading-6 text-slate-300">
              {isApproved
                ? walletAvailable
                  ? "Your available internal account balance is shown above."
                  : "Your account is approved, but its internal balance record is not currently available."
                : "Balance information will become available after your account is approved and provisioned."}
            </p>
          </div>

          <div className="mt-10 flex flex-wrap items-end justify-between gap-5 border-t border-white/10 pt-5">
            <div>
              <p className="text-[10px] font-bold tracking-[2px] text-slate-400">
                ACCOUNT NUMBER
              </p>

              <p className="mt-2 text-lg font-bold tracking-wider text-white">
                {accountDetails.account_number || "Not assigned"}
              </p>

              {accountDetails.bank_name && (
                <p className="mt-1 text-xs text-slate-300">
                  {accountDetails.bank_name}
                </p>
              )}
            </div>

            <div className="text-right">
              <p className="text-[10px] font-bold tracking-[2px] text-slate-400">
                CURRENCY
              </p>
              <p className="mt-2 text-sm font-bold text-white">
                {accountDetails.currency}
              </p>
            </div>
          </div>
        </div>
      </section>

      {isProvisioned && walletAvailable && (
        <section className="rounded-2xl border border-green-200 bg-green-50 p-5">
          <h3 className="font-bold text-green-900">
            Account and balance provisioned
          </h3>
          <p className="mt-2 text-sm leading-6 text-green-800">
            Your {accountDetails.currency} account is approved and its
            independent internal balance is available.
          </p>
        </section>
      )}

      {walletError && (
        <section className="rounded-2xl border border-red-200 bg-red-50 p-5">
          <h3 className="font-bold text-red-900">
            Some account information could not be loaded
          </h3>
          <p className="mt-2 text-sm text-red-800">
            Please refresh the page. If the problem continues, contact
            support.
          </p>
        </section>
      )}

      {isPending && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <h3 className="font-bold text-amber-900">
            Your account request is pending
          </h3>
          <p className="mt-2 text-sm leading-6 text-amber-800">
            Your request has been recorded and is awaiting administrator
            review.
          </p>
        </section>
      )}

      {isRejected && (
        <section className="rounded-2xl border border-red-200 bg-red-50 p-5">
          <h3 className="font-bold text-red-900">
            Account request declined
          </h3>
          <p className="mt-2 text-sm leading-6 text-red-800">
            This account application was not approved. Please contact
            support if you need more information.
          </p>
        </section>
      )}

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
        <h2 className="text-lg font-extrabold text-slate-900">
          Account information
        </h2>

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold text-slate-400">
              ACCOUNT NAME
            </p>
            <p className="mt-2 text-sm font-bold text-slate-800">
              {accountDetails.account_name}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-400">
              ACCOUNT CURRENCY
            </p>
            <p className="mt-2 text-sm font-bold text-slate-800">
              {info.name} ({accountDetails.currency})
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-400">
              ACCOUNT STATUS
            </p>
            <p className="mt-2 text-sm font-bold capitalize text-slate-800">
              {accountDetails.status}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-400">
              BANK NAME
            </p>
            <p className="mt-2 text-sm font-bold text-slate-800">
              {accountDetails.bank_name || "Not provisioned"}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-400">
              ACCOUNT NUMBER
            </p>
            <p className="mt-2 text-sm font-bold tracking-wider text-slate-800">
              {accountDetails.account_number || "Not assigned"}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-400">
              ACCOUNT REGION
            </p>
            <p className="mt-2 text-sm font-bold text-slate-800">
              {info.region}
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              {accountDetails.currency} transaction history
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Activity belonging to this currency balance.
            </p>
          </div>

          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500">
            {transactions.length} transactions
          </span>
        </div>

        <div className="mt-6 space-y-3">
          {!isApproved ? (
            <div className="rounded-2xl border border-dashed border-slate-200 px-5 py-10 text-center text-sm text-slate-500">
              Transactions will become available after account approval.
            </div>
          ) : !walletAvailable ? (
            <div className="rounded-2xl border border-dashed border-slate-200 px-5 py-10 text-center text-sm text-slate-500">
              Your currency balance is not currently available.
            </div>
          ) : transactions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 px-5 py-10 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-xl">
                ↔
              </div>
              <h3 className="mt-4 font-bold text-slate-800">
                No transactions yet
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                Your {accountDetails.currency} wallet activity will appear here.
              </p>
            </div>
          ) : (
            transactions.map((transaction) => {
              const isCredit =
                transaction.metadata?.wallet_direction === "credit";

              return (
                <div
                  key={transaction.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-100 p-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg ${
                        isCredit
                          ? "bg-green-50 text-green-600"
                          : "bg-amber-50 text-amber-600"
                      }`}
                    >
                      {isCredit ? "+" : "−"}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {transaction.description}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {formatDate(transaction.created_at)}
                      </p>
                      <p className="mt-1 break-all text-xs text-slate-400">
                        Reference: {transaction.reference}
                      </p>
                      {transaction.metadata?.reason && (
                        <p className="mt-1 text-xs text-slate-500">
                          Reason: {transaction.metadata.reason}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="text-right">
                    <p
                      className={`text-sm font-bold ${
                        isCredit ? "text-green-600" : "text-amber-600"
                      }`}
                    >
                      {isCredit ? "+" : "−"}
                      {formatMoney(Number(transaction.amount_minor))}
                    </p>
                    <p className="mt-1 text-xs capitalize text-slate-500">
                      {transaction.status}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
      </section>
    </div>
  );
}
