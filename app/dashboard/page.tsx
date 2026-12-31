
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import BalanceCard from "@/components/dashboard/balance-card";
import { createClient } from "@/lib/supabase/server";

const currencies = [
  { code: "NGN", name: "Nigerian Naira", symbol: "₦" },
  { code: "USD", name: "US Dollar", symbol: "$" },
  { code: "GBP", name: "British Pound", symbol: "£" },
  { code: "EUR", name: "Euro", symbol: "€" },
  { code: "CAD", name: "Canadian Dollar", symbol: "C$" },
  { code: "GHS", name: "Ghanaian Cedi", symbol: "GH₵" },
];

type Wallet = {
  currency: string;
  balance_minor: number;
};

async function CurrencyWalletOverview() {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let wallets: Wallet[] = [];

  if (user) {
    const { data, error } = await supabase
      .from("internal_wallets")
      .select("currency, balance_minor")
      .eq("user_id", user.id);

    if (error) {
      console.error("Could not load currency wallets:", error.message);
    } else {
      wallets = (data ?? []) as Wallet[];
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Your currency wallets
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            View your available balances across supported currencies.
          </p>
        </div>

        <Link
          href="/dashboard/accounts"
          className="text-sm font-semibold text-blue-700 hover:underline"
        >
          Manage accounts →
        </Link>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {currencies.map((currency) => {
          const wallet = wallets.find(
            (item) => item.currency === currency.code
          );

          const hasWallet = Boolean(wallet);

          const amount = hasWallet
            ? Number(wallet?.balance_minor ?? 0) / 100
            : 0;

          const formattedBalance = new Intl.NumberFormat("en", {
            style: "currency",
            currency: currency.code,
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }).format(amount);

          return (
            <Link
              key={currency.code}
              href="/dashboard/accounts"
              className="group rounded-xl border border-slate-200 bg-slate-50 p-4 transition hover:border-blue-300 hover:bg-blue-50/40"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-lg font-bold text-blue-800 shadow-sm">
                  {currency.symbol}
                </div>

                <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-slate-600">
                  {currency.code}
                </span>
              </div>

              <p className="mt-4 text-sm font-semibold text-slate-700">
                {currency.name}
              </p>

              {hasWallet ? (
                <p className="mt-1 text-xl font-bold tracking-tight text-slate-900">
                  {formattedBalance}
                </p>
              ) : (
                <p className="mt-2 text-sm font-semibold text-slate-400">
                  Wallet not provisioned
                </p>
              )}

              <p className="mt-2 text-xs text-slate-500">
                {hasWallet
                  ? "Available internal balance"
                  : "Request this currency account to get started"}
              </p>
            </Link>
          );
        })}
      </div>

      <p className="mt-5 rounded-xl border border-blue-100 bg-blue-50 p-3 text-xs leading-5 text-blue-800">
        These are NexaBank internal demo balances. Each currency has a
        separate balance and is managed within the platform.
      </p>
    </section>
  );
}

function CurrencyWalletFallback() {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="h-5 w-48 animate-pulse rounded bg-slate-200" />
      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {currencies.map((currency) => (
          <div
            key={currency.code}
            className="h-32 animate-pulse rounded-xl bg-slate-100"
          />
        ))}
      </div>
    </section>
  );
}

export default function DashboardPage() {
  return (
    <div className="space-y-7">
      {/* Welcome heading */}
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[2px] text-blue-700">
            PERSONAL BANKING
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Dashboard
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Welcome to your NexaBank financial workspace.
          </p>
        </div>

        <Link
          href="/dashboard/accounts"
          className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:text-blue-700"
        >
          View accounts →
        </Link>
      </section>

      {/* Main dashboard columns */}
      <div className="grid items-start gap-6 2xl:grid-cols-[minmax(0,1fr)_320px]">
        {/* Main financial workspace */}
        <div className="min-w-0 space-y-6">
          <BalanceCard />

          {/* Multi-currency wallet overview */}
          <Suspense fallback={<CurrencyWalletFallback />}>
            <CurrencyWalletOverview />
          </Suspense>

          {/* Cash flow */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Cash flow
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Monthly money coming in and going out.
                </p>
              </div>

              <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-500">
                Monthly overview
              </span>
            </div>

            <div className="mt-6 flex min-h-52 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 px-5 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-xl text-blue-700">
                ↗
              </div>
              <h3 className="mt-4 font-semibold text-slate-800">
                Your cash flow will appear here
              </h3>
              <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                Once your accounts have recorded transactions, this chart
                will compare monthly inflows and outflows.
              </p>
            </div>

            <div className="mt-5 flex flex-wrap gap-5">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                Money in
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
                Money out
              </div>
            </div>
          </section>

          {/* Transaction ledger */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Recent transactions
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Keep track of your account activity.
                </p>
              </div>

              <Link
                href="/dashboard/transactions"
                className="text-sm font-semibold text-blue-700 hover:underline"
              >
                View all →
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="border-y border-slate-100 bg-slate-50 text-xs text-slate-500">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Recipient</th>
                    <th className="px-6 py-4 font-semibold">Category</th>
                    <th className="px-6 py-4 font-semibold">Date</th>
                    <th className="px-6 py-4 font-semibold">Amount</th>
                    <th className="px-6 py-4 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center">
                      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-xl text-slate-500">
                        ◷
                      </div>
                      <p className="mt-3 font-semibold text-slate-700">
                        No transactions yet
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Your transaction records will appear here.
                      </p>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Right context rail */}
        <aside className="space-y-6">
          {/* Cards panel */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-900">Your cards</h2>
              <Link
                href="/dashboard/cards"
                className="text-xs font-semibold text-blue-700 hover:underline"
              >
                Manage →
              </Link>
            </div>

            <div className="mt-5 overflow-hidden rounded-2xl bg-gradient-to-br from-[#102C60] via-[#174F99] to-[#287BC2] p-5 text-white">
              <div className="flex items-center justify-between">
                <span className="text-lg font-extrabold tracking-tight">
                  NexaBank
                </span>
                <span className="text-xl">▣</span>
              </div>

              <div className="mt-9">
                <p className="text-[10px] tracking-[2px] text-blue-100">
                  CARD PREVIEW
                </p>
                <p className="mt-2 text-sm font-semibold">
                  No card issued
                </p>
              </div>

              <div className="mt-5 flex items-end justify-between">
                <span className="text-xs text-blue-100">
                  Not yet provisioned
                </span>
                <span className="text-xs font-semibold">NEXA</span>
              </div>
            </div>

            <p className="mt-4 text-xs leading-5 text-slate-500">
              Your card details and card controls will become available
              after a supported card is issued.
            </p>

            <Link
              href="/dashboard/cards"
              className="mt-4 block rounded-xl border border-slate-200 py-3 text-center text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Go to card management
            </Link>
          </section>

          {/* Beneficiaries */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold text-slate-900">Quick send</h2>
              <Link
                href="/dashboard/transfers"
                className="text-xs font-semibold text-blue-700 hover:underline"
              >
                Transfers →
              </Link>
            </div>

            <div className="mt-5 rounded-xl bg-slate-50 px-4 py-7 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-blue-100 text-xl text-blue-700">
                +
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-800">
                No saved beneficiaries
              </p>
              <p className="mt-2 text-xs leading-5 text-slate-500">
                Your saved recipients will appear here when you add them.
              </p>
            </div>

            <Link
              href="/dashboard/transfers"
              className="mt-4 block rounded-xl bg-blue-700 py-3 text-center text-sm font-bold text-white transition hover:bg-blue-800"
            >
              Go to transfers
            </Link>
          </section>

          {/* Support panel */}
          <section className="rounded-2xl bg-slate-900 p-5 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-lg">
                ?
              </div>
              <div>
                <h2 className="text-sm font-bold">Need help?</h2>
                <p className="mt-1 text-xs text-slate-300">
                  We're here to assist.
                </p>
              </div>
            </div>

            <Link
              href="/dashboard/support"
              className="mt-5 block rounded-xl bg-white px-4 py-3 text-center text-sm font-bold text-slate-900 hover:bg-slate-100"
            >
              Contact support
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
