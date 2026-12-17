"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

const HERO_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" width="520" height="520" viewBox="0 0 520 520" fill="none">
  <defs>
    <linearGradient id="heroGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#3b82f6;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#2563eb;stop-opacity:1" />
    </linearGradient>
    <filter id="heroShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur in="SourceAlpha" stdDeviation="20" result="blur" />
      <feOffset in="blur" dx="0" dy="24" result="offsetBlur" />
      <feComponentTransfer>
        <feFuncA type="linear" slope="0.22" />
      </feComponentTransfer>
      <feMerge>
        <feMergeNode />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>

  <rect width="520" height="520" rx="40" fill="url(#heroGrad)" filter="url(#heroShadow)" />

  <circle cx="380" cy="80" r="32" fill="rgba(255,255,255,0.18)" />
  <circle cx="430" cy="150" r="22" fill="rgba(255,255,255,0.14)" />
  <circle cx="100" cy="380" r="28" fill="rgba(255,255,255,0.14)" />
  <circle cx="30" cy="440" r="18" fill="rgba(255,255,255,0.1)" />
  <circle cx="450" cy="420" r="36" fill="rgba(255,255,255,0.1)" />

  <g transform="translate(80, 120)">
    <rect x="0" y="0" width="340" height="15" rx="7" fill="rgba(255,255,255,0.26)" />
    <rect x="0" y="30" width="260" height="15" rx="7" fill="rgba(255,255,255,0.2)" />
    <rect x="0" y="60" width="200" height="15" rx="7" fill="rgba(255,255,255,0.16)" />
    <rect x="0" y="90" width="230" height="15" rx="7" fill="rgba(255,255,255,0.2)" />
    <rect x="0" y="120" width="160" height="15" rx="7" fill="rgba(255,255,255,0.16)" />
  </g>

  <path d="M180 260 Q260 180 340 260 T500 260" stroke="rgba(255,255,255,0.16)" stroke-width="2.5" fill="none" />

  <g transform="translate(160, 280)">
    <circle cx="14" cy="14" r="14" fill="white" opacity="0.92" />
    <circle cx="54" cy="34" r="11" fill="white" opacity="0.75" />
    <circle cx="94" cy="14" r="14" fill="white" opacity="0.92" />
    <circle cx="134" cy="42" r="10" fill="white" opacity="0.65" />
    <circle cx="174" cy="20" r="13" fill="white" opacity="0.85" />
    <path d="M0 14 Q20 56 40 14 T80 14" stroke="white" stroke-width="2.5" fill="none" opacity="0.55" />
  </g>

  <g transform="translate(310, 340)">
    <rect x="0" y="0" width="18" height="18" rx="5" fill="white" opacity="0.92" />
    <rect x="26" y="0" width="18" height="18" rx="5" fill="white" opacity="0.82" />
    <rect x="52" y="0" width="18" height="18" rx="5" fill="white" opacity="0.72" />
    <rect x="0" y="26" width="18" height="18" rx="5" fill="white" opacity="0.72" />
    <rect x="26" y="26" width="18" height="18" rx="5" fill="white" opacity="0.62" />
    <rect x="52" y="26" width="18" height="18" rx="5" fill="white" opacity="0.52" />
  </g>

  <text x="260" y="460" font-family="system-ui, -apple-system, sans-serif" font-size="38" font-weight="900" fill="white" text-anchor="middle" letter-spacing="2">TaskBoard</text>
  <text x="260" y="492" font-family="system-ui, -apple-system, sans-serif" font-size="18" fill="rgba(255,255,255,0.9)" text-anchor="middle">Employee Task Assignment Board</text>
</svg>
`;

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("employee");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setMessage("");

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setMessage(error.message);
      setLoading(false);
      return;
    }

    const actualRole = data.user.user_metadata?.role;

    if (!actualRole) {
      await supabase.auth.signOut();
      setMessage(
        "Your account has no assigned role. Please contact the administrator."
      );
      setLoading(false);
      return;
    }

    if (actualRole !== role) {
      await supabase.auth.signOut();
      setMessage(
        `Your account is registered as ${actualRole}. Please select the correct role.`
      );
      setLoading(false);
      return;
    }

    setLoading(false);

    if (actualRole === "manager") {
      router.push("/dashboard");
    } else if (actualRole === "employee") {
      router.push("/employee/dashboard");
    } else {
      await supabase.auth.signOut();
      setMessage("Invalid account role. Please contact the administrator.");
    }

    router.refresh();
  }

  return (
    <main
      className="flex min-h-screen items-center justify-center p-4 bg-[linear-gradient(135deg,#eff6ff_0%,#dbeafe_35%,#bfdbfe_70%,#93c5fd_100%)]"
    >
      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">

        <div className="lg:col-span-6 hidden lg:flex flex-col items-center justify-center">
          <div className="w-full max-w-sm" style={{ animation: "floatHero 6s ease-in-out infinite" }}>
            <div className="relative">
              <div className="absolute -inset-1 bg-gradient-to-r from-blue-400 via-purple-500 to-pink-500 rounded-[48px] blur-[40px] opacity-40 animate-pulse" />
              <div className="relative rounded-[48px] bg-white/14 backdrop-blur-[20px] border border-white/40 shadow-2xl overflow-hidden">
                <div dangerouslySetInnerHTML={{ __html: HERO_SVG }} />
              </div>
            </div>
          </div>

          <div className="mt-14 text-center" style={{ animation: "fadeInUp 0.8s ease-out 0.2s both" }}>
            <h2 className="text-4xl font-extrabold text-slate-900 tracking-tight leading-tight mb-5">
              Manage your team tasks
            </h2>
            <p className="text-lg text-slate-600 leading-relaxed max-w-xs mx-auto">
              Organize exams, CATs, and daily tasks. Assign work to employees and track progress from one board.
            </p>
          </div>

          <div className="mt-16 grid grid-cols-3 gap-5" style={{ animation: "fadeInUp 0.8s ease-out 0.4s both" }}>
            <div className="flex flex-col items-center gap-2.5 p-5 rounded-[30px] bg-white/72 backdrop-blur border border-white/60 shadow-sm">
              <div className="w-14 h-14 rounded-[26px] bg-blue-50 flex items-center justify-center text-blue-600 text-3xl">✓</div>
              <span className="text-sm font-bold text-slate-700">Exam tasks</span>
            </div>
            <div className="flex flex-col items-center gap-2.5 p-5 rounded-[30px] bg-white/72 backdrop-blur border border-white/60 shadow-sm">
              <div className="w-14 h-14 rounded-[26px] bg-amber-50 flex items-center justify-center text-amber-600 text-3xl">★</div>
              <span className="text-sm font-bold text-slate-700">CAT tasks</span>
            </div>
            <div className="flex flex-col items-center gap-2.5 p-5 rounded-[30px] bg-white/72 backdrop-blur border border-white/60 shadow-sm">
              <div className="w-14 h-14 rounded-[26px] bg-emerald-50 flex items-center justify-center text-emerald-600 text-3xl">📋</div>
              <span className="text-sm font-bold text-slate-700">Daily work</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 flex flex-col items-center justify-center">
          <div
            className="relative w-full max-w-md"
            style={{ animation: "fadeInUp 0.8s ease-out 0.2s both" }}
          >
            <div className="absolute -inset-1 bg-gradient-to-r from-blue-400 via-purple-500 to-pink-500 rounded-[40px] blur-[30px] opacity-30 animate-pulse" />
            <form
              onSubmit={handleLogin}
              className="relative rounded-[40px] bg-white p-10 shadow-2xl border border-white/60"
            >
              <div className="text-center mb-10">
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[36px] bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-xl shadow-blue-200">
                  <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <h1 className="mt-7 text-4xl font-extrabold text-slate-900 tracking-tight">
                  Welcome back
                </h1>
                <p className="mt-3 text-sm text-slate-500">
                  Sign in to your Employee Task Board account
                </p>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="mb-2.5 block text-sm font-bold text-slate-700 uppercase tracking-wider">
                    Select your role
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full rounded-[20px] border border-slate-200 bg-white p-4 text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 shadow-sm cursor-pointer transition-all"
                  >
                    <option value="employee">Employee</option>
                    <option value="manager">Manager</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2.5 block text-sm font-bold text-slate-700 uppercase tracking-wider">
                    Email address
                  </label>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full rounded-[20px] border border-slate-200 bg-white p-4 text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 shadow-sm transition-all"
                  />
                </div>

                <div className="relative">
                  <label className="mb-2.5 block text-sm font-bold text-slate-700 uppercase tracking-wider">
                    Password
                  </label>
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-[20px] border border-slate-200 bg-white p-4 text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 shadow-sm pr-16 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-14 text-slate-400 hover:text-blue-600 transition text-xl"
                  >
                    {showPassword ? "🙈" : "👁"}
                  </button>
                </div>

                {message && (
                  <div className="rounded-[20px] border border-red-100 bg-red-50 p-5 text-sm text-red-700 shadow-sm flex items-center gap-3">
                    <span>⚠</span>
                    {message}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-[20px] bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-4.5 font-bold text-white shadow-xl shadow-blue-200 transition-all hover:from-blue-700 hover:to-indigo-700 active:scale-[0.97] disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {loading ? "Signing in..." : "Sign in"}
                </button>
              </div>

              <p className="mt-10 text-center text-sm text-slate-500">
                Don&apos;t have an account?{" "}
                <Link
                  href="/register"
                  className="font-bold text-blue-600 hover:text-blue-700 underline-offset-2 hover:underline"
                >
                  Create an account
                </Link>
              </p>
            </form>
          </div>
        </div>

      </div>

      <style>{`
        @keyframes floatHero {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-16px); }
        }
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(24px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </main>
  );
}
