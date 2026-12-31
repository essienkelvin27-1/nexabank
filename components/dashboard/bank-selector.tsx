
"use client";

import { useMemo, useState } from "react";

const banks = [
  { name: "Access Bank", short: "AB", color: "bg-orange-100 text-orange-700" },
  { name: "GTBank", short: "GT", color: "bg-orange-100 text-orange-700" },
  { name: "Zenith Bank", short: "ZB", color: "bg-red-100 text-red-700" },
  { name: "First Bank", short: "FB", color: "bg-blue-100 text-blue-700" },
  { name: "United Bank for Africa", short: "UBA", color: "bg-red-100 text-red-700" },
  { name: "Fidelity Bank", short: "FD", color: "bg-green-100 text-green-700" },
  { name: "Wema Bank", short: "WB", color: "bg-purple-100 text-purple-700" },
  { name: "Union Bank", short: "UB", color: "bg-red-100 text-red-700" },
  { name: "Stanbic IBTC Bank", short: "SI", color: "bg-blue-100 text-blue-700" },
  { name: "Ecobank Nigeria", short: "ECO", color: "bg-green-100 text-green-700" },
  { name: "Polaris Bank", short: "PB", color: "bg-purple-100 text-purple-700" },
  { name: "Sterling Bank", short: "SB", color: "bg-red-100 text-red-700" },
  { name: "FCMB", short: "FC", color: "bg-purple-100 text-purple-700" },
  { name: "Keystone Bank", short: "KB", color: "bg-blue-100 text-blue-700" },
  { name: "Jaiz Bank", short: "JB", color: "bg-green-100 text-green-700" },
  { name: "Opay", short: "OP", color: "bg-green-100 text-green-700" },
  { name: "Moniepoint", short: "MP", color: "bg-orange-100 text-orange-700" },
  { name: "PalmPay", short: "PP", color: "bg-green-100 text-green-700" },
];

type BankSelectorProps = {
  selectedBank: string;
  onSelect: (bank: string) => void;
};

export default function BankSelector({
  selectedBank,
  onSelect,
}: BankSelectorProps) {
  const [search, setSearch] = useState("");

  const filteredBanks = useMemo(
    () =>
      banks.filter((bank) =>
        bank.name.toLowerCase().includes(search.toLowerCase())
      ),
    [search]
  );

  const selected = banks.find((bank) => bank.name === selectedBank);

  return (
    <section className="space-y-4">
      <div>
        <label className="mb-2 block text-sm font-bold text-slate-700">
          Select recipient bank
        </label>

        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search Nigerian banks..."
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
        />
      </div>

      {selected && (
        <div className="flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50 p-3">
          <div>
            <p className="text-xs text-blue-600">Selected bank</p>
            <p className="text-sm font-bold text-slate-900">
              {selected.name}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onSelect("")}
            className="text-xs font-bold text-blue-700"
          >
            Change
          </button>
        </div>
      )}

      <div className="grid max-h-72 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
        {filteredBanks.map((bank) => {
          const active = selectedBank === bank.name;

          return (
            <button
              key={bank.name}
              type="button"
              onClick={() => onSelect(bank.name)}
              aria-pressed={active}
              className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                active
                  ? "border-blue-600 bg-blue-50 ring-2 ring-blue-600/10"
                  : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${bank.color}`}
              >
                {bank.short}
              </span>

              <span className="min-w-0 flex-1 truncate text-sm font-bold text-slate-800">
                {bank.name}
              </span>

              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs ${
                  active
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-slate-300 text-transparent"
                }`}
              >
                ✓
              </span>
            </button>
          );
        })}
      </div>

      {filteredBanks.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center">
          <p className="text-sm font-semibold text-slate-700">
            No matching bank found
          </p>
        </div>
      )}

    
    </section>
  );
}
