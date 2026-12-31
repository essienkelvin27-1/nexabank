
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import Sidebar from "@/components/dashboard/sidebar";
import Topbar from "@/components/dashboard/topbar";

export const instant = false;

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<NexaLoading />}>
      <AuthenticatedDashboard>
        {children}
      </AuthenticatedDashboard>
    </Suspense>
  );
}

// NexaBank signature loading animation
function NexaLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-white">
      <div className="text-center">

        <div className="flex items-center justify-center gap-1">
          {["N", "E", "X", "A"].map((letter, index) => (
            <span
              key={letter}
              className="nexa-letter text-5xl font-extrabold tracking-tight text-blue-700"
              style={{
                animationDelay: `${index * 0.18}s`,
              }}
            >
              {letter}
            </span>
          ))}
        </div>

        <p className="mt-5 text-xs font-semibold tracking-[3px] text-slate-400">
          YOUR BANKING EXPERIENCE
        </p>

        <style>{`
          .nexa-letter {
            display: inline-block;
            animation: nexaJump 1.2s ease-in-out infinite;
          }

          @keyframes nexaJump {
            0%, 55%, 100% {
              transform: translateY(0);
            }

            25% {
              transform: translateY(-18px);
            }

            40% {
              transform: translateY(0);
            }
          }

          @media (prefers-reduced-motion: reduce) {
            .nexa-letter {
              animation: none;
            }
          }
        `}</style>

      </div>
    </div>
  );
}

// Authenticated dashboard shell
async function AuthenticatedDashboard({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .single();

  return (
    <div className="min-h-screen bg-slate-50">

      {/* Fixed navigation sidebar */}
      <Sidebar />

      {/* Main dashboard area */}
      <div className="min-h-screen md:pl-64">

        {/* Top utility navigation */}
        <Topbar
          fullName={profile?.full_name || "NexaBank Customer"}
          email={user.email || ""}
        />

        {/* Individual dashboard pages */}
        <main className="mx-auto w-full max-w-[1600px] px-5 py-8 sm:px-8">
          {children}
        </main>

      </div>
    </div>
  );
}
