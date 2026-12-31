
const adminModules = [
  {
    number: "01",
    title: "Account Requests",
    description: "Review customer currency account applications and process decisions.",
    href: "/admin/accounts",
    icon: "🏦",
  },
  {
    number: "02",
    title: "Loan Applications",
    description: "Review loan requests and manage application decisions.",
    href: "/admin/loans",
    icon: "💳",
  },
  {
    number: "03",
    title: "Savings Requests",
    description: "Review customer savings contribution requests.",
    href: "/admin/savings",
    icon: "💰",
  },
  {
    number: "04",
    title: "Customer Management",
    description: "View registered customers and their account information.",
    href: "/admin/customers",
    icon: "👥",
  },
  {
    number: "05",
    title: "Internal Wallet Management",
    description: "Credit or debit customer site-only balances and review wallet adjustments.",
    href: "/admin/wallets",
    icon: "💎",
  },
];

export default function AdminPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <section className="relative overflow-hidden rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-[#12243B] via-[#101B30] to-[#0D1424] p-7 sm:p-10">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl" />

        <div className="relative">
          <span className="inline-flex rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-widest text-cyan-300">
            Admin Control Centre
          </span>

          <h2 className="mt-6 text-3xl font-bold tracking-tight sm:text-4xl">
            Welcome to <span className="text-cyan-300">NexaBank</span>
          </h2>

          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-400 sm:text-base">
            Manage customer applications, internal wallets and platform
            operations from one secure workspace.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <span className="rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-2 text-sm text-emerald-300">
              ● Admin access verified
            </span>
            <span className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-300">
              Live database connection
            </span>
          </div>
        </div>
      </section>

      <section>
        <div className="mb-5">
          <h2 className="text-xl font-semibold">Administration modules</h2>
          <p className="mt-1 text-sm text-slate-400">
            Select an area to manage.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {adminModules.map((module) => (
            <a
              key={module.number}
              href={module.href}
              className="group rounded-2xl border border-white/10 bg-[#101827] p-6 transition duration-300 hover:-translate-y-1 hover:border-cyan-400/40 hover:bg-[#142238]"
            >
              <div className="flex items-start justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-400/20 bg-cyan-400/10 text-2xl">
                  {module.icon}
                </div>

                <span className="text-xs font-semibold tracking-widest text-slate-600">
                  {module.number}
                </span>
              </div>

              <h3 className="mt-6 text-lg font-semibold text-white transition group-hover:text-cyan-300">
                {module.title}
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-400">
                {module.description}
              </p>

              <div className="mt-6 flex items-center gap-2 text-sm font-medium text-cyan-300">
                Open module
                <span className="transition group-hover:translate-x-1">→</span>
              </div>
            </a>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-amber-400/20 bg-amber-400/5 p-5">
        <h3 className="font-semibold text-amber-300">
          Internal wallet operations
        </h3>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          Administrators can manage site-only demo credits. All wallet
          adjustments must be recorded and are not real-money deposits,
          withdrawals or bank transactions.
        </p>
      </section>
    </div>
  );
}
