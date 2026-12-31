
import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import LoanLendingToggle from "./loan-lending-toggle";
import LoanReviewActions from "./loan-review-actions";

type LoanApplication = {
  id: string;
  user_id: string;
  requested_amount_minor: number;
  approved_amount_minor: number | null;
  currency: string;
  term_months: number;
  purpose: string;
  status: string;
  interest_rate_percent: number | null;
  late_fee_daily_percent: number | null;
  repayment_due_at: string | null;
  created_at: string;
};

type LoanPricing = {
  one_time_interest_percent: number;
  daily_late_fee_percent: number;
  late_fee_basis: string;
  lending_enabled: boolean;
};

function money(amountMinor: number, currency: string) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amountMinor / 100);
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    pending: "border-amber-400/20 bg-amber-400/10 text-amber-300",
    under_review: "border-blue-400/20 bg-blue-400/10 text-blue-300",
    approved: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
    rejected: "border-red-400/20 bg-red-400/10 text-red-300",
    withdrawn: "border-slate-400/20 bg-slate-400/10 text-slate-400",
  };

  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${
        styles[status] ?? "border-white/10 bg-white/5 text-slate-300"
      }`}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}

async function LoansContent() {
  await connection();

  const supabase = await createClient();

  const [{ data, error }, { data: pricingData, error: pricingError }] =
    await Promise.all([
      supabase
        .from("loan_applications")
        .select(
          "id, user_id, requested_amount_minor, approved_amount_minor, currency, term_months, purpose, status, interest_rate_percent, late_fee_daily_percent, repayment_due_at, created_at"
        )
        .order("created_at", { ascending: false }),

      supabase
        .from("loan_pricing_settings")
        .select(
          "one_time_interest_percent, daily_late_fee_percent, late_fee_basis, lending_enabled"
        )
        .eq("id", 1)
        .maybeSingle(),
    ]);

  const loans = (data ?? []) as LoanApplication[];
  const pricing = pricingData as LoanPricing | null;

  const pending = loans.filter((loan) => loan.status === "pending").length;
  const underReview = loans.filter(
    (loan) => loan.status === "under_review"
  ).length;
  const approved = loans.filter((loan) => loan.status === "approved").length;
  const rejected = loans.filter((loan) => loan.status === "rejected").length;

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <section>
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-400">
          Credit management
        </p>

        <h2 className="mt-2 text-3xl font-bold">Loan Applications</h2>

        <p className="mt-2 text-sm text-slate-400">
          Review customer loan applications and manage internal demo lending.
        </p>
      </section>

      {error && (
        <div className="rounded-2xl border border-red-400/20 bg-red-400/5 p-5 text-sm text-red-300">
          Could not load loan applications: {error.message}
        </div>
      )}

      {pricingError && (
        <div className="rounded-2xl border border-red-400/20 bg-red-400/5 p-5 text-sm text-red-300">
          Could not load lending settings: {pricingError.message}
        </div>
      )}

      <section
        className={`rounded-2xl border p-5 ${
          pricing?.lending_enabled
            ? "border-amber-400/20 bg-amber-400/5"
            : "border-blue-400/20 bg-blue-400/5"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Internal demo lending
            </p>

            <h3 className="mt-2 text-lg font-bold">
              {pricing?.lending_enabled
                ? "Lending enabled"
                : "Lending currently disabled"}
            </h3>

            <p className="mt-1 text-sm text-slate-400">
              {pricing?.lending_enabled
                ? "The internal lending setting is enabled."
                : "Customers cannot submit new loan applications while lending is disabled."}
            </p>
          </div>

          <span className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-300">
            {pricing?.lending_enabled ? "ENABLED" : "DISABLED"}
          </span>
        </div>

        {pricing && (
          <LoanLendingToggle
            initialEnabled={pricing.lending_enabled === true}
          />
        )}

        {pricing && (
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-[#101827] p-4">
              <p className="text-xs text-slate-500">One-time interest</p>
              <p className="mt-2 text-xl font-bold text-cyan-300">
                {Number(pricing.one_time_interest_percent).toFixed(2)}%
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#101827] p-4">
              <p className="text-xs text-slate-500">Daily late charge</p>
              <p className="mt-2 text-xl font-bold text-amber-300">
                {Number(pricing.daily_late_fee_percent).toFixed(2)}%
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#101827] p-4">
              <p className="text-xs text-slate-500">
                Late charge calculated on
              </p>
              <p className="mt-2 text-sm font-bold text-white">
                Original principal
              </p>
            </div>
          </div>
        )}
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Total applications",
            value: loans.length,
            color: "text-white",
          },
          {
            label: "Pending review",
            value: pending,
            color: "text-amber-300",
          },
          {
            label: "Under review",
            value: underReview,
            color: "text-blue-300",
          },
          {
            label: "Approved",
            value: approved,
            color: "text-emerald-300",
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-white/10 bg-[#101827] p-5"
          >
            <p className="text-sm text-slate-400">{item.label}</p>
            <p className={`mt-3 text-3xl font-bold ${item.color}`}>
              {item.value}
            </p>
          </div>
        ))}
      </section>

      <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#101827]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-5">
          <div>
            <h3 className="font-semibold">Customer loan applications</h3>
            <p className="mt-1 text-xs text-slate-500">
              Review applications and manage their decisions.
            </p>
          </div>

          <span className="rounded-lg border border-cyan-400/20 bg-cyan-400/10 px-3 py-2 text-xs text-cyan-300">
            {loans.length} records
          </span>
        </div>

        {loans.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <div className="text-4xl">💳</div>
            <h3 className="mt-4 font-semibold">
              No loan applications yet
            </h3>
            <p className="mt-2 text-sm text-slate-400">
              New customer applications will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1250px] text-left text-sm">
              <thead className="bg-white/[0.03] text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-4">Application</th>
                  <th className="px-5 py-4">Customer ID</th>
                  <th className="px-5 py-4">Requested amount</th>
                  <th className="px-5 py-4">Term</th>
                  <th className="px-5 py-4">Purpose</th>
                  <th className="px-5 py-4">Date submitted</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/5">
                {loans.map((loan) => (
                  <tr
                    key={loan.id}
                    className="transition hover:bg-white/[0.025]"
                  >
                    <td className="px-5 py-5">
                      <p className="font-medium text-white">
                        {loan.currency} loan
                      </p>

                      <p className="mt-1 font-mono text-xs text-slate-500">
                        {loan.id.slice(0, 8)}
                      </p>
                    </td>

                    <td className="px-5 py-5 font-mono text-xs text-slate-400">
                      {loan.user_id.slice(0, 8)}...
                    </td>

                    <td className="px-5 py-5 font-semibold text-cyan-300">
                      {money(loan.requested_amount_minor, loan.currency)}
                    </td>

                    <td className="px-5 py-5 text-slate-300">
                      {loan.term_months} months
                    </td>

                    <td className="max-w-[220px] px-5 py-5 text-slate-400">
                      <p className="truncate" title={loan.purpose}>
                        {loan.purpose}
                      </p>
                    </td>

                    <td className="px-5 py-5 text-slate-400">
                      {new Date(loan.created_at).toLocaleString()}
                    </td>

                    <td className="px-5 py-5">
                      <StatusBadge status={loan.status} />
                    </td>

                    <td className="px-5 py-5">
                      <LoanReviewActions
                        loanId={loan.id}
                        status={loan.status}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-white/10 bg-[#101827] p-5">
        <h3 className="font-semibold">Loan review overview</h3>

        <p className="mt-2 text-sm text-slate-400">
          {rejected} application(s) rejected so far. Approved applications
          should be credited through the secure internal wallet review process.
        </p>
      </section>

      <p className="text-xs leading-6 text-slate-500">
        All displayed loan amounts and pricing are internal demo figures only.
        They are not real bank funds, deposits, or live lending services.
      </p>
    </div>
  );
}

export default function AdminLoansPage() {
  return (
    <Suspense
      fallback={
        <div className="animate-pulse rounded-2xl border border-white/10 bg-[#101827] p-10 text-center text-cyan-300">
          Loading loan applications...
        </div>
      }
    >
      <LoansContent />
    </Suspense>
  );
}
