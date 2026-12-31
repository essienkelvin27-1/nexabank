
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

async function ProtectedAdmin({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: isAdmin, error } = await supabase.rpc(
    "is_nexabank_admin"
  );

  if (error || isAdmin !== true) {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen bg-[#080D19] text-white">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-white/10 bg-[#0D1424] p-6 lg:block">
        <Link href="/admin" className="text-2xl font-bold tracking-wider">
          NEXA<span className="text-cyan-400">BANK</span>
        </Link>

        <div className="mt-3 text-xs font-semibold uppercase tracking-[0.25em] text-cyan-400">
          Administration
        </div>

        <nav className="mt-10 space-y-2">
          {[
            { label: "Overview", href: "/admin" },
            { label: "Account Requests", href: "/admin/accounts" },
            { label: "Loan Applications", href: "/admin/loans" },
            { label: "Savings Requests", href: "/admin/savings" },
            { label: "Customers", href: "/admin/customers" },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="block rounded-xl px-4 py-3 text-sm text-slate-300 transition hover:bg-cyan-400/10 hover:text-cyan-300"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <Link
          href="/dashboard"
          className="absolute bottom-7 left-6 right-6 rounded-xl border border-white/10 px-4 py-3 text-center text-sm text-slate-400 transition hover:bg-white/5 hover:text-white"
        >
          Back to Customer App
        </Link>
      </aside>

      <main className="min-h-screen lg:ml-64">
        <header className="flex items-center justify-between border-b border-white/10 bg-[#0D1424]/80 px-5 py-5 backdrop-blur-xl sm:px-8">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-cyan-400">
              NexaBank Control Centre
            </p>
            <h1 className="mt-1 text-xl font-semibold">Administration</h1>
          </div>

          <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-medium text-emerald-300">
            Secure Admin Access
          </span>
        </header>

        <div className="p-5 sm:p-8">{children}</div>
      </main>
    </div>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#080D19] text-cyan-300">
          Loading NexaBank Admin...
        </div>
      }
    >
      <ProtectedAdmin>{children}</ProtectedAdmin>
    </Suspense>
  );
}
