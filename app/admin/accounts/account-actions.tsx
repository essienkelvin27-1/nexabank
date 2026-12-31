
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import ConfirmDialog from "@/components/ui/confirm-dialog";

type Decision = "approved" | "rejected";

export default function AccountActions({
  requestId,
  status,
}: {
  requestId: string;
  status: string;
}) {
  const router = useRouter();

  const [loading, setLoading] = useState<Decision | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pendingDecision, setPendingDecision] = useState<Decision | null>(
    null
  );

  async function reviewRequest(decision: Decision) {
    if (loading !== null) return;

    setLoading(decision);
    setMessage("");
    setError("");
    setPendingDecision(null);

    try {
      const supabase = createClient();

      const { data, error: reviewError } = await supabase.rpc(
        "review_currency_account_request",
        {
          p_request_id: requestId,
          p_decision: decision,
        }
      );

      if (reviewError) {
        throw reviewError;
      }

      if (data !== decision) {
        throw new Error("The database did not confirm the decision.");
      }

      setMessage(
        decision === "approved"
          ? "Application approved successfully."
          : "Application rejected successfully."
      );

      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to process this application."
      );
    } finally {
      setLoading(null);
    }
  }

  if (status !== "pending") {
    return (
      <span className="text-xs text-slate-500">
        Already reviewed
      </span>
    );
  }

  return (
    <>
      <div className="flex min-w-[190px] flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={loading !== null}
            onClick={() => setPendingDecision("approved")}
            className="rounded-lg bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading === "approved" ? "Approving..." : "Approve"}
          </button>

          <button
            type="button"
            disabled={loading !== null}
            onClick={() => setPendingDecision("rejected")}
            className="rounded-lg bg-red-500/15 px-3 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-500/25 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading === "rejected" ? "Rejecting..." : "Reject"}
          </button>
        </div>

        {message && (
          <p className="text-xs text-emerald-300">{message}</p>
        )}

        {error && (
          <p className="max-w-[220px] text-xs text-red-300">{error}</p>
        )}
      </div>

      <ConfirmDialog
        open={pendingDecision !== null}
        title={
          pendingDecision === "approved"
            ? "Approve account application?"
            : "Reject account application?"
        }
        message={
          pendingDecision === "approved"
            ? "Are you sure you want to approve this customer's currency account application?"
            : "Are you sure you want to reject this customer's currency account application?"
        }
        confirmLabel={
          pendingDecision === "approved" ? "Yes, approve" : "Yes, reject"
        }
        tone={pendingDecision === "rejected" ? "danger" : "success"}
        loading={loading !== null}
        onCancel={() => setPendingDecision(null)}
        onConfirm={() => {
          if (pendingDecision) {
            reviewRequest(pendingDecision);
          }
        }}
      />
    </>
  );
}
