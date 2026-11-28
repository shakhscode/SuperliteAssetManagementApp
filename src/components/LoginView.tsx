"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from "lucide-react";
import { AppLogo } from "@/components/AppLogo";
import { useAppStore } from "@/context/AppStoreContext";

export function LoginView() {
  const router = useRouter();
  const { hydrated, session, login } = useAppStore();

  const [loginMode, setLoginMode] = useState<"user" | "admin">("user");
  const [username, setUsername] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (hydrated && session?.isAuthenticated) {
      router.replace("/dashboard/blocks-calculator");
    }
  }, [hydrated, session, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const result =
      loginMode === "user"
        ? await login({ mode: "user", username, whatsapp })
        : await login({ mode: "admin", email, password });

    if (result.ok) {
      router.push("/dashboard/blocks-calculator");
      return;
    }

    setError(result.error ?? "Authentication failed.");
    setSubmitting(false);
  };

  const switchMode = (nextMode: "user" | "admin") => {
    setError(null);
    setLoginMode(nextMode);
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center bg-slate-50 px-4 py-10 sm:py-12">
      <div className="w-full max-w-md space-y-6">
        {/* App Brand & Tagline */}
        <div className="flex flex-col items-center text-center space-y-2.5">
          <AppLogo size="md" />
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Superlite Workspace
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Single Dashboard For All
            </p>
          </div>
        </div>

        {/* Login Window */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-sm">
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-slate-900">
              {loginMode === "user" ? "User Login" : "Administrator Login"}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {loginMode === "user"
                ? "Sign in with your registered user name and WhatsApp number."
                : "Sign in with your administrator email and password."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
              >
                {error}
              </div>
            )}

            {loginMode === "user" ? (
              <>
                <div className="space-y-1.5">
                  <label
                    htmlFor="login-username"
                    className="block text-sm font-medium text-slate-700"
                  >
                    User Name
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      id="login-username"
                      type="text"
                      required
                      autoComplete="name"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Enter your registered full name"
                      className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="login-whatsapp"
                    className="block text-sm font-medium text-slate-700"
                  >
                    WhatsApp Number
                  </label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      id="login-whatsapp"
                      type="tel"
                      inputMode="tel"
                      required
                      autoComplete="tel"
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      placeholder="Enter your registered WhatsApp number"
                      className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-base sm:text-sm font-mono text-slate-900 placeholder:text-slate-400 placeholder:font-sans focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition"
                    />
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 leading-snug pt-0.5">
                  Your dashboard access matches your assigned role. Users do not
                  create or change passwords.
                </p>
              </>
            ) : (
              <>
                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-email"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Email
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
                      placeholder="Enter administrator email"
                      className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-password"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      id="admin-password"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                      className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-11 py-2.5 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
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
              </>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 disabled:opacity-60 transition cursor-pointer"
            >
              {submitting ? "Signing in..." : "Sign in"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-slate-100 text-center">
            {loginMode === "user" ? (
              <button
                type="button"
                onClick={() => switchMode("admin")}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-indigo-600 transition cursor-pointer"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Administrator? Sign in with Email &amp; Password
              </button>
            ) : (
              <button
                type="button"
                onClick={() => switchMode("user")}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-700 transition cursor-pointer"
              >
                <User className="h-3.5 w-3.5" />
                Back to User Login (Name &amp; WhatsApp)
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
