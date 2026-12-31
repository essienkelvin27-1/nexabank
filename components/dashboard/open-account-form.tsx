
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const currencies = [
  { code: "NGN", name: "Nigerian Naira", symbol: "₦", region: "Nigeria" },
  { code: "USD", name: "US Dollar", symbol: "$", region: "United States" },
  { code: "GBP", name: "British Pound", symbol: "£", region: "United Kingdom" },
  { code: "EUR", name: "Euro", symbol: "€", region: "Europe" },
  { code: "CAD", name: "Canadian Dollar", symbol: "C$", region: "Canada" },
  { code: "GHS", name: "Ghanaian Cedi", symbol: "GH₵", region: "Ghana" },
];

export default function OpenAccountForm() {
  const router = useRouter();

  const [currency, setCurrency] = useState("NGN");
  const [accountName, setAccountName] = useState("Personal account");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  const selectedCurrency = currencies.find(
    (item) => item.code === currency
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    setLoading(true);
    setMessage("");
    setSuccess(false);

    try {
      const supabase = createClient();

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error("Please sign in again to continue.");
      }

      // Check for an existing account or unresolved application.
      // Rejected applications are deliberately excluded.
      const { data: existingAccount, error: lookupError } = await supabase
        .from("currency_accounts")
        .select("id, status")
        .eq("user_id", user.id)
        .eq("currency", currency)
        .in("status", ["pending", "approved", "active", "suspended"])
        .maybeSingle();

      if (lookupError) {
        throw lookupError;
      }

      if (existingAccount) {
        throw new Error(
          `You already have a ${currency} account or an application awaiting review.`
        );
      }

      // Submit the new application.
      const { error } = await supabase.from("currency_accounts").insert({
        user_id: user.id,
        currency,
        account_name: accountName.trim(),
        status: "pending",
      });

      if (error) {
        if (error.code === "23505") {
          throw new Error(
            `A ${currency} account or pending request already exists. Please refresh and try again.`
          );
        }

        throw error;
      }

      setSuccess(true);
      setMessage(
        `Your ${currency} account request has been submitted successfully. It is pending review.`
      );

      router.refresh();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_12px_45px_rgba(15,23,42,0.06)]">
      <div className="relative overflow-hidden bg-[#101D3A] px-6 py-7 sm:px-8">
        <div className="pointer-events-none absolute -right-12 -top-20 h-56 w-56 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-2 -top-10 h-36 w-36 rounded-full border border-white/10" />

        <div className="relative">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-blue-400" />
            <p className="text-[10px] font-bold tracking-[3px] text-blue-200">
              NEXABANK / ACCOUNT SERVICES
            </p>
          </div>

          <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-white">
            Open a currency account
          </h2>

          <p className="mt-2 max-w-lg text-sm leading-6 text-slate-300">
            Choose a currency and create an account request from your NexaBank
            dashboard.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-7 p-6 sm:p-8">
        <div>
          <div className="mb-4 flex items-center justify-between">
            <label className="text-sm font-bold text-slate-900">
              Choose your currency
            </label>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              6 available
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {currencies.map((item) => {
              const selected = currency === item.code;

              return (
                <button
                  key={item.code}
                  type="button"
                  disabled={loading}
                  onClick={() => setCurrency(item.code)}
                  aria-pressed={selected}
                  className={`group relative min-h-[126px] rounded-2xl border p-4 text-left transition-all duration-200 ${
                    selected
                      ? "border-blue-600 bg-blue-50 shadow-[0_5px_20px_rgba(37,99,235,0.10)] ring-2 ring-blue-600/10"
                      : "border-slate-200 bg-white hover:-translate-y-0.5 hover:border-slate-300 hover:bg-slate-50 hover:shadow-md"
                  } disabled:cursor-not-allowed disabled:opacity-60`}
                >
                  <div className="flex items-start justify-between">
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg font-extrabold ${
                        selected
                          ? "bg-blue-700 text-white"
                          : "bg-slate-100 text-slate-700 group-hover:bg-slate-200"
                      }`}
                    >
                      {item.symbol}
                    </span>

                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                        selected
                          ? "border-blue-600 bg-blue-600 text-white"
                          : "border-slate-300 bg-white"
                      }`}
                    >
                      {selected && (
                        <svg
                          viewBox="0 0 16 16"
                          className="h-3 w-3"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                        >
                          <path
                            d="m3 8 3.2 3.2L13 4.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                    </span>
                  </div>

                  <p
                    className={`mt-3 text-sm font-extrabold ${
                      selected ? "text-blue-800" : "text-slate-900"
                    }`}
                  >
                    {item.code}
                  </p>

                  <p className="mt-1 text-[11px] leading-4 text-slate-500">
                    {item.name}
                  </p>
                </button>
              );
            })}
          </div>

          {selectedCurrency && (
            <div className="mt-4 flex items-center gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-lg font-bold text-blue-700 shadow-sm">
                {selectedCurrency.symbol}
              </span>

              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-900">
                  {selectedCurrency.code} selected
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {selectedCurrency.name} · {selectedCurrency.region}
                </p>
              </div>

              <span className="text-xs font-bold text-blue-700">
                Selected
              </span>
            </div>
          )}
        </div>

        <div>
          <label
            htmlFor="accountName"
            className="mb-2 block text-sm font-bold text-slate-900"
          >
            Account name
          </label>

          <input
            id="accountName"
            type="text"
            value={accountName}
            onChange={(event) => setAccountName(event.target.value)}
            maxLength={80}
            required
            disabled={loading}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
            placeholder="Personal account"
          />

          <p className="mt-2 text-xs text-slate-400">
            Give this account a name that helps you identify it.
          </p>
        </div>

        {message && (
          <div
            className={`rounded-xl border p-4 text-sm leading-6 ${
              success
                ? "border-green-200 bg-green-50 text-green-800"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
            role="status"
          >
            {message}
          </div>
        )}

        <button
          type="submit"
          disabled={loading || !accountName.trim()}
          className="flex w-full items-center justify-center gap-3 rounded-xl bg-blue-700 px-5 py-4 text-sm font-bold text-white shadow-lg shadow-blue-700/20 transition hover:-translate-y-0.5 hover:bg-blue-800 hover:shadow-blue-700/30 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              Submitting request...
            </>
          ) : (
            <>
              Request currency account
              <span className="text-lg">→</span>
            </>
          )}
        </button>

        <p className="text-center text-xs leading-5 text-slate-400">
          Account requests remain pending until checks and provisioning are
          completed. Requesting an account does not activate live banking
          services or assign bank details.
        </p>
      </form>
    </section>
  );
}
