
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoanLendingToggle({
  initialEnabled,
}: {
  initialEnabled: boolean;
}) {
  const router = useRouter();
  const supabase = createClient();

  const [enabled, setEnabled] = useState(initialEnabled);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function toggleLending() {
    if (saving) return;

    const nextValue = !enabled;

    setSaving(true);
    setMessage("");

    const { data, error } = await supabase.rpc(
      "admin_set_loan_lending_enabled",
      {
        p_enabled: nextValue,
      }
    );

    if (error) {
      setMessage(error.message);
      setSaving(false);
      return;
    }

    setEnabled(data === true);
    setMessage(
      data === true
        ? "Lending has been enabled. Customers can now apply."
        : "Lending has been disabled. New customer applications are blocked."
    );

    router.refresh();
    setSaving(false);
  }

  return (
    <div className="mt-5 rounded-2xl border border-white/10 bg-[#101827] p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-white">
            Customer loan applications
          </p>
          <p className="mt-1 text-xs leading-5 text-slate-400">
            Control whether customers can submit new loan applications.
          </p>
        </div>

        <button
          type="button"
          onClick={toggleLending}
          disabled={saving}
          aria-pressed={enabled}
          className={`relative inline-flex min-w-32 items-center justify-center rounded-xl px-5 py-3 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${
            enabled
              ? "bg-emerald-500 text-white hover:bg-emerald-600"
              : "bg-slate-700 text-slate-200 hover:bg-slate-600"
          }`}
        >
          {saving
            ? "Updating..."
            : enabled
              ? "● Lending ON"
              : "○ Lending OFF"}
        </button>
      </div>

      <div
        className={`mt-4 rounded-xl border p-3 text-xs leading-5 ${
          enabled
            ? "border-emerald-400/20 bg-emerald-400/5 text-emerald-300"
            : "border-amber-400/20 bg-amber-400/5 text-amber-300"
        }`}
      >
        {enabled
          ? "Customers can currently access the loan application form."
          : "Customers cannot submit new loan applications while lending is disabled."}
      </div>

      {message && (
        <p className="mt-3 text-xs leading-5 text-slate-300">
          {message}
        </p>
      )}
    </div>
  );
}
