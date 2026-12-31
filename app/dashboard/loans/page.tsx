
"use client";

import { FormEvent, useEffect, useState } from "react";
import LoanCalculator from "@/components/dashboard/loan-calculator";
import { createClient } from "@/lib/supabase/client";

type LoanApplication = {
  id: string;
  requested_amount_minor: number;
  term_months: number;
  purpose: string;
  status: string;
  created_at: string;
};

type SavingsGoal = {
  id: string;
  name: string;
  target_amount_minor: number;
  target_date: string | null;
  created_at: string;
};

type Contribution = {
  id: string;
  goal_id: string;
  amount_minor: number;
  note: string | null;
  status: "pending_review" | "accepted" | "rejected";
  created_at: string;
};

const money = (minor: number | string) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2,
  }).format(Number(minor) / 100);

const dateLabel = (date: string) =>
  new Date(date).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

function statusStyle(status: string) {
  if (status === "approved" || status === "accepted")
    return "bg-green-50 text-green-700";
  if (status === "rejected") return "bg-red-50 text-red-700";
  if (status === "under_review") return "bg-blue-50 text-blue-700";
  return "bg-amber-50 text-amber-700";
}

export default function LoansPage() {
  const supabase = createClient();

  const [activeTab, setActiveTab] = useState<"loans" | "savings">("loans");
  const [applications, setApplications] = useState<LoanApplication[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">("success");

  const [lendingEnabled, setLendingEnabled] = useState(false);

  const [loanAmount, setLoanAmount] = useState("");
  const [loanTerm, setLoanTerm] = useState("12");
  const [loanPurpose, setLoanPurpose] = useState("");

  const [goalName, setGoalName] = useState("");
  const [goalAmount, setGoalAmount] = useState("");
  const [goalDate, setGoalDate] = useState("");

  const [contributionAmounts, setContributionAmounts] = useState<Record<string, string>>({});
  const [contributionNotes, setContributionNotes] = useState<Record<string, string>>({});
  const [expandedHistory, setExpandedHistory] = useState<string | null>(null);

  const [editingGoal, setEditingGoal] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editAmount, setEditAmount] = useState("");
  const [editDate, setEditDate] = useState("");

  async function loadData() {
    setLoading(true);

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      setMessage("Please sign in again to access your records.");
      setMessageType("error");
      setLoading(false);
      return;
    }

    const [
      loanResult,
      goalResult,
      contributionResult,
      pricingResult,
    ] = await Promise.all([
      supabase
        .from("loan_applications")
        .select("id, requested_amount_minor, term_months, purpose, status, created_at")
        .order("created_at", { ascending: false }),

      supabase
        .from("savings_goals")
        .select("id, name, target_amount_minor, target_date, created_at")
        .order("created_at", { ascending: false }),

      supabase
        .from("savings_contribution_requests")
        .select("id, goal_id, amount_minor, note, status, created_at")
        .order("created_at", { ascending: false }),

      supabase
        .from("loan_pricing_settings")
        .select("lending_enabled")
        .eq("id", 1)
        .maybeSingle(),
    ]);

    setLendingEnabled(
      !pricingResult.error &&
      pricingResult.data?.lending_enabled === true
    );

    if (
      loanResult.error ||
      goalResult.error ||
      contributionResult.error ||
      pricingResult.error
    ) {
      setMessage(
        loanResult.error?.message ||
          goalResult.error?.message ||
          contributionResult.error?.message ||
          pricingResult.error?.message ||
          "Unable to load your records."
      );
      setMessageType("error");
    } else {
      setApplications((loanResult.data || []) as LoanApplication[]);
      setGoals((goalResult.data || []) as SavingsGoal[]);
      setContributions((contributionResult.data || []) as Contribution[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submitLoan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setSubmitting(true);

    const { data: currentPricing, error: pricingError } = await supabase
      .from("loan_pricing_settings")
      .select("lending_enabled")
      .eq("id", 1)
      .maybeSingle();

    if (pricingError || currentPricing?.lending_enabled !== true) {
      setLendingEnabled(false);
      setMessage(
        "Loan applications are currently unavailable. Please try again later."
      );
      setMessageType("error");
      setSubmitting(false);
      return;
    }

    const amount = Number(loanAmount);
    const amountMinor = Math.round(amount * 100);

    if (
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !Number.isSafeInteger(amountMinor)
    ) {
      setMessage("Enter a valid loan amount.");
      setMessageType("error");
      setSubmitting(false);
      return;
    }

    if (loanPurpose.trim().length < 10) {
      setMessage(
        "Please explain the purpose of the loan in at least 10 characters."
      );
      setMessageType("error");
      setSubmitting(false);
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setMessage("Your session has expired. Please sign in again.");
      setMessageType("error");
      setSubmitting(false);
      return;
    }

    const { error } = await supabase.from("loan_applications").insert({
      user_id: user.id,
      requested_amount_minor: amountMinor,
      currency: "NGN",
      term_months: Number(loanTerm),
      purpose: loanPurpose.trim(),
      status: "pending",
    });

    if (error) {
      setMessage(
        error.message.includes("currently unavailable")
          ? "Loan applications are currently unavailable. Please try again later."
          : error.message
      );
      setMessageType("error");
    } else {
      setMessage(
        "Your loan application has been submitted and saved. It is awaiting review."
      );
      setMessageType("success");
      setLoanAmount("");
      setLoanTerm("12");
      setLoanPurpose("");
      await loadData();
    }

    setSubmitting(false);
  }

  async function createSavingsGoal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    const amount = Number(goalAmount);
    const amountMinor = Math.round(amount * 100);

    if (!goalName.trim() || goalName.trim().length < 2) {
      setMessage("Please enter a name for your savings goal.");
      setMessageType("error");
      return;
    }

    if (
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !Number.isSafeInteger(amountMinor)
    ) {
      setMessage("Enter a valid savings target.");
      setMessageType("error");
      return;
    }

    setSubmitting(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setMessage("Your session has expired. Please sign in again.");
      setMessageType("error");
      setSubmitting(false);
      return;
    }

    const { error } = await supabase.from("savings_goals").insert({
      user_id: user.id,
      name: goalName.trim(),
      target_amount_minor: amountMinor,
      currency: "NGN",
      target_date: goalDate || null,
    });

    if (error) {
      setMessage(error.message);
      setMessageType("error");
    } else {
      setMessage("Your savings goal has been created and saved.");
      setMessageType("success");
      setGoalName("");
      setGoalAmount("");
      setGoalDate("");
      await loadData();
    }

    setSubmitting(false);
  }

  async function submitContribution(
    event: FormEvent<HTMLFormElement>,
    goalId: string
  ) {
    event.preventDefault();
    setMessage("");

    const amount = Number(contributionAmounts[goalId]);
    const amountMinor = Math.round(amount * 100);
    const note = contributionNotes[goalId]?.trim() || "";

    if (
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !Number.isSafeInteger(amountMinor)
    ) {
      setMessage("Enter a valid contribution amount.");
      setMessageType("error");
      return;
    }

    if (note.length > 300) {
      setMessage("Your note must be 300 characters or fewer.");
      setMessageType("error");
      return;
    }

    setSubmitting(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setMessage("Your session has expired. Please sign in again.");
      setMessageType("error");
      setSubmitting(false);
      return;
    }

    const { error } = await supabase
      .from("savings_contribution_requests")
      .insert({
        user_id: user.id,
        goal_id: goalId,
        amount_minor: amountMinor,
        currency: "NGN",
        note: note || null,
        status: "pending_review",
      });

    if (error) {
      setMessage(error.message);
      setMessageType("error");
    } else {
      setMessage(
        "Your contribution record has been submitted for review. No money has been transferred."
      );
      setMessageType("success");

      setContributionAmounts((current) => ({
        ...current,
        [goalId]: "",
      }));

      setContributionNotes((current) => ({
        ...current,
        [goalId]: "",
      }));

      await loadData();
    }

    setSubmitting(false);
  }

  function startEditing(goal: SavingsGoal) {
    setEditingGoal(goal.id);
    setEditName(goal.name);
    setEditAmount(String(Number(goal.target_amount_minor) / 100));
    setEditDate(goal.target_date || "");
    setMessage("");
  }

  async function saveGoalEdit(
    event: FormEvent<HTMLFormElement>,
    goalId: string
  ) {
    event.preventDefault();
    setMessage("");

    const amount = Number(editAmount);
    const amountMinor = Math.round(amount * 100);

    if (editName.trim().length < 2 || editName.trim().length > 80) {
      setMessage("The goal name must contain 2 to 80 characters.");
      setMessageType("error");
      return;
    }

    if (
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !Number.isSafeInteger(amountMinor)
    ) {
      setMessage("Enter a valid target amount.");
      setMessageType("error");
      return;
    }

    setSubmitting(true);

    const { error } = await supabase
      .from("savings_goals")
      .update({
        name: editName.trim(),
        target_amount_minor: amountMinor,
        target_date: editDate || null,
      })
      .eq("id", goalId);

    if (error) {
      setMessage(error.message);
      setMessageType("error");
    } else {
      setMessage("Your savings goal has been updated.");
      setMessageType("success");
      setEditingGoal(null);
      await loadData();
    }

    setSubmitting(false);
  }

  return (
    <div className="space-y-7 pb-12">
      <section className="relative overflow-hidden rounded-3xl bg-[#101D3A] p-7 text-white md:p-9">
        <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-indigo-500/10 blur-3xl" />

        <div className="relative z-10">
          <p className="text-xs font-bold tracking-[0.2em] text-blue-300">
            FINANCIAL PLANNING
          </p>
          <h1 className="mt-3 text-3xl font-bold md:text-4xl">
            Loans & Savings
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">
            Submit loan applications and organise your savings goals with NexaBank.
          </p>
        </div>
      </section>

      <div className="flex gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
        <button
          type="button"
          onClick={() => {
            setActiveTab("loans");
            setMessage("");
          }}
          className={`flex-1 rounded-xl px-4 py-3 text-sm font-bold transition ${
            activeTab === "loans"
              ? "bg-[#101D3A] text-white"
              : "text-slate-500 hover:bg-slate-50"
          }`}
        >
          Loans
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("savings");
            setMessage("");
          }}
          className={`flex-1 rounded-xl px-4 py-3 text-sm font-bold transition ${
            activeTab === "savings"
              ? "bg-[#101D3A] text-white"
              : "text-slate-500 hover:bg-slate-50"
          }`}
        >
          Savings
        </button>
      </div>

      {message && (
        <div
          className={`rounded-xl border p-4 text-sm leading-6 ${
            messageType === "success"
              ? "border-green-200 bg-green-50 text-green-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {message}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-blue-700" />
          <p className="mt-3 text-sm text-slate-500">
            Loading your financial records...
          </p>
        </div>
      ) : activeTab === "loans" ? (
        <div className="space-y-6">
          <LoanCalculator />

          <div className="grid items-start gap-6 xl:grid-cols-[1fr_0.9fr]">
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:p-7">
              <div className="mb-6">
                <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
                  LOAN APPLICATION
                </span>

                <h2 className="mt-4 text-xl font-bold text-slate-900">
                  Apply for a loan
                </h2>

                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Submit your requested amount and repayment preference for review.
                </p>
              </div>

              {!lendingEnabled ? (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-2xl">
                    🔒
                  </div>

                  <h3 className="mt-4 text-lg font-bold text-amber-900">
                    Loan applications currently unavailable
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-amber-800">
                    NexaBank is not currently accepting new loan applications.
                    Please check again later.
                  </p>

                  <span className="mt-4 inline-flex rounded-full bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-800">
                    TEMPORARILY DISABLED
                  </span>

                  <button
                    type="button"
                    onClick={loadData}
                    className="mt-5 block w-full rounded-xl border border-amber-200 bg-white px-4 py-3 text-sm font-bold text-amber-900 transition hover:bg-amber-100"
                  >
                    Check availability again
                  </button>
                </div>
              ) : (
                <form onSubmit={submitLoan} className="space-y-5">
                  <div>
                    <label className="mb-2 block text-sm font-bold text-slate-700">
                      Requested amount
                    </label>

                    <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 px-4 focus-within:border-blue-500 focus-within:bg-white">
                      <span className="mr-3 font-bold text-slate-500">₦</span>

                      <input
                        type="number"
                        min="1"
                        step="0.01"
                        required
                        value={loanAmount}
                        onChange={(e) => setLoanAmount(e.target.value)}
                        placeholder="Enter amount"
                        className="w-full bg-transparent py-4 text-sm outline-none"
                      />

                      <span className="text-xs font-bold text-slate-400">
                        NGN
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-bold text-slate-700">
                      Preferred repayment period
                    </label>

                    <select
                      value={loanTerm}
                      onChange={(e) => setLoanTerm(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm outline-none focus:border-blue-500"
                    >
                      {[3, 6, 9, 12, 18, 24, 36, 48, 60].map((term) => (
                        <option key={term} value={term}>
                          {term} months
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-bold text-slate-700">
                      Purpose of loan
                    </label>

                    <textarea
                      required
                      minLength={10}
                      maxLength={1000}
                      rows={4}
                      value={loanPurpose}
                      onChange={(e) => setLoanPurpose(e.target.value)}
                      placeholder="Briefly explain why you need the loan..."
                      className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:bg-white"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-xl bg-blue-700 px-5 py-4 text-sm font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting
                      ? "Submitting..."
                      : "Submit loan application →"}
                  </button>

                  <p className="text-xs leading-5 text-slate-400">
                    Applications are subject to admin review. Any approved
                    credits are internal NexaBank demo funds, not real bank
                    deposits or cash. No loan is guaranteed by submitting this
                    form.
                  </p>
                </form>
              )}
            </section>

            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:p-7">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Your applications
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Applications saved to your account
                  </p>
                </div>

                <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600">
                  {applications.length}
                </span>
              </div>

              {applications.length === 0 ? (
                <div className="py-12 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-xl">
                    ▤
                  </div>

                  <p className="mt-4 text-sm font-bold text-slate-800">
                    No applications yet
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    Your submitted applications will appear here.
                  </p>
                </div>
              ) : (
                <div className="mt-5 space-y-3">
                  {applications.map((application) => (
                    <div
                      key={application.id}
                      className="rounded-2xl border border-slate-100 bg-slate-50 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-bold text-slate-900">
                          {money(application.requested_amount_minor)}
                        </p>

                        <span
                          className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase ${statusStyle(
                            application.status
                          )}`}
                        >
                          {application.status.replace("_", " ")}
                        </span>
                      </div>

                      <p className="mt-2 text-xs text-slate-500">
                        {application.term_months} month repayment preference
                      </p>

                      <p className="mt-2 text-xs leading-5 text-slate-600">
                        {application.purpose}
                      </p>

                      <p className="mt-3 text-[10px] text-slate-400">
                        Submitted {dateLabel(application.created_at)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      ) : (
        <div className="grid items-start gap-6 xl:grid-cols-[0.85fr_1.15fr]">
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:p-7">
            <span className="rounded-full bg-green-50 px-3 py-1.5 text-xs font-bold text-green-700">
              SAVINGS PLANNER
            </span>

            <h2 className="mt-4 text-xl font-bold text-slate-900">
              Create a savings goal
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Give your target a name, choose an amount and set a target date.
            </p>

            <form onSubmit={createSavingsGoal} className="mt-6 space-y-5">
              <div>
                <label className="mb-2 block text-sm font-bold text-slate-700">
                  Goal name
                </label>

                <input
                  required
                  minLength={2}
                  maxLength={80}
                  value={goalName}
                  onChange={(e) => setGoalName(e.target.value)}
                  placeholder="e.g. New laptop"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-slate-700">
                  Target amount
                </label>

                <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 px-4 focus-within:border-blue-500 focus-within:bg-white">
                  <span className="mr-3 font-bold text-slate-500">₦</span>

                  <input
                    required
                    type="number"
                    min="1"
                    step="0.01"
                    value={goalAmount}
                    onChange={(e) => setGoalAmount(e.target.value)}
                    placeholder="Enter target amount"
                    className="w-full bg-transparent py-4 text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-slate-700">
                  Target date
                  <span className="ml-2 font-normal text-slate-400">
                    Optional
                  </span>
                </label>

                <input
                  type="date"
                  value={goalDate}
                  onChange={(e) => setGoalDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-blue-700 px-5 py-4 text-sm font-bold text-white transition hover:bg-blue-800 disabled:opacity-60"
              >
                {submitting ? "Saving..." : "Create savings goal →"}
              </button>

              <p className="text-xs leading-5 text-slate-400">
                This creates a savings target, not a deposit account. It does
                not move, hold or invest money.
              </p>
            </form>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:p-7">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Your savings goals
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Track your targets and contribution records
                </p>
              </div>

              <span className="rounded-full bg-green-50 px-3 py-1.5 text-xs font-bold text-green-700">
                {goals.length} goals
              </span>
            </div>

            {goals.length === 0 ? (
              <div className="py-12 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-green-50 text-xl text-green-700">
                  ◈
                </div>

                <p className="mt-4 text-sm font-bold text-slate-800">
                  No savings goals yet
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  Create your first goal to start planning.
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-5">
                {goals.map((goal) => {
                  const goalContributions = contributions.filter(
                    (item) => item.goal_id === goal.id
                  );

                  const acceptedTotal = goalContributions
                    .filter((item) => item.status === "accepted")
                    .reduce(
                      (total, item) => total + Number(item.amount_minor),
                      0
                    );

                  const target = Number(goal.target_amount_minor);

                  const progress =
                    target > 0
                      ? Math.min(100, (acceptedTotal / target) * 100)
                      : 0;

                  return (
                    <div
                      key={goal.id}
                      className="rounded-2xl border border-slate-200 bg-slate-50 p-4 md:p-5"
                    >
                      {editingGoal === goal.id ? (
                        <form
                          onSubmit={(event) =>
                            saveGoalEdit(event, goal.id)
                          }
                          className="space-y-4"
                        >
                          <h3 className="font-bold text-slate-900">
                            Edit savings goal
                          </h3>

                          <input
                            required
                            minLength={2}
                            maxLength={80}
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            placeholder="Goal name"
                            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
                          />

                          <input
                            required
                            type="number"
                            min="1"
                            step="0.01"
                            value={editAmount}
                            onChange={(e) => setEditAmount(e.target.value)}
                            placeholder="Target amount"
                            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
                          />

                          <input
                            type="date"
                            value={editDate}
                            onChange={(e) => setEditDate(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
                          />

                          <div className="flex gap-2">
                            <button
                              type="submit"
                              disabled={submitting}
                              className="flex-1 rounded-xl bg-blue-700 px-4 py-3 text-sm font-bold text-white disabled:opacity-60"
                            >
                              {submitting ? "Saving..." : "Save changes"}
                            </button>

                            <button
                              type="button"
                              onClick={() => setEditingGoal(null)}
                              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-600"
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      ) : (
                        <>
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-sm font-bold text-slate-900">
                                {goal.name}
                              </p>

                              <p className="mt-1 text-xs text-slate-500">
                                Target: {money(target)}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => startEditing(goal)}
                              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition hover:border-blue-300 hover:text-blue-700"
                            >
                              Edit
                            </button>
                          </div>

                          <div className="mt-5 flex items-end justify-between gap-3">
                            <div>
                              <p className="text-xs text-slate-500">
                                Accepted planning records
                              </p>

                              <p className="mt-1 text-lg font-bold text-slate-900">
                                {money(acceptedTotal)}
                              </p>
                            </div>

                            <p className="text-sm font-bold text-blue-700">
                              {progress.toFixed(1)}%
                            </p>
                          </div>

                          <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-200">
                            <div
                              className="h-full rounded-full bg-blue-600 transition-all"
                              style={{ width: `${progress}%` }}
                            />
                          </div>

                          <p className="mt-2 text-xs text-slate-500">
                            Remaining target:{" "}
                            {money(Math.max(0, target - acceptedTotal))}
                          </p>

                          <p className="mt-3 text-xs text-slate-500">
                            Target date:{" "}
                            {goal.target_date
                              ? dateLabel(`${goal.target_date}T00:00:00`)
                              : "Not set"}
                          </p>

                          <div className="mt-5 border-t border-slate-200 pt-5">
                            <h3 className="text-sm font-bold text-slate-900">
                              Add a contribution record
                            </h3>

                            <p className="mt-1 text-xs leading-5 text-slate-500">
                              Record an intended contribution for review.
                            </p>

                            <form
                              onSubmit={(event) =>
                                submitContribution(event, goal.id)
                              }
                              className="mt-4 space-y-3"
                            >
                              <div className="flex items-center rounded-xl border border-slate-200 bg-white px-3">
                                <span className="mr-2 font-bold text-slate-500">
                                  ₦
                                </span>

                                <input
                                  required
                                  type="number"
                                  min="1"
                                  step="0.01"
                                  value={contributionAmounts[goal.id] || ""}
                                  onChange={(e) =>
                                    setContributionAmounts((current) => ({
                                      ...current,
                                      [goal.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="Contribution amount"
                                  className="w-full bg-transparent py-3 text-sm outline-none"
                                />
                              </div>

                              <input
                                maxLength={300}
                                value={contributionNotes[goal.id] || ""}
                                onChange={(e) =>
                                  setContributionNotes((current) => ({
                                    ...current,
                                    [goal.id]: e.target.value,
                                  }))
                                }
                                placeholder="Optional note"
                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-blue-500"
                              />

                              <button
                                type="submit"
                                disabled={submitting}
                                className="w-full rounded-xl bg-[#101D3A] px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-900 disabled:opacity-60"
                              >
                                {submitting
                                  ? "Submitting..."
                                  : "Submit contribution record →"}
                              </button>
                            </form>
                          </div>

                          <div className="mt-5 border-t border-slate-200 pt-5">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedHistory(
                                  expandedHistory === goal.id
                                    ? null
                                    : goal.id
                                )
                              }
                              className="flex w-full items-center justify-between text-left"
                            >
                              <span className="text-sm font-bold text-slate-900">
                                Contribution history ({goalContributions.length})
                              </span>

                              <span className="text-sm font-bold text-blue-700">
                                {expandedHistory === goal.id
                                  ? "Hide −"
                                  : "View +"}
                              </span>
                            </button>

                            {expandedHistory === goal.id && (
                              <div className="mt-4 space-y-3">
                                {goalContributions.length === 0 ? (
                                  <p className="rounded-xl bg-white p-4 text-center text-xs text-slate-500">
                                    No contribution records yet.
                                  </p>
                                ) : (
                                  goalContributions.map((item) => (
                                    <div
                                      key={item.id}
                                      className="rounded-xl border border-slate-200 bg-white p-3"
                                    >
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="text-sm font-bold text-slate-900">
                                          {money(item.amount_minor)}
                                        </span>

                                        <span
                                          className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${statusStyle(
                                            item.status
                                          )}`}
                                        >
                                          {item.status.replace("_", " ")}
                                        </span>
                                      </div>

                                      {item.note && (
                                        <p className="mt-2 text-xs text-slate-600">
                                          {item.note}
                                        </p>
                                      )}

                                      <p className="mt-2 text-[10px] text-slate-400">
                                        Submitted {dateLabel(item.created_at)}
                                      </p>
                                    </div>
                                  ))
                                )}
                              </div>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
