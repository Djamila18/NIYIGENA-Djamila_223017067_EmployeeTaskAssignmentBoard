
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("employee");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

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
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-100 via-slate-100 to-indigo-100 p-5">

      <form
        onSubmit={handleLogin}
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-xl"
      >
        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 text-3xl text-white">
            ✓
          </div>

          <h1 className="text-3xl font-bold text-slate-900">
            Welcome Back
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Employee Task Assignment Board
          </p>
        </div>

        <label className="mb-2 block text-sm font-semibold text-slate-700">
          Select Your Role
        </label>

        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="mb-5 w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        >
          <option value="employee">Employee</option>
          <option value="manager">Manager</option>
        </select>

        <label className="mb-2 block text-sm font-semibold text-slate-700">
          Email Address
        </label>

        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email"
          className="mb-5 w-full rounded-lg border border-slate-300 p-3 text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />

        <label className="mb-2 block text-sm font-semibold text-slate-700">
          Password
        </label>

        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
          className="mb-5 w-full rounded-lg border border-slate-300 p-3 text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />

        {message && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {message}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-blue-600 p-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Logging in..." : "Login"}
        </button>

        <p className="mt-6 text-center text-sm text-slate-600">
          Don't have an account?{" "}
          <Link
            href="/register"
            className="font-semibold text-blue-600 hover:underline"
          >
            Register
          </Link>
        </p>
      </form>
    </main>
  );
}

