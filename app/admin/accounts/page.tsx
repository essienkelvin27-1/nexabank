
import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import AccountActions from "./account-actions";

type AccountRequest = {
  id: string;
  user_id: string;
  currency: string;
  account_name: string;
  status: string;
  created_at: string;
};

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    pending: "border-amber-400/20 bg-amber-400/10 text-amber-300",
    approved: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
    rejected: "border-red-400/20 bg-red-400/10 text-red-300",
    active: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
    suspended: "border-red-400/20 bg-red-400/10 text-red-300",
    under_review: "border-blue-400/20 bg-blue-400/10 text-blue-300",
  };

  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${
        styles[status] ??
        "border-white/10 bg-white/5 text-slate-300"
      }`}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}

async function AccountRequestsContent() {
  await connection();

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("currency_accounts")
    .select("id, user_id, currency, account_name, status, created_at")
    .order("created_at", { ascending: false });

  const requests = (data ?? []) as AccountRequest[];

  const pending = requests.filter(
    (request) => request.status === "pending"
  ).length;

  const approved = requests.filter(
    (request) => request.status === "approved"
  ).length;

  const rejected = requests.filter(
    (request) => request.status === "rejected"
  ).length;

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <section>
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-400">
          Account management
        </p>
        <h2 className="mt-2 text-3xl font-bold">Account Requests</h2>
        <p className="mt-2 text-sm text-slate-400">
          Review customer applications for NexaBank currency accounts.
        </p>
      </section>

      {error && (
        <div className="rounded-2xl border border-red-400/20 bg-red-400/5 p-5 text-sm text-red-300">
          Could not load account requests: {error.message}
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total requests", value: requests.length, color: "text-white" },
          { label: "Pending review", value: pending, color: "text-amber-300" },
          { label: "Approved", value: approved, color: "text-emerald-300" },
          { label: "Rejected", value: rejected, color: "text-red-300" },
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
            <h3 className="font-semibold">Customer applications</h3>
            <p className="mt-1 text-xs text-slate-500">
              Live records retrieved from Supabase.
            </p>
          </div>

          <span className="rounded-lg border border-cyan-400/20 bg-cyan-400/10 px-3 py-2 text-xs text-cyan-300">
            {requests.length} records
          </span>
        </div>

        {requests.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <div className="text-4xl">🏦</div>
            <h3 className="mt-4 font-semibold">No account requests yet</h3>
            <p className="mt-2 text-sm text-slate-400">
              New customer applications will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="bg-white/[0.03] text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-4">Account</th>
                  <th className="px-5 py-4">Customer ID</th>
                  <th className="px-5 py-4">Currency</th>
                  <th className="px-5 py-4">Date submitted</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/5">
                {requests.map((request) => (
                  <tr
                    key={request.id}
                    className="transition hover:bg-white/[0.025]"
                  >
                    <td className="px-5 py-5">
                      <p className="font-medium text-white">
                        {request.account_name}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Request {request.id.slice(0, 8)}
                      </p>
                    </td>

                    <td className="px-5 py-5 font-mono text-xs text-slate-400">
                      {request.user_id.slice(0, 8)}...
                    </td>

                    <td className="px-5 py-5">
                      <span className="rounded-lg bg-white/5 px-3 py-1.5 font-semibold text-cyan-300">
                        {request.currency}
                      </span>
                    </td>

                    <td className="px-5 py-5 text-slate-400">
                      {request.created_at}
                    </td>

                    <td className="px-5 py-5">
                      <StatusBadge status={request.status} />
                    </td>

                    <td className="px-5 py-5">
                      <AccountActions
                        requestId={request.id}
                        status={request.status}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="text-xs leading-6 text-slate-500">
        Approval records an administrative decision. It does not
        automatically provision a live bank account or assign an
        account number.
      </p>
    </div>
  );
}

export default function AccountRequestsPage() {
  return (
    <Suspense
      fallback={
        <div className="animate-pulse rounded-2xl border border-white/10 bg-[#101827] p-10 text-center text-cyan-300">
          Loading account requests...
        </div>
      }
    >
      <AccountRequestsContent />
    </Suspense>
  );
}
