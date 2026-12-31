
"use client";

import { useMemo, useState } from "react";

const money = (amount: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2,
  }).format(amount);

export default function LoanCalculator() {
  const [amount, setAmount] = useState("100000");
  const [term, setTerm] = useState("12");

  const calculation = useMemo(() => {
    const principal = Math.max(0, Number(amount) || 0);
    const months = Math.max(1, Number(term) || 1);

    const interest = principal * 0.217;
    const total = principal + interest;
    const monthly = total / months;
    const dailyLateCharge = principal * 0.0089;

    return {
      principal,
      interest,
      total,
      monthly,
      dailyLateCharge,
    };
  }, [amount, term]);

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className="bg-[#101D3A] p-6 text-white md:p-7">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-300">
          NexaBank tools
        </p>

        <h2 className="mt-2 text-2xl font-bold">
          Loan calculator
        </h2>

        <p className="mt-2 text-sm leading-6 text-slate-300">
          Estimate your loan interest and repayment before applying.
        </p>
      </div>

      <div className="grid gap-7 p-6 md:grid-cols-2 md:p-7">
        <div className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-bold text-slate-700">
              Loan amount
            </label>

            <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 px-4 focus-within:border-blue-500 focus-within:bg-white">
              <span className="mr-3 font-bold text-slate-500">₦</span>

              <input
                type="number"
                min="1"
                step="0.01"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                className="w-full bg-transparent py-4 text-sm outline-none"
                placeholder="Enter amount"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-slate-700">
              Repayment period
            </label>

            <select
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm outline-none focus:border-blue-500"
            >
              {[3, 6, 9, 12, 18, 24, 36, 48, 60].map((months) => (
                <option key={months} value={months}>
                  {months} months
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
            <p className="text-xs font-bold text-blue-800">
              DEMO PRICING
            </p>
            <p className="mt-2 text-sm leading-6 text-blue-900">
              One-time interest: 21.7% of the original loan amount.
              Late charge: 0.89% of the original principal per overdue day.
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-slate-50 p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Estimated repayment
          </p>

          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {money(calculation.total)}
          </p>

          <div className="mt-5 space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <span className="text-sm text-slate-500">
                Principal
              </span>
              <span className="text-sm font-bold text-slate-900">
                {money(calculation.principal)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <span className="text-sm text-slate-500">
                One-time interest
              </span>
              <span className="text-sm font-bold text-slate-900">
                {money(calculation.interest)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <span className="text-sm text-slate-500">
                Repayment period
              </span>
              <span className="text-sm font-bold text-slate-900">
                {term} months
              </span>
            </div>

            <div className="rounded-xl bg-white p-4">
              <p className="text-xs font-semibold text-slate-500">
                Estimated monthly repayment
              </p>
              <p className="mt-1 text-xl font-extrabold text-blue-700">
                {money(calculation.monthly)}
              </p>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-xs font-bold text-amber-800">
                Late payment charge per overdue day
              </p>
              <p className="mt-1 text-lg font-extrabold text-amber-900">
                {money(calculation.dailyLateCharge)}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-100 px-6 py-4">
        <p className="text-xs leading-5 text-slate-400">
          These are estimates based on NexaBank's configured demo pricing.
          Monthly repayment is calculated by dividing the total repayment
          evenly across the selected term. This calculator does not create
          a loan or initiate a payment.
        </p>
      </div>
    </section>
  );
}
