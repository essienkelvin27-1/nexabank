"use client";

import { useEffect, useMemo, useState } from "react";
import BankSelector from "@/components/dashboard/bank-selector";
import RecipientVerification from "@/components/dashboard/recipient-verification";
import { createClient } from "@/lib/supabase/client";

type TransferMethod = "bank" | "internal" | "international";
type Currency = "NGN" | "USD" | "GBP" | "EUR" | "CAD" | "GHS";

const currencies: Currency[] = ["NGN", "USD", "GBP", "EUR", "CAD", "GHS"];

function money(amountMinor: number, currency: Currency) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amountMinor / 100);
}

export default function TransfersPage() {
  const supabase = useMemo(() => createClient(), []);
  const [method, setMethod] = useState<TransferMethod>("bank");
  const [selectedBank, setSelectedBank] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<Currency>("NGN");
  const [reference, setReference] = useState("");
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState(false);
  const [availableBalance, setAvailableBalance] = useState<number | null>(null);
  const [loadingBalance, setLoadingBalance] = useState(false);
  const [sending, setSending] = useState(false);
  const [transferResult, setTransferResult] = useState<{
    reference: string;
    recipient_name: string | null;
    currency: Currency;
    amount_minor: number;
    sender_balance_minor: number;
  } | null>(null);

  useEffect(() => {
    if (method !== "internal") return;

    let active = true;
    async function loadBalance() {
      setLoadingBalance(true);
      setAvailableBalance(null);

      const { data: authData } = await supabase.auth.getUser();
      if (!authData.user) {
        if (active) {
          setMessage("Please sign in again to view your wallet.");
          setLoadingBalance(false);
        }
        return;
      }

      const { data, error } = await supabase
        .from("internal_wallets")
        .select("balance_minor")
        .eq("user_id", authData.user.id)
        .eq("currency", currency)
        .maybeSingle();

      if (!active) return;
      if (error) {
        setMessage("We could not load your available wallet balance.");
      } else {
        setAvailableBalance(data?.balance_minor ?? 0);
      }
      setLoadingBalance(false);
    }

    loadBalance();
    return () => {
      active = false;
    };
  }, [currency, method, supabase]);

  function resetPreview() {
    setPreview(false);
    setTransferResult(null);
    setMessage("");
  }

  function previewTransfer() {
    setMessage("");
    setTransferResult(null);

    if (method === "bank" && !selectedBank) {
      setMessage("Please select the recipient's bank first.");
      return;
    }

    if (method === "bank" && !/^\d{10}$/.test(accountNumber)) {
      setMessage("Please enter a valid 10-digit account number.");
      return;
    }

    if (method === "internal" && !/^\d{10}$/.test(accountNumber)) {
      setMessage("Please enter the recipient's 10-digit NexaBank account number.");
      return;
    }

    const numericAmount = Number(amount);
    if (!amount || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      setMessage("Please enter a valid transfer amount.");
      return;
    }

    if (method === "internal" && availableBalance !== null) {
      const amountMinor = Math.round(numericAmount * 100);
      if (amountMinor > availableBalance) {
        setMessage("The amount is greater than your available wallet balance.");
        return;
      }
    }

    if (method === "bank") {
      setMessage(
        "Your bank transfer details are ready for review. External bank processing is not connected. No money has been sent."
      );
      return;
    }

    setPreview(true);
  }

  async function confirmInternalTransfer() {
    setMessage("");
    setSending(true);

    const amountMinor = Math.round(Number(amount) * 100);
    if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) {
      setMessage("Please enter a valid amount.");
      setSending(false);
      return;
    }

    const { data, error } = await supabase.rpc("internal_transfer", {
      p_recipient_account_number: accountNumber,
      p_currency: currency,
      p_amount_minor: amountMinor,
      p_reference: reference.trim() || null,
    });

    setSending(false);

    if (error) {
      setMessage(error.message || "The transfer could not be completed.");
      return;
    }

    const result = data as {
      reference: string;
      recipient_name: string | null;
      currency: Currency;
      amount_minor: number;
      sender_balance_minor: number;
    };

    setTransferResult(result);
    setAvailableBalance(result.sender_balance_minor);
    setPreview(false);
    setAmount("");
    setReference("");
  }

  const methods = [
    {
      id: "bank" as const,
      icon: "↗",
      title: "Bank transfer",
      description: "Transfer to a Nigerian bank account",
    },
    {
      id: "internal" as const,
      icon: "⇄",
      title: "NexaBank transfer",
      description: "Transfer between NexaBank customers",
    },
    {
      id: "international" as const,
      icon: "◎",
      title: "International",
      description: "Send money across borders",
    },
  ];

  return (
    <div className="space-y-7 pb-10">
      <div className="relative overflow-hidden rounded-3xl bg-[#101D3A] p-7 text-white md:p-9">
        <div className="absolute -right-12 -top-20 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl" />
        <div className="absolute -bottom-24 right-32 h-48 w-48 rounded-full bg-indigo-400/10 blur-3xl" />
        <div className="relative z-10">
          <p className="text-sm font-semibold text-blue-300">PAYMENTS & TRANSFERS</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">
            Move money with confidence.
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">
            Send internal NexaBank demo funds between customer wallets, or prepare external transfer details.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <span className="rounded-full border border-white/10 bg-white/10 px-4 py-2 text-xs font-semibold text-blue-100">
              Six supported currencies
            </span>
            <span className="rounded-full border border-white/10 bg-white/10 px-4 py-2 text-xs font-semibold text-blue-100">
              Secure dashboard
            </span>
          </div>
        </div>
      </div>

      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-slate-900">Choose transfer method</h2>
          <p className="mt-1 text-sm text-slate-500">Select how you want to send money.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {methods.map((item) => {
            const active = method === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setMethod(item.id);
                  setAccountNumber("");
                  resetPreview();
                }}
                className={`rounded-2xl border p-5 text-left transition ${
                  active
                    ? "border-blue-600 bg-blue-50 shadow-sm ring-2 ring-blue-600/10"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm"
                }`}
              >
                <div className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl text-xl font-bold ${
                  active ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700"
                }`}>
                  {item.icon}
                </div>
                <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                <p className="mt-1 text-xs leading-5 text-slate-500">{item.description}</p>
                <div className="mt-4 flex items-center justify-between">
                  <span className={`text-xs font-bold ${active ? "text-blue-700" : "text-slate-400"}`}>
                    {active ? "Selected" : "Select method"}
                  </span>
                  <span className={`flex h-5 w-5 items-center justify-center rounded-full border text-xs ${
                    active ? "border-blue-600 bg-blue-600 text-white" : "border-slate-300 text-transparent"
                  }`}>✓</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid items-start gap-6 xl:grid-cols-[1.5fr_0.8fr]">
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-slate-900">Transfer details</h2>
            <p className="mt-1 text-sm text-slate-500">Enter the recipient and payment information.</p>
          </div>

          {method === "bank" ? (
            <div className="space-y-6">
              <BankSelector selectedBank={selectedBank} onSelect={(bank) => {
                setSelectedBank(bank);
                resetPreview();
              }} />
              <div>
                <label className="mb-2 block text-sm font-bold text-slate-700">Recipient account number</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={10}
                  value={accountNumber}
                  onChange={(event) => {
                    setAccountNumber(event.target.value.replace(/\D/g, "").slice(0, 10));
                    resetPreview();
                  }}
                  placeholder="Enter 10-digit account number"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                />
                <p className="mt-2 text-xs text-slate-400">{accountNumber.length}/10 digits</p>
              </div>
              <RecipientVerification bank={selectedBank} accountNumber={accountNumber} />
            </div>
          ) : method === "internal" ? (
            <div className="space-y-5">
              <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4">
                <p className="text-sm font-bold text-blue-900">NexaBank customer transfer</p>
                <p className="mt-1 text-xs leading-5 text-blue-800">
                  Send internal demo funds to another approved NexaBank currency account. Transfers do not move real money and cannot be withdrawn as cash.
                </p>
              </div>
              <div>
                <label className="mb-2 block text-sm font-bold text-slate-700">Transfer currency</label>
                <select
                  value={currency}
                  onChange={(event) => {
                    setCurrency(event.target.value as Currency);
                    resetPreview();
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none focus:border-blue-500 focus:bg-white"
                >
                  {currencies.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-2 block text-sm font-bold text-slate-700">Recipient NexaBank account number</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={10}
                  value={accountNumber}
                  onChange={(event) => {
                    setAccountNumber(event.target.value.replace(/\D/g, "").slice(0, 10));
                    resetPreview();
                  }}
                  placeholder="Enter recipient's 10-digit account number"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                />
                <p className="mt-2 text-xs text-slate-400">{accountNumber.length}/10 digits</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-semibold text-slate-500">Your available {currency} wallet balance</p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {loadingBalance ? "Loading balance..." : availableBalance === null ? "Balance unavailable" : money(availableBalance, currency)}
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-xl text-blue-700">◎</div>
              <h3 className="font-bold text-slate-900">International transfers</h3>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
                International payment processing is not connected yet. No funds can be sent using this option.
              </p>
            </div>
          )}

          {method !== "international" && (
            <div className="mt-6 space-y-5 border-t border-slate-100 pt-6">
              <div>
                <label className="mb-2 block text-sm font-bold text-slate-700">Amount</label>
                <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 px-4 transition focus-within:border-blue-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-500/10">
                  <span className="mr-3 text-sm font-bold text-slate-500">{method === "internal" ? currency : "₦"}</span>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={amount}
                    onChange={(event) => {
                      setAmount(event.target.value);
                      resetPreview();
                    }}
                    placeholder="0.00"
                    className="w-full bg-transparent py-3.5 text-sm font-semibold text-slate-900 outline-none"
                  />
                  <span className="ml-3 text-xs font-bold text-slate-400">{method === "internal" ? currency : "NGN"}</span>
                </div>
              </div>
              <div>
                <label className="mb-2 block text-sm font-bold text-slate-700">
                  Payment reference <span className="ml-2 font-normal text-slate-400">Optional</span>
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={reference}
                  onChange={(event) => {
                    setReference(event.target.value);
                    resetPreview();
                  }}
                  placeholder="What is this payment for?"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                />
              </div>

              {method === "internal" && preview ? (
                <div className="space-y-4 rounded-2xl border border-blue-200 bg-blue-50 p-5">
                  <h3 className="font-bold text-blue-950">Review your transfer</h3>
                  <div className="space-y-2 text-sm text-blue-900">
                    <div className="flex justify-between gap-3"><span>Recipient account</span><strong>{accountNumber}</strong></div>
                    <div className="flex justify-between gap-3"><span>Amount</span><strong>{money(Math.round(Number(amount) * 100), currency)}</strong></div>
                    <div className="flex justify-between gap-3"><span>Reference</span><strong className="max-w-[60%] break-words text-right">{reference.trim() || "NexaBank transfer"}</strong></div>
                  </div>
                  <p className="text-xs leading-5 text-blue-800">Confirming will debit your wallet and credit the recipient's matching currency wallet immediately.</p>
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <button type="button" disabled={sending} onClick={confirmInternalTransfer} className="flex-1 rounded-xl bg-blue-700 px-5 py-3.5 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-60">
                      {sending ? "Processing..." : "Confirm and send"}
                    </button>
                    <button type="button" disabled={sending} onClick={() => setPreview(false)} className="rounded-xl border border-blue-200 bg-white px-5 py-3.5 text-sm font-bold text-blue-800 disabled:opacity-60">
                      Go back
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={previewTransfer}
                  disabled={method === "internal" && (loadingBalance || availableBalance === null)}
                  className="w-full rounded-xl bg-blue-700 px-5 py-4 text-sm font-bold text-white shadow-lg shadow-blue-700/20 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Preview transfer details →
                </button>
              )}

              {message && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <p className="text-sm leading-6 text-amber-900">{message}</p>
                </div>
              )}

              {transferResult && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                  <p className="font-bold text-emerald-900">Transfer completed successfully</p>
                  <p className="mt-1 text-sm text-emerald-800">
                    {money(transferResult.amount_minor, transferResult.currency)} was sent to {transferResult.recipient_name || "the NexaBank recipient"}.
                  </p>
                  <p className="mt-3 text-xs text-emerald-800">Reference: {transferResult.reference}</p>
                  <p className="mt-2 text-xs text-emerald-800">New available balance: {money(transferResult.sender_balance_minor, transferResult.currency)}</p>
                </div>
              )}
            </div>
          )}
        </section>

        <div className="space-y-6">
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-bold text-slate-900">Saved beneficiaries</h2>
            <div className="py-9 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-xl text-slate-400">♙</div>
              <p className="text-sm font-semibold text-slate-700">No beneficiaries saved</p>
              <p className="mt-1 text-xs leading-5 text-slate-400">Beneficiary management will be added in a later step.</p>
            </div>
          </section>
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-bold text-slate-900">Transfer activity</h2>
            <div className="py-9 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-xl text-slate-400">↗</div>
              <p className="text-sm font-semibold text-slate-700">Transfer activity is recorded</p>
              <p className="mt-1 text-xs leading-5 text-slate-400">Completed NexaBank transfers appear in your transaction history and notifications.</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
