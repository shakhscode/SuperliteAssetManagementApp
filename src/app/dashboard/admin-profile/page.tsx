"use client";

import React, { useState } from "react";
import {
  Bell,
  Building2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  Save,
  ShieldCheck,
  UserCog,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { InitialsAvatar } from "@/components/RoleBadge";
import { useAppStore } from "@/context/AppStoreContext";
import { AdminProfile } from "@/types/management";

const AVATAR_COLORS = [
  "#4F46E5",
  "#0284C7",
  "#059669",
  "#D97706",
  "#7C3AED",
  "#DB2777",
  "#0F172A",
];

export default function AdminProfilePage() {
  const { store, updateAdminProfile, resetDemoData, pushToast } = useAppStore();

  const [draft, setDraft] = useState<Partial<AdminProfile>>({});
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const form: AdminProfile = {
    ...store.adminProfile,
    ...draft,
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateAdminProfile({
      fullName: form.fullName,
      displayTitle: form.displayTitle,
      email: form.email,
      phone: form.phone,
      department: form.department,
      location: form.location,
      organization: form.organization,
      avatarColor: form.avatarColor,
      bio: form.bio,
      twoFactorEnabled: form.twoFactorEnabled,
      sessionTimeoutMinutes: form.sessionTimeoutMinutes,
      emailAlertsEnabled: form.emailAlertsEnabled,
    });
    setDraft({});
  };

  const handleReset = () => {
    setDraft({});
    resetDemoData();
  };

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      pushToast({
        title: "Password too short",
        description: "Admin password must be at least 6 characters.",
        variant: "error",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      pushToast({
        title: "Passwords do not match",
        description: "Please confirm your new administrator password.",
        variant: "error",
      });
      return;
    }
    updateAdminProfile({ password: newPassword });
    setNewPassword("");
    setConfirmPassword("");
  };

  return (
    <AppShell
      title="Admin Profile & Security"
      subtitle="Edit your administrator identity, contact details, login credentials, and security preferences."
      actions={
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Demo Data
        </button>
      }
    >
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left Identity Summary Card */}
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-xs">
            <div className="flex flex-col items-center text-center">
              <InitialsAvatar
                name={form.fullName}
                color={form.avatarColor}
                size="lg"
              />
              <h2 className="mt-4 text-lg font-semibold text-slate-900">
                {form.fullName}
              </h2>
              <p className="text-sm text-indigo-600 font-medium">
                {form.displayTitle}
              </p>
              <p className="mt-1 text-xs text-slate-500">{form.organization}</p>

              <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-600/20">
                <ShieldCheck className="h-3.5 w-3.5" />
                Super Admin Authority
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-100 space-y-3 text-xs">
              <div className="flex items-center gap-2.5 text-slate-600">
                <Mail className="h-4 w-4 text-slate-400 shrink-0" />
                <span className="truncate">{form.email}</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-600">
                <Phone className="h-4 w-4 text-slate-400 shrink-0" />
                <span>{form.phone}</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-600">
                <Building2 className="h-4 w-4 text-slate-400 shrink-0" />
                <span>{form.department}</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-600">
                <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
                <span>{form.location}</span>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-100">
              <span className="block text-xs font-semibold text-slate-700 mb-2.5">
                Avatar Color
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {AVATAR_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() =>
                      setDraft((p) => ({ ...p, avatarColor: color }))
                    }
                    className={`h-7 w-7 rounded-full transition cursor-pointer ${
                      form.avatarColor === color
                        ? "ring-2 ring-offset-2 ring-indigo-600 scale-110"
                        : "opacity-80 hover:opacity-100"
                    }`}
                    style={{ backgroundColor: color }}
                    aria-label={`Select avatar color ${color}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Forms */}
        <div className="lg:col-span-8 space-y-6">
          {/* Personal & Organization Form */}
          <form
            onSubmit={handleSaveProfile}
            className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-xs space-y-5"
          >
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
              <UserCog className="h-5 w-5 text-indigo-600" />
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Profile Information
                </h3>
                <p className="text-xs text-slate-500">
                  Changes to your name or email update your login and audit
                  trail identity immediately.
                </p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, fullName: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Admin Title
                </label>
                <input
                  type="text"
                  value={form.displayTitle}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, displayTitle: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Login Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, email: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, phone: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Department
                </label>
                <input
                  type="text"
                  value={form.department}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, department: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Primary Location
                </label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, location: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Organization Name
                </label>
                <input
                  type="text"
                  value={form.organization}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, organization: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Bio / Responsibilities
                </label>
                <textarea
                  rows={3}
                  value={form.bio}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, bio: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
                />
              </div>
            </div>

            {/* Security Toggles */}
            <div className="grid sm:grid-cols-2 gap-4 pt-2">
              <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3.5 cursor-pointer hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={form.twoFactorEnabled}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      twoFactorEnabled: e.target.checked,
                    }))
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <div>
                  <span className="block text-sm font-medium text-slate-900">
                    Two-Factor Enforcement
                  </span>
                  <span className="block text-xs text-slate-500">
                    Require 2FA verification on admin sign-in.
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3.5 cursor-pointer hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={form.emailAlertsEnabled}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      emailAlertsEnabled: e.target.checked,
                    }))
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <div>
                  <span className="flex items-center gap-1.5 text-sm font-medium text-slate-900">
                    <Bell className="h-3.5 w-3.5 text-indigo-600" />
                    Asset Audit Alerts
                  </span>
                  <span className="block text-xs text-slate-500">
                    Notify on warranty expiry or maintenance flags.
                  </span>
                </div>
              </label>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>Session timeout:</span>
                <select
                  value={form.sessionTimeoutMinutes}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      sessionTimeoutMinutes: Number(e.target.value),
                    }))
                  }
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                >
                  <option value={15}>15 mins</option>
                  <option value={30}>30 mins</option>
                  <option value={60}>60 mins</option>
                  <option value={120}>2 hours</option>
                </select>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition cursor-pointer"
              >
                <Save className="h-4 w-4" />
                Save Admin Profile
              </button>
            </div>
          </form>

          {/* Password Update Form */}
          <form
            onSubmit={handleUpdatePassword}
            className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-xs space-y-4"
          >
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
              <KeyRound className="h-5 w-5 text-indigo-600" />
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Update Admin Login Password
                </h3>
                <p className="text-xs text-slate-500">
                  The updated password takes effect immediately for your next
                  sign-in.
                </p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full rounded-xl border border-slate-200 pl-10 pr-10 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Confirm New Password
                </label>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 transition cursor-pointer"
              >
                Update Password
              </button>
            </div>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
