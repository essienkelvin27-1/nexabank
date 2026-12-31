
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function SettingsPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [user, setUser] = useState<any>(null);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadUser() {
      const supabase = createClient();

      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (error || !user) {
        router.replace("/login");
        return;
      }

      setUser(user);
      setLoading(false);
    }

    loadUser();
  }, [router]);

  async function changePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (password.length < 8) {
      setError("Your new password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    setSaving(true);

    const supabase = createClient();

    const { error } = await supabase.auth.updateUser({
      password,
    });

    setSaving(false);

    if (error) {
      setError(error.message);
      return;
    }

    setPassword("");
    setConfirmPassword("");
    setMessage("Your password has been updated successfully.");
  }

  async function signOut() {
    setSigningOut(true);
    setError("");

    const supabase = createClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      setError(error.message);
      setSigningOut(false);
      return;
    }

    router.replace("/login");
    router.refresh();
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#080d19] p-8 text-white">
        <div className="mx-auto max-w-5xl animate-pulse">
          <div className="h-8 w-48 rounded-lg bg-white/10" />
          <div className="mt-8 h-48 rounded-3xl bg-white/5" />
        </div>
      </main>
    );
  }

  const fullName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    "NexaBank customer";

  const phone =
    user?.user_metadata?.phone_number || "Not provided";

  const emailVerified = Boolean(user?.email_confirmed_at);

  return (
    <main className="min-h-screen bg-[#080d19] px-4 py-8 text-white sm:px-7 lg:px-9">
      <div className="mx-auto max-w-5xl space-y-8">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-cyan-400">
            Account preferences
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            Settings & Security
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Manage your profile and protect your NexaBank account.
          </p>
        </header>

        <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#172b47] via-[#122039] to-[#0d1424] p-6 sm:p-8">
          <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-cyan-400/10 blur-3xl" />

          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-400/10 text-2xl font-bold text-cyan-300">
              {fullName.charAt(0).toUpperCase()}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs uppercase tracking-widest text-slate-400">
                Your NexaBank profile
              </p>
              <h2 className="mt-2 text-2xl font-semibold">{fullName}</h2>
              <p className="mt-1 break-all text-sm text-slate-400">
                {user?.email}
              </p>
            </div>

            <div
              className={`w-fit rounded-full px-4 py-2 text-xs font-medium ${
                emailVerified
                  ? "bg-emerald-400/10 text-emerald-300"
                  : "bg-amber-400/10 text-amber-300"
              }`}
            >
              {emailVerified ? "Email verified" : "Email not verified"}
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-white/[0.07] bg-[#111a2b] p-6 sm:p-8">
          <div className="mb-7">
            <h2 className="text-xl font-semibold">Personal information</h2>
            <p className="mt-1 text-sm text-slate-400">
              Information associated with your registered account.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-slate-400">
                Full name
              </label>
              <div className="mt-2 rounded-xl border border-white/10 bg-[#0b1322] px-4 py-3 text-sm">
                {fullName}
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-400">
                Email address
              </label>
              <div className="mt-2 break-all rounded-xl border border-white/10 bg-[#0b1322] px-4 py-3 text-sm">
                {user?.email || "Not available"}
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-400">
                Phone number
              </label>
              <div className="mt-2 rounded-xl border border-white/10 bg-[#0b1322] px-4 py-3 text-sm">
                {phone}
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-400">
                Account created
              </label>
              <div className="mt-2 rounded-xl border border-white/10 bg-[#0b1322] px-4 py-3 text-sm">
                {user?.created_at
                  ? new Date(user.created_at).toLocaleDateString()
                  : "Not available"}
              </div>
            </div>
          </div>

          <p className="mt-5 text-xs text-slate-500">
            Profile details are currently displayed as registered. Editing
            personal information will require a verified profile-update
            process.
          </p>
        </section>

        <section className="rounded-3xl border border-white/[0.07] bg-[#111a2b] p-6 sm:p-8">
          <div className="mb-7 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                className="h-6 w-6"
              >
                <rect x="4" y="10" width="16" height="11" rx="2" />
                <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                <circle cx="12" cy="15.5" r="1" />
              </svg>
            </div>

            <div>
              <h2 className="text-xl font-semibold">Change password</h2>
              <p className="mt-1 text-sm text-slate-400">
                Keep your account protected with a strong password.
              </p>
            </div>
          </div>

          <form onSubmit={changePassword} className="max-w-xl space-y-5">
            <div>
              <label className="text-xs font-medium text-slate-400">
                New password
              </label>
              <div className="relative mt-2">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  minLength={8}
                  required
                  autoComplete="new-password"
                  placeholder="Enter your new password"
                  className="w-full rounded-xl border border-white/10 bg-[#0b1322] px-4 py-3 pr-16 text-sm outline-none transition focus:border-cyan-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-cyan-300"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-400">
                Confirm new password
              </label>
              <input
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
                autoComplete="new-password"
                placeholder="Confirm your new password"
                className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1322] px-4 py-3 text-sm outline-none transition focus:border-cyan-400"
              />
            </div>

            {error && (
              <p className="rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-300">
                {error}
              </p>
            )}

            {message && (
              <p className="rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-3 text-sm text-emerald-300">
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-cyan-900/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Updating password..." : "Update password"}
            </button>
          </form>
        </section>

        <section className="rounded-3xl border border-red-400/15 bg-[#111a2b] p-6 sm:p-8">
          <h2 className="text-xl font-semibold">Session & access</h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
            Sign out to end your current NexaBank session on this browser.
            Anyone using this device will need to sign in again.
          </p>

          <button
            type="button"
            onClick={signOut}
            disabled={signingOut}
            className="mt-6 rounded-xl border border-red-400/30 bg-red-400/10 px-6 py-3 text-sm font-semibold text-red-300 transition hover:bg-red-400/20 disabled:opacity-50"
          >
            {signingOut ? "Signing out..." : "Sign out of NexaBank"}
          </button>
        </section>

        <footer className="pb-5 text-center text-xs text-slate-500">
          NexaBank · Account settings and security
        </footer>
      </div>
    </main>
  );
}
