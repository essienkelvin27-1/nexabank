
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type CardRequest = {
  id: string;
  card_type: string;
  currency: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  admin_note: string | null;
};

type VirtualCard = {
  id: string;
  request_id: string;
  cardholder_name: string;
  currency: string;
  card_number: string;
  expiry_month: number;
  expiry_year: number;
  cvv: string;
  card_network: string;
  status: "active" | "frozen" | "blocked";
  created_at: string;
};

const currencies = [
  { code: "NGN", name: "Nigerian Naira" },
  { code: "USD", name: "US Dollar" },
  { code: "GBP", name: "British Pound" },
  { code: "EUR", name: "Euro" },
  { code: "CAD", name: "Canadian Dollar" },
  { code: "GHS", name: "Ghanaian Cedi" },
];

export default function CardsPage() {
  const supabase = useMemo(() => createClient(), []);

  const [requests, setRequests] = useState<CardRequest[]>([]);
  const [cards, setCards] = useState<VirtualCard[]>([]);
  const [currency, setCurrency] = useState("NGN");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showDetails, setShowDetails] = useState<Record<string, boolean>>({});
  const [error, setError] = useState("");
  const [cardError, setCardError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    setCardError("");

    const [requestResult, cardResult] = await Promise.all([
      supabase
        .from("card_requests")
        .select("id, card_type, currency, status, created_at, admin_note")
        .order("created_at", { ascending: false }),

      supabase
        .from("virtual_cards")
        .select(
          "id, request_id, cardholder_name, currency, card_number, expiry_month, expiry_year, cvv, card_network, status, created_at"
        )
        .order("created_at", { ascending: false }),
    ]);

    if (requestResult.error) {
      setError(requestResult.error.message);
      setRequests([]);
    } else {
      setRequests((requestResult.data ?? []) as CardRequest[]);
    }

    if (cardResult.error) {
      setCardError(cardResult.error.message);
      setCards([]);
    } else {
      setCards((cardResult.data ?? []) as VirtualCard[]);
    }

    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const submitRequest = async () => {
    setError("");
    setSuccess("");

    const existingRequest = requests.find(
      (request) =>
        request.currency === currency &&
        (request.status === "pending" || request.status === "approved")
    );

    if (existingRequest) {
      setError(
        "You already have an active card request for this currency."
      );
      return;
    }

    setSubmitting(true);

    const { data, error: insertError } = await supabase
      .from("card_requests")
      .insert({
        card_type: "virtual",
        currency,
      })
      .select(
        "id, card_type, currency, status, created_at, admin_note"
      )
      .single();

    if (insertError) {
      setError(
        insertError.code === "23505"
          ? "You already have an active request for this currency."
          : insertError.message
      );
      setSubmitting(false);
      return;
    }

    setRequests((previous) => [
      data as CardRequest,
      ...previous,
    ]);

    setSuccess(
      `Your ${currency} virtual card request has been submitted successfully.`
    );

    setSubmitting(false);
  };

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  const formatCardNumber = (number: string) =>
    number.replace(/(.{4})/g, "$1 ").trim();

  const formatExpiry = (month: number, year: number) =>
    `${String(month).padStart(2, "0")}/${String(year).slice(-2)}`;

  const statusStyle = (status: string) => {
    switch (status) {
      case "active":
        return "bg-emerald-100 text-emerald-700";
      case "frozen":
        return "bg-blue-100 text-blue-700";
      case "blocked":
        return "bg-red-100 text-red-700";
      case "approved":
        return "bg-emerald-50 text-emerald-700";
      case "rejected":
        return "bg-red-50 text-red-700";
      default:
        return "bg-amber-50 text-amber-700";
    }
  };

  const toggleDetails = (cardId: string) => {
    const card = cards.find((item) => item.id === cardId);

    if (!card || card.status === "blocked") {
      return;
    }

    setShowDetails((current) => ({
      ...current,
      [cardId]: !current[cardId],
    }));
  };

  const getCardStatusMessage = (status: VirtualCard["status"]) => {
    switch (status) {
      case "active":
        return {
          title: "Your card is active",
          message:
            "Your NexaBank demo card is currently active. Its details are available for reference.",
          style: "border-emerald-200 bg-emerald-50 text-emerald-800",
          icon: "✓",
        };

      case "frozen":
        return {
          title: "Your card is frozen",
          message:
            "An administrator has temporarily frozen this card. You can still view its details, but it is not available for use.",
          style: "border-blue-200 bg-blue-50 text-blue-800",
          icon: "❄",
        };

      case "blocked":
        return {
          title: "Your card has been blocked",
          message:
            "An administrator has permanently blocked this card. Card details are hidden and the card cannot be reactivated.",
          style: "border-red-200 bg-red-50 text-red-800",
          icon: "!",
        };
    }
  };

  return (
    <div className="space-y-7 pb-10">
      {/* Header */}
      <section>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">
          Card management
        </p>

        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
          Your cards
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          View your NexaBank virtual cards and manage your applications.
        </p>
      </section>

      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-[#101D3A] p-7 text-white md:p-9">
        <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-indigo-500/10 blur-3xl" />

        <div className="relative z-10 max-w-xl">
          <span className="rounded-full border border-blue-300/20 bg-blue-400/10 px-3 py-1.5 text-xs font-semibold text-blue-200">
            NEXABANK CARDS
          </span>

          <h2 className="mt-5 text-3xl font-bold leading-tight">
            Your money.
            <br />
            Your control.
          </h2>

          <p className="mt-3 text-sm leading-6 text-slate-300">
            Request virtual cards, follow their approval and view cards
            issued by NexaBank administration.
          </p>
        </div>
      </section>

      {/* Issued cards */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              My virtual cards
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Cards issued to your NexaBank account.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
              {cards.length} {cards.length === 1 ? "card" : "cards"}
            </span>

            <button
              type="button"
              onClick={() => void loadData()}
              disabled={loading}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              {loading ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>

        {cardError && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            Unable to load your cards: {cardError}
          </div>
        )}

        {loading ? (
          <div className="rounded-3xl border border-slate-200 bg-white py-16 text-center text-sm text-slate-500">
            Loading your virtual cards...
          </div>
        ) : cards.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white px-5 py-14 text-center shadow-sm">
            <div className="text-4xl">💳</div>
            <h3 className="mt-4 font-bold text-slate-900">
              No issued cards yet
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Once an administrator approves and issues your card,
              it will appear here.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 xl:grid-cols-2">
            {cards.map((card) => {
              const revealed =
                !!showDetails[card.id] && card.status !== "blocked";

              const statusMessage = getCardStatusMessage(card.status);

              return (
                <div
                  key={card.id}
                  className="space-y-4"
                >
                  {/* Card design */}
                  <div className={`relative min-h-[245px] overflow-hidden rounded-3xl p-6 text-white shadow-xl shadow-blue-950/20 ${
                    card.status === "blocked"
                      ? "bg-gradient-to-br from-slate-700 via-slate-800 to-slate-950"
                      : card.status === "frozen"
                        ? "bg-gradient-to-br from-slate-600 via-blue-900 to-slate-800"
                        : "bg-gradient-to-br from-[#101D3A] via-[#172F5B] to-[#244C91]"
                  }`}>
                    <div className="absolute -right-16 -top-20 h-52 w-52 rounded-full border border-white/10" />
                    <div className="absolute -right-8 -top-12 h-40 w-40 rounded-full border border-white/10" />
                    <div className="absolute -bottom-24 -left-12 h-48 w-48 rounded-full bg-blue-400/10 blur-2xl" />

                    <div className="relative flex items-start justify-between">
                      <div>
                        <p className="text-sm font-extrabold tracking-[0.2em]">
                          NEXA<span className="text-blue-300">BANK</span>
                        </p>
                        <p className="mt-1 text-[10px] tracking-[0.2em] text-blue-200">
                          VIRTUAL DEMO CARD
                        </p>
                      </div>

                      <div className="rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold">
                        {card.currency}
                      </div>
                    </div>

                    <div className="relative mt-9">
                      <p className="text-[10px] tracking-widest text-blue-200">
                        CARD NUMBER
                      </p>

                      <p className="mt-2 break-all font-mono text-xl tracking-wider">
                        {card.status === "blocked"
                          ? "•••• •••• •••• ••••"
                          : revealed
                            ? formatCardNumber(card.card_number)
                            : `•••• •••• •••• ${card.card_number.slice(-4)}`}
                      </p>
                    </div>

                    <div className="relative mt-8 flex items-end justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[9px] tracking-widest text-blue-200">
                          CARDHOLDER
                        </p>
                        <p className="mt-1 truncate text-sm font-bold tracking-wider">
                          {card.cardholder_name}
                        </p>
                      </div>

                      <div className="shrink-0 text-right">
                        <p className="text-[9px] tracking-widest text-blue-200">
                          EXPIRES
                        </p>
                        <p className="mt-1 text-sm font-bold">
                          {formatExpiry(card.expiry_month, card.expiry_year)}
                        </p>
                      </div>
                    </div>

                    <div className="relative mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                      <p className="text-[10px] text-blue-200">
                        {card.card_network}
                      </p>

                      <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase ${
                        card.status === "active"
                          ? "bg-emerald-400/20 text-emerald-200"
                          : card.status === "frozen"
                            ? "bg-blue-400/20 text-blue-200"
                            : "bg-red-400/20 text-red-200"
                      }`}>
                        {card.status}
                      </span>
                    </div>
                  </div>

                  {/* Status information */}
                  <div className={`rounded-2xl border p-4 ${statusMessage.style}`}>
                    <div className="flex items-start gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/70 font-bold">
                        {statusMessage.icon}
                      </div>

                      <div>
                        <p className="text-sm font-bold">
                          {statusMessage.title}
                        </p>
                        <p className="mt-1 text-xs leading-5">
                          {statusMessage.message}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Card details */}
                  <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="font-bold text-slate-900">
                        Card information
                      </h3>

                      <button
                        type="button"
                        onClick={() => toggleDetails(card.id)}
                        disabled={card.status === "blocked"}
                        className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {card.status === "blocked"
                          ? "Details unavailable"
                          : revealed
                            ? "Hide details"
                            : "Show details"}
                      </button>
                    </div>

                    <div className="mt-5 space-y-4">
                      {[
                        [
                          "Card number",
                          card.status === "blocked"
                            ? "Unavailable"
                            : revealed
                              ? formatCardNumber(card.card_number)
                              : `•••• •••• •••• ${card.card_number.slice(-4)}`,
                        ],
                        [
                          "Expiry date",
                          card.status === "blocked"
                            ? "Unavailable"
                            : formatExpiry(card.expiry_month, card.expiry_year),
                        ],
                        [
                          "CVV",
                          card.status === "blocked"
                            ? "Unavailable"
                            : revealed
                              ? card.cvv
                              : "•••",
                        ],
                        ["Card network", card.card_network],
                        ["Currency", card.currency],
                        ["Card status", card.status.toUpperCase()],
                      ].map(([label, value]) => (
                        <div
                          key={label}
                          className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0"
                        >
                          <span className="text-sm text-slate-500">
                            {label}
                          </span>
                          <span className="break-all text-right text-sm font-semibold text-slate-800">
                            {value}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3">
                      <p className="text-xs leading-5 text-amber-800">
                        Demo card credentials only. These simulated details
                        cannot be used to make real purchases or payments.
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Request a card */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:p-7">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
            Get started
          </p>

          <h2 className="mt-2 text-xl font-bold text-slate-900">
            Request a virtual card
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Select the currency you want associated with your virtual card.
          </p>
        </div>

        <div className="mt-6 max-w-xl">
          <label className="mb-2 block text-sm font-semibold text-slate-700">
            Card currency
          </label>

          <select
            value={currency}
            onChange={(event) => setCurrency(event.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          >
            {currencies.map((item) => (
              <option key={item.code} value={item.code}>
                {item.code} — {item.name}
              </option>
            ))}
          </select>

          <div className="mt-4 rounded-xl bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-800">
              Virtual card request
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Your request will be sent to NexaBank administration.
              If approved, a simulated virtual card will be generated
              automatically.
            </p>
          </div>

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
              {success}
            </div>
          )}

          <button
            type="button"
            onClick={submitRequest}
            disabled={submitting || loading}
            className="mt-5 w-full rounded-xl bg-[#173B78] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#102D5C] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            {submitting ? "Submitting request..." : "Request virtual card"}
          </button>
        </div>
      </section>

      {/* Card requests */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              My card requests
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Follow the progress of your card applications.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Loading your card requests...
          </div>
        ) : requests.length === 0 ? (
          <div className="mt-6 rounded-2xl bg-slate-50 px-5 py-12 text-center">
            <div className="text-3xl">▣</div>
            <h3 className="mt-3 font-bold text-slate-800">
              No card requests yet
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Your applications will appear here after you submit a request.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            {requests.map((request) => {
              const issuedCard = cards.find(
                (card) => card.request_id === request.id
              );

              return (
                <div
                  key={request.id}
                  className="flex flex-col gap-4 rounded-2xl border border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-xl text-blue-700">
                      ▣
                    </div>

                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {request.currency} Virtual Card
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Requested {formatDate(request.created_at)}
                      </p>
                      <p className="mt-1 text-[10px] text-slate-400">
                        Reference: {request.id.slice(0, 8).toUpperCase()}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-start gap-2 sm:items-end">
                    <span
                      className={`rounded-full px-3 py-1.5 text-xs font-bold capitalize ${statusStyle(
                        request.status
                      )}`}
                    >
                      {request.status}
                    </span>

                    {request.status === "approved" && issuedCard && (
                      <p className="text-xs font-semibold text-emerald-700">
                        Virtual card issued successfully
                      </p>
                    )}

                    {request.status === "approved" && !issuedCard && (
                      <p className="text-xs text-amber-700">
                        Approved, but no card record is available yet.
                      </p>
                    )}

                    {request.status === "pending" && (
                      <p className="text-xs text-slate-500">
                        Awaiting administrative review
                      </p>
                    )}

                    {request.status === "rejected" && (
                      <p className="text-xs text-slate-500">
                        Request was not approved
                      </p>
                    )}
                  </div>

                  {request.admin_note && (
                    <div className="w-full rounded-xl bg-slate-50 p-3 text-xs text-slate-600 sm:basis-full">
                      <span className="font-bold">Admin note: </span>
                      {request.admin_note}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Information */}
      <section className="rounded-2xl border border-blue-100 bg-blue-50 p-5">
        <h2 className="text-sm font-bold text-slate-900">
          About NexaBank virtual cards
        </h2>
        <p className="mt-2 text-xs leading-6 text-slate-600">
          Cards displayed here are simulated internal demo cards generated
          by NexaBank administration. They are not issued by a payment
          network and cannot process real-world transactions.
        </p>
      </section>
    </div>
  );
}
