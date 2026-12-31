"use client";

import { useState } from "react";

type RecipientVerificationProps = {
  bank: string;
  accountNumber: string;
};

export default function RecipientVerification({
  bank,
  accountNumber,
}: RecipientVerificationProps) {
  const [message, setMessage] = useState("");

  function verifyAccount() {
    setMessage("");

    if (!bank) {
      setMessage("Please select the recipient's bank first.");
      return;
    }

    if (!/^\d{10}$/.test(accountNumber)) {
      setMessage("Enter a valid 10-digit Nigerian account number.");
      return;
    }

    setMessage(
      "Account details entered. Live account-name verification is currently unavailable because no payment provider is connected."
    );
  }

  return (
    <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
      <div className="mb-3">
        <h3 className="text-sm font-bold text-slate-900">
          Recipient verification
        </h3>
        <p className="mt-1 text-xs leading-5 text-slate-500">
          Check the recipient's account details before proceeding.
        </p>
      </div>

      <button
        type="button"
        onClick={verifyAccount}
        className="w-full rounded-xl bg-[#101D3A] px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-900"
      >
        Verify account
      </button>

      {message && (
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
          <p className="text-xs leading-5 text-amber-800">{message}</p>
        </div>
      )}

      <p className="mt-3 text-[11px] leading-5 text-slate-400">
        A valid account-number format does not confirm account ownership.
        Live verification requires a connected payment provider.
      </p>
    </div>
  );
}