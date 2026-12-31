
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Customer = {
  user_id: string;
  email: string;
  full_name: string;
  currency: string;
  balance_minor: number;
};

export function WalletsClient()  {
  const supabase = useMemo(() => createClient(), []);

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [selectedUser, setSelectedUser] = useState("");
  const [amount, setAmount] = useState("");
  const [direction, setDirection] = useState<"credit" | "debit">("credit");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError("");

    const { data, error: loadError } = await supabase.rpc(
      "admin_list_internal_wallet_customers"
    );

    if (loadError) {
      console.error(loadError);
      setError(loadError.message || "Unable to load customers.");
      setLoading(false);
      return;
    }

    setCustomers((data || []) as Customer[]);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const filteredCustomers = customers.filter((customer) => {
    const term = search.toLowerCase();

    return (
      customer.email.toLowerCase().includes(term) ||
      customer.full_name.toLowerCase().includes(term)
    );
  });

  const selectedCustomer = customers.find(
    (customer) => customer.user_id === selectedUser
  );

  const totalBalance = customers.reduce(
    (total, customer) => total + Number(customer.balance_minor),
    0
  );

  async function handleAdjustment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage("");
    setError("");

    const numericAmount = Number(amount);

    if (!selectedUser) {
      setError("Please select a customer.");
      return;
    }

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError("Enter a valid amount greater than zero.");
      return;
    }

    if (numericAmount > 1000000000) {
      setError("The amount is too large.");
      return;
    }

    if (!reason.trim()) {
      setError("Please provide a reason for this adjustment.");
      return;
    }

    const amountMinor = Math.round(numericAmount * 100);

    setSaving(true);

    const { error: adjustmentError } = await supabase.rpc(
      "admin_adjust_internal_wallet",
      {
        p_user_id: selectedUser,
        p_amount_minor: amountMinor,
        p_currency: "NGN",
        p_direction: direction,
        p_reason: reason.trim(),
      }
    );

    if (adjustmentError) {
      console.error(adjustmentError);
      setError(adjustmentError.message || "Wallet adjustment failed.");
      setSaving(false);
      return;
    }

    setMessage(
      `Wallet ${direction === "credit" ? "credited" : "debited"} successfully.`
    );

    setAmount("");
    setReason("");

    await loadCustomers();
    setSaving(false);
  }

  function formatMoney(amountMinor: number) {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 2,
    }).format(Number(amountMinor) / 100);
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 pb-10">
      <section className="relative overflow-hidden rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-[#12243B] via-[#101B30] to-[#0D1424] p-7 sm:p-10">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl" />

        <div className="relative">
          <span className="inline-flex rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-widest text-cyan-300">
            Financial controls
          </span>

          <h1 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Internal Wallets
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-400">
            Manage customer site-only demo credits. Every adjustment is
            recorded in the wallet activity ledger and the customer is
            notified.
          </p>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-[#101827] p-6">
          <p className="text-sm text-slate-400">Registered customers</p>
          <p className="mt-3 text-3xl font-bold text-white">
            {loading ? "—" : customers.length}
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#101827] p-6">
          <p className="text-sm text-slate-400">
            Combined internal NGN credits
          </p>
          <p className="mt-3 text-2xl font-bold text-cyan-300">
            {loading ? "—" : formatMoney(totalBalance)}
          </p>
        </div>
      </section>

      <section className="grid items-start gap-6 xl:grid-cols-[1fr_390px]">
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#101827]">
          <div className="border-b border-white/10 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Customer wallets
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Select a customer to manage their balance.
                </p>
              </div>

              <button
                type="button"
                onClick={loadCustomers}
                disabled={loading}
                className="rounded-xl border border-white/10 px-4 py-2 text-sm font-semibold text-slate-300 transition hover:bg-white/5 disabled:opacity-50"
              >
                ↻ Refresh
              </button>
            </div>

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by customer name or email..."
              className="mt-5 w-full rounded-xl border border-white/10 bg-[#0B1220] px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400/50"
            />
          </div>

          <div className="divide-y divide-white/5">
            {loading ? (
              <div className="p-10 text-center text-sm text-slate-400">
                Loading customer wallets...
              </div>
            ) : error && customers.length === 0 ? (
              <div className="p-8 text-center text-sm text-red-300">
                {error}
              </div>
            ) : filteredCustomers.length === 0 ? (
              <div className="p-10 text-center">
                <p className="font-semibold text-white">
                  No customers found
                </p>
                <p className="mt-2 text-sm text-slate-400">
                  Try another search.
                </p>
              </div>
            ) : (
              filteredCustomers.map((customer) => (
                <button
                  type="button"
                  key={customer.user_id}
                  onClick={() => {
                    setSelectedUser(customer.user_id);
                    setMessage("");
                    setError("");
                  }}
                  className={`flex w-full flex-wrap items-center justify-between gap-4 p-5 text-left transition hover:bg-white/[0.03] ${
                    selectedUser === customer.user_id
                      ? "bg-cyan-400/[0.06] ring-1 ring-inset ring-cyan-400/30"
                      : ""
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-400/10 font-bold text-cyan-300">
                      {(customer.full_name || customer.email || "?")
                        .charAt(0)
                        .toUpperCase()}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">
                        {customer.full_name || "Unnamed customer"}
                      </p>
                      <p className="mt-1 truncate text-xs text-slate-400">
                        {customer.email}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-sm font-bold text-cyan-300">
                      {formatMoney(customer.balance_minor)}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {selectedUser === customer.user_id
                        ? "Selected"
                        : "Select wallet"}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#101827] p-5 sm:p-6">
          <h2 className="text-lg font-bold text-white">
            Adjust wallet
          </h2>
          <p className="mt-1 text-sm leading-6 text-slate-400">
            Credit or debit a customer's internal demo balance.
          </p>

          <div className="mt-5 rounded-xl border border-white/10 bg-[#0B1220] p-4">
            <p className="text-xs text-slate-500">Selected customer</p>
            <p className="mt-2 break-all text-sm font-semibold text-white">
              {selectedCustomer
                ? selectedCustomer.email
                : "No customer selected"}
            </p>
            {selectedCustomer && (
              <p className="mt-2 text-sm font-bold text-cyan-300">
                Current balance:{" "}
                {formatMoney(selectedCustomer.balance_minor)}
              </p>
            )}
          </div>

          <form onSubmit={handleAdjustment} className="mt-5 space-y-4">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-300">
                Adjustment type
              </label>

              <select
                value={direction}
                onChange={(event) =>
                  setDirection(event.target.value as "credit" | "debit")
                }
                className="w-full rounded-xl border border-white/10 bg-[#0B1220] px-4 py-3 text-sm text-white outline-none focus:border-cyan-400/50"
              >
                <option value="credit">Credit wallet (+)</option>
                <option value="debit">Debit wallet (-)</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-300">
                Amount (NGN)
              </label>

              <input
                type="number"
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="Enter amount"
                className="w-full rounded-xl border border-white/10 bg-[#0B1220] px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400/50"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-300">
                Reason for adjustment
              </label>

              <textarea
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                rows={3}
                maxLength={200}
                placeholder="Explain why this wallet is being adjusted..."
                className="w-full resize-none rounded-xl border border-white/10 bg-[#0B1220] px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400/50"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-300">
                {error}
              </div>
            )}

            {message && (
              <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-3 text-sm text-emerald-300">
                {message}
              </div>
            )}

            <button
              type="submit"
              disabled={saving || loading || !selectedUser}
              className={`w-full rounded-xl px-4 py-3.5 text-sm font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-40 ${
                direction === "credit"
                  ? "bg-emerald-600 hover:bg-emerald-500"
                  : "bg-rose-600 hover:bg-rose-500"
              }`}
            >
              {saving
                ? "Processing adjustment..."
                : direction === "credit"
                  ? "Credit customer wallet"
                  : "Debit customer wallet"}
            </button>
          </form>
        </div>
      </section>

      <section className="rounded-2xl border border-amber-400/20 bg-amber-400/5 p-5">
        <h3 className="font-semibold text-amber-300">
          Important wallet information
        </h3>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          These are internal NexaBank demo credits only. They are not
          real deposits, cannot be withdrawn as cash and do not represent
          money held at a financial institution. Every adjustment is
          subject to administrator authorization.
        </p>
      </section>
    </div>
  );
}
