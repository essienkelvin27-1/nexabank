
import Link from "next/link";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: "▦" },
  { name: "Accounts", href: "/dashboard/accounts", icon: "◫" },
  { name: "My Wallet", href: "/dashboard/wallet", icon: "◉" },
  { name: "Transfers & Payments", href: "/dashboard/transfers", icon: "⇄" },
  { name: "Cards", href: "/dashboard/cards", icon: "▣" },
  { name: "Loans & Savings", href: "/dashboard/loans", icon: "⌂" },
  { name: "Analytics", href: "/dashboard/analytics", icon: "▥" },
  { name: "Settings", href: "/dashboard/settings", icon: "⚙" },
  { name: "Support", href: "/dashboard/support", icon: "?" },
];

export default function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-slate-200 bg-white px-5 py-7 md:flex">
      <Link href="/dashboard" className="text-2xl font-extrabold tracking-tight text-blue-700">
        Nexa<span className="text-slate-900">Bank</span>
      </Link>

      <p className="mt-2 text-[10px] font-semibold tracking-[3px] text-slate-400">
        PERSONAL BANKING
      </p>

      <div className="mt-10">
        <p className="mb-4 px-3 text-[10px] font-bold tracking-widest text-slate-400">
          MENU
        </p>

        <nav className="space-y-1">
          {navigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
            >
              <span className="w-6 text-center text-lg">{item.icon}</span>
              {item.name}
            </Link>
          ))}
        </nav>
      </div>

      <div className="mt-auto rounded-2xl bg-slate-50 p-4">
        <p className="text-sm font-bold text-slate-800">Need assistance?</p>
        <p className="mt-2 text-xs leading-5 text-slate-500">
          Our support team is here to help.
        </p>
        <Link
          href="/dashboard/support"
          className="mt-3 inline-block text-xs font-bold text-blue-700 hover:underline"
        >
          Contact support →
        </Link>
      </div>

      <p className="mt-6 text-center text-[10px] text-slate-400">
        NexaBank © 2026
      </p>
    </aside>
  );
}
