"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoanReviewActions({
  loanId,
  status,
}: {
  loanId: string;
  status: string;
}) {
  const router = useRouter();
  const supabase = createClient();

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function reviewLoan(decision: "approve" | "reject") {
    if (saving) return;

    const confirmed = window.confirm(
      decision === "approve"
        ? "Approve this loan and credit the requested amount to the customer's internal wallet?"
        : "Are you sure you want to reject this loan application?"
    );

    if (!confirmed) return;

    setSaving(true);
    setMessage("");

    const { data, error } = await supabase.rpc(
      "admin_review_loan_application",
      {
        p_loan_id: loanId,
        p_decision: decision,
      }
    );

    if (error) {
      setMessage(error.message);
      setSaving(false);
      return;
    }

    setMessage(
      decision === "approve"
        ? "Loan approved and internal wallet credited successfully."
        : "Loan application rejected successfully."
    );

    router.refresh();
    setSaving(false);
  }

  if (status !== "pending" && status !== "under_review") {
    return (
      <span className="text-xs text-slate-500">
        Review completed
      </span>
    );
  }

  return (
    <div className="flex min-w-[190px] flex-col gap-2">
      <button
        type="button"
        disabled={saving}
        onClick={() => reviewLoan("approve")}
        className="rounded-lg bg-emerald-500 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-600 disabled:opacity-50"
      >
        {saving ? "Processing..." : "Approve & credit"}
      </button>

      <button
        type="button"
        disabled={saving}
        onClick={() => reviewLoan("reject")}
        className="rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-xs font-bold text-red-300 transition hover:bg-red-400/20 disabled:opacity-50"
      >
        Reject application
      </button>

      {message && (
        <p className="text-xs leading-5 text-slate-300">
          {message}
        </p>
      )}
    </div>
  );
}