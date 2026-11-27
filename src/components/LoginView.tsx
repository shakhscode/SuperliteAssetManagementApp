"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Box,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { useAppStore } from "@/context/AppStoreContext";

export function LoginView() {
  const router = useRouter();
  const { hydrated, session, store, login } = useAppStore();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (hydrated && session?.isAuthenticated) {
      router.replace("/dashboard");
    }
  }, [hydrated, session, router]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const result = login(email, password);
    if (result.ok) {
      router.push("/dashboard");
      return;
    }

    setError(result.error ?? "Authentication failed.");
    setSubmitting(false);
  };

  const fillDemoCredentials = () => {
    setEmail(store.adminProfile.email);
    setPassword(store.adminProfile.password);
    setError(null);
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-slate-50">
      {/* Left Brand & Security Context Panel */}
      <div className="relative hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-between overflow-hidden bg-slate-950 p-12 text-white">
        {/* Subtle grid & radial accent */}
        <div
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, rgba(79,70,229,0.55), transparent 45%), radial-gradient(circle at 80% 80%, rgba(14,165,233,0.35), transparent 45%)",
          }}
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />

        {/* Brand Header */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 shadow-lg shadow-indigo-500/30 ring-1 ring-white/15">
              <Box className="h-6 w-6 text-white" />
            </div>
            <div>
              <span className="block text-lg font-semibold tracking-tight">
                Superlite
              </span>
              <span className="block text-xs font-medium text-indigo-300 tracking-wide uppercase">
                Asset Management &amp; Tracking
              </span>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-slate-200 ring-1 ring-white/15 backdrop-blur-sm">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            Console v2.4 • Hostinger Ready
          </span>
        </div>

        {/* Hero Copy & Value Pillars */}
        <div className="relative z-10 my-auto max-w-xl space-y-8 py-12">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/15 px-3.5 py-1 text-xs font-medium text-indigo-300 ring-1 ring-indigo-400/30">
              <ShieldCheck className="h-3.5 w-3.5" />
              Administrator Access Portal
            </div>
            <h1 className="text-4xl xl:text-5xl font-semibold tracking-tight leading-[1.12] text-white">
              Total visibility across every asset, user, and role.
            </h1>
            <p className="text-base text-slate-300 leading-relaxed">
              Sign in as the workspace administrator to audit hardware custody,
              configure role-based access control, edit user profiles, and track
              real-time asset lifecycles from one unified console.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-white/[0.05] p-4 ring-1 ring-white/10 backdrop-blur-sm">
              <div className="flex items-center gap-2.5 text-sm font-medium text-white">
                <Users className="h-4 w-4 text-indigo-400" />
                Users &amp; Role Governance
              </div>
              <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                Onboard staff with granular roles, edit user profiles, and
                update admin security policies instantly.
              </p>
            </div>
            <div className="rounded-2xl bg-white/[0.05] p-4 ring-1 ring-white/10 backdrop-blur-sm">
              <div className="flex items-center gap-2.5 text-sm font-medium text-white">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Live Custody Tracking
              </div>
              <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                Monitor hardware check-ins, serial numbers, warranties, and
                maintenance status across offices.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Telemetry Strip */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-400">
          <div className="flex items-center gap-6">
            <div>
              <span className="block text-slate-500">Tracked Assets</span>
              <span className="font-mono text-sm font-semibold text-white">
                {store.assets.length} Units
              </span>
            </div>
            <div>
              <span className="block text-slate-500">Directory Users</span>
              <span className="font-mono text-sm font-semibold text-white">
                {store.users.length} Members
              </span>
            </div>
            <div>
              <span className="block text-slate-500">Configured Roles</span>
              <span className="font-mono text-sm font-semibold text-white">
                {store.roles.length} Policies
              </span>
            </div>
          </div>
          <span>© 2026 Superlite Asset Systems</span>
        </div>
      </div>

      {/* Right Admin Login Card Panel */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-14 bg-white">
        <div className="mx-auto w-full max-w-md space-y-7">
          {/* Mobile Brand Header */}
          <div className="flex lg:hidden items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Box className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-base font-semibold text-slate-900">
                Superlite
              </span>
              <span className="block text-xs text-slate-500">
                Asset Management &amp; Tracking
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
              Admin Login
            </h2>
            <p className="text-sm text-slate-500">
              Enter your administrator credentials to access the Superlite
              dashboard and user role controls.
            </p>
          </div>

          {/* Demo Credentials Helper Card */}
          <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/70 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  Default Admin Credentials
                </div>
                <p className="text-xs text-slate-600">
                  Email:{" "}
                  <span className="font-mono font-semibold text-slate-900">
                    {store.adminProfile.email}
                  </span>
                </p>
                <p className="text-xs text-slate-600">
                  Password:{" "}
                  <span className="font-mono font-semibold text-slate-900">
                    {store.adminProfile.password}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={fillDemoCredentials}
                className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-indigo-700 transition-colors cursor-pointer"
              >
                Auto-fill
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
              >
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="admin-email"
                className="block text-sm font-medium text-slate-700"
              >
                Administrator Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@superlite.io"
                  className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="admin-password"
                  className="block text-sm font-medium text-slate-700"
                >
                  Password
                </label>
                <span className="text-xs text-slate-400 flex items-center gap-1">
                  <KeyRound className="h-3 w-3" />
                  Editable in Admin Profile
                </span>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-11 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 text-sm text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberDevice}
                  onChange={(e) => setRememberDevice(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                Keep admin session active
              </label>
              <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                2FA Enabled
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 disabled:opacity-60 transition cursor-pointer"
            >
              {submitting ? "Verifying session..." : "Sign in to Dashboard"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="text-center text-xs text-slate-400">
            Protected Superlite Admin Portal • Local changes persist in browser
            storage for preview.
          </p>
        </div>
      </div>
    </div>
  );
}
