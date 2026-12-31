
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import OpenAccountForm from "@/components/dashboard/open-account-form";

const currencies = [
  { code: "NGN", name: "Nigerian Naira", symbol: "₦" },
  { code: "USD", name: "US Dollar", symbol: "$" },
  { code: "GBP", name: "British Pound", symbol: "£" },
  { code: "EUR", name: "Euro", symbol: "€" },
  { code: "CAD", name: "Canadian Dollar", symbol: "C$" },
  { code: "GHS", name: "Ghanaian Cedi", symbol: "GH₵" },
];

function AccountsLoading() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="h-10 w-56 rounded-lg bg-slate-200" />
      <div className="h-64 rounded-3xl bg-slate-200" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {currencies.map((currency) => (
          <div key={currency.code} className="h-40 rounded-2xl bg-slate-200" />
        ))}
      </div>
    </div>
  );
}

export default function AccountsPage() {
  return (
    <Suspense fallback={<AccountsLoading />}>
      <AccountsContent />
    </Suspense>
  );
}

async function AccountsContent() {
  await connection();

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

  const { data: accounts, error } = await supabase
    .from("currency_accounts")
    .select(
      "id, currency, account_name, status, created_at, bank_name, account_number"
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">
        We could not load your accounts. Please refresh the page and try again.
      </div>
    );
  }

  const getStatusStyle = (status: string) => {
    switch (status) {
      case "approved":
      case "active":
        return "bg-emerald-100 text-emerald-700";
      case "pending":
        return "bg-amber-100 text-amber-700";
      case "rejected":
        return "bg-red-100 text-red-700";
      case "suspended":
        return "bg-orange-100 text-orange-700";
      default:
        return "bg-slate-100 text-slate-600";
    }
  };

  const getStatusLabel = (status: string) =>
    status.charAt(0).toUpperCase() + status.slice(1);

  return (
    <div className="space-y-8 pb-10">
      <div>
        <p className="text-xs font-bold tracking-[3px] text-blue-700">
          NEXABANK / ACCOUNTS
        </p>

        <h1 className="mt-3 text-3xl font-extrabold text-slate-900">
          Your accounts
        </h1>

        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
          Manage your currency accounts and view your assigned NexaBank
          banking details.
        </p>
      </div>

      <OpenAccountForm />

      <section>
        <div className="mb-5">
          <h2 className="text-xl font-bold text-slate-900">
            Supported currencies
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Your approved accounts and their banking details.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {currencies.map((currency) => {
            const account = accounts?.find(
              (item) => item.currency === currency.code
            );

            const hasBankingDetails =
              account?.status === "approved" ||
              account?.status === "active";

            return (
              <div
                key={currency.code}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-xl font-bold text-blue-700">
                      {currency.symbol}
                    </div>

                    <h3 className="mt-4 font-bold text-slate-900">
                      {currency.name}
                    </h3>

                    <p className="mt-1 text-sm font-semibold text-slate-500">
                      {currency.code}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      account
                        ? getStatusStyle(account.status)
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {account ? getStatusLabel(account.status) : "Not opened"}
                  </span>
                </div>

                {account && hasBankingDetails && account.account_number ? (
                  <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50 p-4">
                    <p className="text-[10px] font-bold tracking-widest text-blue-600">
                      NEXABANK ACCOUNT NUMBER
                    </p>

                    <p className="mt-2 text-xl font-extrabold tracking-wider text-slate-900">
                      {account.account_number}
                    </p>

                    <p className="mt-2 text-xs font-semibold text-slate-500">
                      {account.bank_name || "NexaBank"}
                    </p>
                  </div>
                ) : (
                  <div className="mt-5 rounded-xl bg-slate-50 p-4">
                    <p className="text-sm text-slate-500">
                      {account?.status === "pending"
                        ? "Your application is awaiting review."
                        : account?.status === "rejected"
                          ? "This application was declined. You may submit a new request."
                          : "Banking details will appear after approval."}
                    </p>
                  </div>
                )}

                <div className="mt-5 border-t border-slate-100 pt-4">
                  {account ? (
                    <Link
                      href={`/dashboard/accounts/${account.id}`}
                      className="text-sm font-bold text-blue-700 hover:text-blue-900"
                    >
                      View account details →
                    </Link>
                  ) : (
                    <p className="text-sm text-slate-400">
                      No account request yet.
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <div className="mb-5">
          <h2 className="text-xl font-bold text-slate-900">
            Your account requests
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            All account applications submitted through NexaBank.
          </p>
        </div>

        {!accounts || accounts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-xl">
              +
            </div>

            <h3 className="mt-4 font-bold text-slate-800">
              No accounts yet
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Submit an account request using the form above to get started.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {accounts.map((account) => (
              <Link
                key={account.id}
                href={`/dashboard/accounts/${account.id}`}
                className="flex flex-col gap-3 border-b border-slate-100 p-5 transition last:border-b-0 hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-bold text-slate-900">
                    {account.account_name}
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    {account.currency} account
                  </p>

                  {account.account_number && (
                    <p className="mt-2 text-sm font-bold tracking-wider text-blue-700">
                      {account.account_number}
                    </p>
                  )}

                  {account.bank_name && (
                    <p className="mt-1 text-xs text-slate-400">
                      {account.bank_name}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${getStatusStyle(
                      account.status
                    )}`}
                  >
                    {getStatusLabel(account.status)}
                  </span>

                  <span className="text-sm font-bold text-blue-700">
                    View →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5">
        <h3 className="font-bold text-blue-900">
          About NexaBank account details
        </h3>

        <p className="mt-2 text-sm leading-6 text-blue-800">
          Approved accounts receive an automatically assigned NexaBank
          account number. 
        </p>
      </div>
    </div>
  );
}
