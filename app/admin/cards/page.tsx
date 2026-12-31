
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type CardRequest = {
  id: string;
  user_id: string;
  customer_email: string | null;
  customer_name: string;
  card_type: string;
  currency: string;
  status: string;
  created_at: string;
  reviewed_at: string | null;
  admin_note: string | null;
};

type IssuedCard = {
  id: string;
  request_id: string;
  user_id: string;
  customer_email: string | null;
  customer_name: string;
  currency: string;
  last_four: string;
  card_network: string;
  status: "active" | "frozen" | "blocked";
  expiry_month: number;
  expiry_year: number;
  created_at: string;
};

type RequestConfirmation = {
  type: "request";
  requestId: string;
  decision: "approved" | "rejected";
};

type CardConfirmation = {
  type: "card";
  cardId: string;
  status: "active" | "frozen" | "blocked";
};

type Confirmation = RequestConfirmation | CardConfirmation;

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    pending: "border-amber-400/20 bg-amber-400/10 text-amber-300",
    approved: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
    rejected: "border-red-400/20 bg-red-400/10 text-red-300",
    active: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
    frozen: "border-blue-400/20 bg-blue-400/10 text-blue-300",
    blocked: "border-red-400/20 bg-red-400/10 text-red-300",
  };

  return (
    <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold capitalize ${styles[status] ?? "border-white/10 bg-white/5 text-slate-300"}`}>
      {status.replaceAll("_", " ")}
    </span>
  );
}

export default function AdminCardsPage() {
  const supabase = useMemo(() => createClient(), []);

  const [requests, setRequests] = useState<CardRequest[]>([]);
  const [cards, setCards] = useState<IssuedCard[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currencyFilter, setCurrencyFilter] = useState("all");
  const [section, setSection] = useState<"requests" | "issued">("requests");

  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    const [requestResult, cardResult] = await Promise.all([
      supabase.rpc("admin_list_card_requests"),
      supabase.rpc("admin_list_virtual_cards"),
    ]);

    if (requestResult.error) {
      setError(requestResult.error.message);
      setRequests([]);
    } else {
      setRequests((requestResult.data ?? []) as CardRequest[]);
    }

    if (cardResult.error) {
      setError((current) =>
        current
          ? `${current} | Issued cards: ${cardResult.error.message}`
          : `Issued cards: ${cardResult.error.message}`
      );
      setCards([]);
    } else {
      setCards((cardResult.data ?? []) as IssuedCard[]);
    }

    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function reviewRequest() {
    if (!confirmation || confirmation.type !== "request") return;

    const { requestId, decision } = confirmation;
    const request = requests.find((item) => item.id === requestId);

    if (!request || request.status !== "pending") {
      setConfirmation(null);
      return;
    }

    setProcessingId(requestId);
    setError("");
    setSuccess("");

    const adminNote = notes[requestId]?.trim() || null;

    const { error: reviewError } = await supabase.rpc(
      "admin_review_card_request",
      {
        p_request_id: requestId,
        p_decision: decision,
        p_admin_note: adminNote,
      }
    );

    if (reviewError) {
      setError(reviewError.message);
      setProcessingId(null);
      setConfirmation(null);
      return;
    }

    setSuccess(
      decision === "approved"
        ? "Card request approved successfully. The simulated card has been issued."
        : "Card request rejected successfully."
    );

    setRequests((current) =>
      current.map((item) =>
        item.id === requestId
          ? {
              ...item,
              status: decision,
              admin_note: adminNote,
              reviewed_at: new Date().toISOString(),
            }
          : item
      )
    );

    setProcessingId(null);
    setConfirmation(null);

    await loadData();
  }

  async function updateCardStatus() {
    if (!confirmation || confirmation.type !== "card") return;

    const { cardId, status } = confirmation;

    setProcessingId(cardId);
    setError("");
    setSuccess("");

    const { error: updateError } = await supabase.rpc(
      "admin_set_virtual_card_status",
      {
        p_card_id: cardId,
        p_status: status,
      }
    );

    if (updateError) {
      setError(updateError.message);
      setProcessingId(null);
      setConfirmation(null);
      return;
    }

    setCards((current) =>
      current.map((card) =>
        card.id === cardId ? { ...card, status } : card
      )
    );

    const message =
      status === "frozen"
        ? "Card frozen successfully."
        : status === "active"
          ? "Card unfrozen successfully."
          : "Card permanently blocked.";

    setSuccess(message);
    setProcessingId(null);
    setConfirmation(null);
  }

  const filteredRequests = requests.filter((request) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      request.customer_name?.toLowerCase().includes(searchText) ||
      request.customer_email?.toLowerCase().includes(searchText) ||
      request.user_id.toLowerCase().includes(searchText) ||
      request.id.toLowerCase().includes(searchText);

    const matchesStatus =
      statusFilter === "all" || request.status === statusFilter;

    const matchesCurrency =
      currencyFilter === "all" || request.currency === currencyFilter;

    return matchesSearch && matchesStatus && matchesCurrency;
  });

  const filteredCards = cards.filter((card) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      card.customer_name?.toLowerCase().includes(searchText) ||
      card.customer_email?.toLowerCase().includes(searchText) ||
      card.user_id.toLowerCase().includes(searchText) ||
      card.currency.toLowerCase().includes(searchText) ||
      card.last_four.includes(searchText);

    const matchesStatus =
      statusFilter === "all" || card.status === statusFilter;

    const matchesCurrency =
      currencyFilter === "all" || card.currency === currencyFilter;

    return matchesSearch && matchesStatus && matchesCurrency;
  });

  const pending = requests.filter((r) => r.status === "pending").length;
  const approved = requests.filter((r) => r.status === "approved").length;
  const rejected = requests.filter((r) => r.status === "rejected").length;

  const activeCards = cards.filter((c) => c.status === "active").length;
  const frozenCards = cards.filter((c) => c.status === "frozen").length;
  const blockedCards = cards.filter((c) => c.status === "blocked").length;

  const selectedRequest =
    confirmation?.type === "request"
      ? requests.find((item) => item.id === confirmation.requestId)
      : null;

  const selectedCard =
    confirmation?.type === "card"
      ? cards.find((item) => item.id === confirmation.cardId)
      : null;

  function formatExpiry(card: IssuedCard) {
    return `${String(card.expiry_month).padStart(2, "0")}/${String(card.expiry_year).slice(-2)}`;
  }

  return (
    <div className="mx-auto max-w-7xl space-y-7">

      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-400">
            Card management
          </p>
          <h2 className="mt-2 text-3xl font-bold text-white">
            Card Management
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Review customer applications and manage issued virtual cards.
          </p>
        </div>

        <button
          onClick={() => void loadData()}
          disabled={loading}
          className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10 disabled:opacity-50"
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </section>

      {error && (
        <div className="rounded-2xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/5 p-4 text-sm text-emerald-300">
          {success}
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total requests", value: requests.length, color: "text-white" },
          { label: "Pending review", value: pending, color: "text-amber-300" },
          { label: "Approved requests", value: approved, color: "text-emerald-300" },
          { label: "Rejected requests", value: rejected, color: "text-red-300" },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-white/10 bg-[#101827] p-5">
            <p className="text-sm text-slate-400">{item.label}</p>
            <p className={`mt-3 text-3xl font-bold ${item.color}`}>
              {item.value}
            </p>
          </div>
        ))}
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Active cards", value: activeCards, color: "text-emerald-300" },
          { label: "Frozen cards", value: frozenCards, color: "text-blue-300" },
          { label: "Blocked cards", value: blockedCards, color: "text-red-300" },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-white/10 bg-[#101827] p-5">
            <p className="text-sm text-slate-400">{item.label}</p>
            <p className={`mt-3 text-3xl font-bold ${item.color}`}>
              {item.value}
            </p>
          </div>
        ))}
      </section>

      <section className="space-y-5 rounded-2xl border border-white/10 bg-[#101827] p-5">

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              setSection("requests");
              setStatusFilter("all");
              setSearch("");
            }}
            className={`rounded-xl px-5 py-3 text-sm font-semibold transition ${
              section === "requests"
                ? "bg-cyan-500 text-white"
                : "border border-white/10 bg-white/5 text-slate-400 hover:bg-white/10"
            }`}
          >
            Card requests ({requests.length})
          </button>

          <button
            onClick={() => {
              setSection("issued");
              setStatusFilter("all");
              setSearch("");
            }}
            className={`rounded-xl px-5 py-3 text-sm font-semibold transition ${
              section === "issued"
                ? "bg-cyan-500 text-white"
                : "border border-white/10 bg-white/5 text-slate-400 hover:bg-white/10"
            }`}
          >
            Issued cards ({cards.length})
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-400">
              Search
            </label>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Name, email, ID or last four digits"
              className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-400/50"
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-400">
              Filter by status
            </label>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3 text-sm text-white outline-none focus:border-cyan-400/50"
            >
              <option value="all">All statuses</option>
              {section === "requests" ? (
                <>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </>
              ) : (
                <>
                  <option value="active">Active</option>
                  <option value="frozen">Frozen</option>
                  <option value="blocked">Blocked</option>
                </>
              )}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-400">
              Filter by currency
            </label>
            <select
              value={currencyFilter}
              onChange={(event) => setCurrencyFilter(event.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3 text-sm text-white outline-none focus:border-cyan-400/50"
            >
              <option value="all">All currencies</option>
              <option value="NGN">NGN</option>
              <option value="USD">USD</option>
              <option value="GBP">GBP</option>
              <option value="EUR">EUR</option>
              <option value="CAD">CAD</option>
              <option value="GHS">GHS</option>
            </select>
          </div>
        </div>
      </section>

      {section === "requests" ? (
        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#101827]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-5">
            <div>
              <h3 className="font-semibold text-white">Customer applications</h3>
              <p className="mt-1 text-xs text-slate-500">
                Approve or reject customer card applications.
              </p>
            </div>
            <span className="rounded-lg border border-cyan-400/20 bg-cyan-400/10 px-3 py-2 text-xs text-cyan-300">
              {filteredRequests.length} records
            </span>
          </div>

          {loading ? (
            <div className="px-5 py-16 text-center text-sm text-cyan-300">
              Loading card requests...
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <div className="text-4xl">💳</div>
              <h3 className="mt-4 font-semibold text-white">
                No card requests found
              </h3>
              <p className="mt-2 text-sm text-slate-400">
                Customer applications will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {filteredRequests.map((request) => (
                <div key={request.id} className="space-y-5 p-5 transition hover:bg-white/[0.02]">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="font-semibold text-white">
                        {request.customer_name || "Customer"}
                      </p>
                      <p className="mt-1 text-sm text-slate-400">
                        {request.customer_email || "Email unavailable"}
                      </p>
                      <p className="mt-1 font-mono text-xs text-slate-600">
                        Customer ID: {request.user_id}
                      </p>
                    </div>
                    <StatusBadge status={request.status} />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <p className="text-xs text-slate-500">Card type</p>
                      <p className="mt-1 text-sm font-semibold capitalize text-white">
                        {request.card_type}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Currency</p>
                      <p className="mt-1 text-sm font-semibold text-cyan-300">
                        {request.currency}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Submitted</p>
                      <p className="mt-1 text-sm text-white">
                        {new Date(request.created_at).toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Request reference</p>
                      <p className="mt-1 font-mono text-sm text-white">
                        {request.id.slice(0, 12).toUpperCase()}
                      </p>
                    </div>
                  </div>

                  {request.status === "pending" ? (
                    <div className="space-y-3 border-t border-white/5 pt-4">
                      <div>
                        <label className="mb-2 block text-xs font-semibold text-slate-400">
                          Administrative note (optional)
                        </label>
                        <textarea
                          value={notes[request.id] ?? ""}
                          onChange={(event) =>
                            setNotes((current) => ({
                              ...current,
                              [request.id]: event.target.value.slice(0, 500),
                            }))
                          }
                          rows={2}
                          maxLength={500}
                          placeholder="Add a note for the customer..."
                          className="w-full resize-y rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-400/50"
                        />
                        <p className="mt-1 text-right text-xs text-slate-600">
                          {(notes[request.id] ?? "").length}/500
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-3">
                        <button
                          onClick={() =>
                            setConfirmation({
                              type: "request",
                              requestId: request.id,
                              decision: "approved",
                            })
                          }
                          disabled={processingId === request.id}
                          className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-400 disabled:opacity-50"
                        >
                          Approve request
                        </button>

                        <button
                          onClick={() =>
                            setConfirmation({
                              type: "request",
                              requestId: request.id,
                              decision: "rejected",
                            })
                          }
                          disabled={processingId === request.id}
                          className="rounded-xl border border-red-400/20 bg-red-400/10 px-5 py-2.5 text-sm font-semibold text-red-300 transition hover:bg-red-400/20 disabled:opacity-50"
                        >
                          Reject request
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="border-t border-white/5 pt-4">
                      <p className="text-xs text-slate-500">
                        {request.reviewed_at
                          ? `Reviewed ${new Date(request.reviewed_at).toLocaleString()}`
                          : "Review completed"}
                      </p>
                      {request.admin_note && (
                        <p className="mt-2 text-sm text-slate-300">
                          <span className="font-semibold text-slate-400">
                            Admin note:{" "}
                          </span>
                          {request.admin_note}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#101827]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-5">
            <div>
              <h3 className="font-semibold text-white">Issued virtual cards</h3>
              <p className="mt-1 text-xs text-slate-500">
                Manage the status of customer demo cards.
              </p>
            </div>
            <span className="rounded-lg border border-cyan-400/20 bg-cyan-400/10 px-3 py-2 text-xs text-cyan-300">
              {filteredCards.length} cards
            </span>
          </div>

          {loading ? (
            <div className="px-5 py-16 text-center text-sm text-cyan-300">
              Loading issued cards...
            </div>
          ) : filteredCards.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <div className="text-4xl">💳</div>
              <h3 className="mt-4 font-semibold text-white">
                No issued cards found
              </h3>
              <p className="mt-2 text-sm text-slate-400">
                Approved and issued cards will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {filteredCards.map((card) => (
                <div key={card.id} className="space-y-5 p-5 transition hover:bg-white/[0.02]">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="font-semibold text-white">
                        {card.customer_name || "Customer"}
                      </p>
                      <p className="mt-1 text-sm text-slate-400">
                        {card.customer_email || "Email unavailable"}
                      </p>
                      <p className="mt-1 font-mono text-xs text-slate-600">
                        Customer ID: {card.user_id}
                      </p>
                    </div>
                    <StatusBadge status={card.status} />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <p className="text-xs text-slate-500">Demo card number</p>
                      <p className="mt-1 font-mono text-sm font-semibold text-white">
                        •••• •••• •••• {card.last_four}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">Currency</p>
                      <p className="mt-1 text-sm font-semibold text-cyan-300">
                        {card.currency}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">Card network</p>
                      <p className="mt-1 text-sm font-semibold text-white">
                        {card.card_network}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">Expiry date</p>
                      <p className="mt-1 text-sm font-semibold text-white">
                        {formatExpiry(card)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">Issued</p>
                      <p className="mt-1 text-sm text-white">
                        {new Date(card.created_at).toLocaleString()}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">Card reference</p>
                      <p className="mt-1 font-mono text-sm text-white">
                        {card.id.slice(0, 12).toUpperCase()}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3 border-t border-white/5 pt-4">
                    {card.status === "active" && (
                      <>
                        <button
                          onClick={() =>
                            setConfirmation({
                              type: "card",
                              cardId: card.id,
                              status: "frozen",
                            })
                          }
                          disabled={processingId === card.id}
                          className="rounded-xl border border-blue-400/20 bg-blue-400/10 px-5 py-2.5 text-sm font-semibold text-blue-300 transition hover:bg-blue-400/20 disabled:opacity-50"
                        >
                          Freeze card
                        </button>

                        <button
                          onClick={() =>
                            setConfirmation({
                              type: "card",
                              cardId: card.id,
                              status: "blocked",
                            })
                          }
                          disabled={processingId === card.id}
                          className="rounded-xl border border-red-400/20 bg-red-400/10 px-5 py-2.5 text-sm font-semibold text-red-300 transition hover:bg-red-400/20 disabled:opacity-50"
                        >
                          Block permanently
                        </button>
                      </>
                    )}

                    {card.status === "frozen" && (
                      <>
                        <button
                          onClick={() =>
                            setConfirmation({
                              type: "card",
                              cardId: card.id,
                              status: "active",
                            })
                          }
                          disabled={processingId === card.id}
                          className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-400 disabled:opacity-50"
                        >
                          Unfreeze card
                        </button>

                        <button
                          onClick={() =>
                            setConfirmation({
                              type: "card",
                              cardId: card.id,
                              status: "blocked",
                            })
                          }
                          disabled={processingId === card.id}
                          className="rounded-xl border border-red-400/20 bg-red-400/10 px-5 py-2.5 text-sm font-semibold text-red-300 transition hover:bg-red-400/20 disabled:opacity-50"
                        >
                          Block permanently
                        </button>
                      </>
                    )}

                    {card.status === "blocked" && (
                      <p className="text-sm font-semibold text-red-300">
                        This card is permanently blocked.
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <p className="text-xs leading-6 text-slate-500">
        NexaBank cards are simulated internal demo cards only. They cannot
        process real payments. Card details are not displayed in this
        administrative list.
      </p>

      {/* NexaBank confirmation modal */}
      {confirmation && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !processingId) {
              setConfirmation(null);
            }
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="card-confirmation-title"
            aria-describedby="card-confirmation-description"
            className="w-full max-w-md overflow-hidden rounded-3xl border border-white/10 bg-[#101827] shadow-2xl shadow-black/50"
          >
            <div className="border-b border-white/10 px-6 py-5">
              <div className="flex items-center gap-3">
                <div className={`flex h-12 w-12 items-center justify-center rounded-2xl text-xl ${
                  (confirmation.type === "request" &&
                    confirmation.decision === "approved") ||
                  (confirmation.type === "card" &&
                    confirmation.status === "active")
                    ? "bg-emerald-400/10 text-emerald-300"
                    : "bg-amber-400/10 text-amber-300"
                }`}>
                  {confirmation.type === "request"
                    ? confirmation.decision === "approved" ? "✓" : "!"
                    : confirmation.status === "frozen" ? "❄" : confirmation.status === "blocked" ? "!" : "✓"}
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
                    NexaBank Admin
                  </p>
                  <h3 id="card-confirmation-title" className="mt-1 text-xl font-bold text-white">
                    {confirmation.type === "request"
                      ? confirmation.decision === "approved"
                        ? "Approve card request?"
                        : "Reject card request?"
                      : confirmation.status === "frozen"
                        ? "Freeze this card?"
                        : confirmation.status === "active"
                          ? "Unfreeze this card?"
                          : "Permanently block this card?"}
                  </h3>
                </div>
              </div>
            </div>

            <div className="space-y-4 px-6 py-6">
              <p id="card-confirmation-description" className="text-sm leading-6 text-slate-400">
                {confirmation.type === "request"
                  ? confirmation.decision === "approved"
                    ? "Approving this application will issue a simulated NexaBank demo card and notify the customer."
                    : "You are about to reject this customer's virtual card application. The customer will receive a notification."
                  : confirmation.status === "frozen"
                    ? "The customer will no longer be able to use this simulated card until an administrator unfreezes it."
                    : confirmation.status === "active"
                      ? "This will reactivate the customer's previously frozen simulated card."
                      : "This action permanently blocks the simulated card. It cannot be reactivated."}
              </p>

              {selectedRequest && (
                <div className="rounded-2xl border border-white/10 bg-[#0b1220] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm text-slate-400">Customer</span>
                    <span className="text-right text-sm font-semibold text-white">
                      {selectedRequest.customer_name || "Customer"}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <span className="text-sm text-slate-400">Currency</span>
                    <span className="text-sm font-semibold text-cyan-300">
                      {selectedRequest.currency}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <span className="text-sm text-slate-400">Request</span>
                    <span className="font-mono text-xs text-slate-300">
                      {selectedRequest.id.slice(0, 12).toUpperCase()}
                    </span>
                  </div>
                </div>
              )}

              {selectedCard && (
                <div className="rounded-2xl border border-white/10 bg-[#0b1220] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm text-slate-400">Customer</span>
                    <span className="text-right text-sm font-semibold text-white">
                      {selectedCard.customer_name}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <span className="text-sm text-slate-400">Currency</span>
                    <span className="text-sm font-semibold text-cyan-300">
                      {selectedCard.currency}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <span className="text-sm text-slate-400">Card</span>
                    <span className="font-mono text-xs text-slate-300">
                      •••• {selectedCard.last_four}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <span className="text-sm text-slate-400">New status</span>
                    <StatusBadge status={confirmation.type === "card" ? confirmation.status : ""} />
                  </div>
                </div>
              )}

              {selectedRequest && notes[selectedRequest.id]?.trim() && (
                <div>
                  <p className="mb-1 text-xs font-semibold text-slate-500">
                    ADMINISTRATIVE NOTE
                  </p>
                  <p className="text-sm text-slate-300">
                    {notes[selectedRequest.id].trim()}
                  </p>
                </div>
              )}

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row">
                <button
                  type="button"
                  disabled={!!processingId}
                  onClick={() => setConfirmation(null)}
                  className="flex-1 rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-slate-300 transition hover:bg-white/10 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={!!processingId}
                  onClick={() => {
                    if (confirmation.type === "request") {
                      void reviewRequest();
                    } else {
                      void updateCardStatus();
                    }
                  }}
                  className={`flex-1 rounded-xl px-5 py-3 text-sm font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
                    confirmation.type === "request"
                      ? confirmation.decision === "approved"
                        ? "bg-emerald-500 hover:bg-emerald-400"
                        : "bg-red-500 hover:bg-red-400"
                      : confirmation.status === "active"
                        ? "bg-emerald-500 hover:bg-emerald-400"
                        : confirmation.status === "frozen"
                          ? "bg-blue-500 hover:bg-blue-400"
                          : "bg-red-500 hover:bg-red-400"
                  }`}
                >
                  {processingId
                    ? "Processing..."
                    : confirmation.type === "request"
                      ? confirmation.decision === "approved"
                        ? "Yes, approve"
                        : "Yes, reject"
                      : confirmation.status === "frozen"
                        ? "Yes, freeze card"
                        : confirmation.status === "active"
                          ? "Yes, unfreeze"
                          : "Yes, block permanently"}
                </button>
              </div>
            </div>

            <div className="border-t border-white/5 px-6 py-3 text-center">
              <p className="text-[11px] text-slate-600">
                NexaBank secure administrative review
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
