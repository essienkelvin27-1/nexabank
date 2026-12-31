
"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [location, setLocation] = useState<{
    latitude: number;
    longitude: number;
    accuracy: number;
    captured_at: string;
  } | null>(null);

  const [locationStatus, setLocationStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  function requestLocation() {
    setLocationStatus("Requesting your permission...");

    if (!navigator.geolocation) {
      setLocationStatus("Location access is not supported by this browser.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          captured_at: new Date().toISOString(),
        });

        setLocationStatus("Registration location captured successfully.");
      },
      () => {
        setLocation(null);
        setLocationStatus(
          "Location permission was denied or unavailable. Please enable it to continue."
        );
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }

  async function handleRegister(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    if (password !== confirmPassword) {
      setMessage("Your passwords do not match.");
      return;
    }

    if (!location) {
      setMessage("Please allow location access before registering.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            phone_number: phone,
            registration_location: location,
          },
        },
      });

      if (error) {
        setMessage(error.message);
      } else if (data.user) {
        setMessage(
          data.session
            ? "Registration successful!"
            : "Registration received. Please check your email to confirm your account."
        );
      }
    } catch {
      setMessage("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-600";

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-12">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl">
        <a href="/" className="text-3xl font-extrabold text-blue-600">
          NexaBank
        </a>

        <h1 className="mt-8 text-2xl font-bold">Create your account</h1>
        <p className="mt-2 text-sm text-slate-500">
          Enter your details to begin your NexaBank registration.
        </p>

        <form onSubmit={handleRegister} className="mt-8 space-y-5">
          <div>
            <label className="mb-2 block text-sm font-semibold">Full name</label>
            <input className={inputClass} required value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your full name" autoComplete="name" />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">Email address</label>
            <input className={inputClass} type="email" required value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com" autoComplete="email" />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">Phone number</label>
            <input className={inputClass} type="tel" required value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+234 800 000 0000" autoComplete="tel" />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">Password</label>
            <input className={inputClass} type="password" required minLength={8}
              value={password} onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters" autoComplete="new-password" />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">Confirm password</label>
            <input className={inputClass} type="password" required minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Enter your password again" autoComplete="new-password" />
          </div>

          <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
            <h2 className="font-semibold text-slate-900">
              Registration location
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              NexaBank requests your device location to record where your
              registration takes place. Your coordinates and capture time
              will be associated with your registration.
            </p>

            <button
              type="button"
              onClick={requestLocation}
              className="mt-4 w-full rounded-lg border border-blue-600 bg-white px-4 py-3 font-semibold text-blue-700 hover:bg-blue-100"
            >
              {location ? "Refresh registration location" : "Allow location access"}
            </button>

            {locationStatus && (
              <p className="mt-3 text-sm text-slate-700" role="status">
                {locationStatus}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || !location}
            className="w-full rounded-lg bg-blue-600 py-3 font-bold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>

        {message && (
          <p role="status" className="mt-5 rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
            {message}
          </p>
        )}

        <p className="mt-6 text-center text-sm text-slate-500">
          Already registered?{" "}
          <a href="/login" className="font-semibold text-blue-600">Log in</a>
        </p>

        <p className="mt-5 text-xs leading-5 text-slate-400">
          Location permission is requested by your browser. NexaBank should
          use registration location only for disclosed security and
          operational purposes.
        </p>
      </div>
    </main>
  );
}
