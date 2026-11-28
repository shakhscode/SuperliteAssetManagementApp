"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Camera,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Phone,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UserCog,
} from "lucide-react";
import { AccessRestricted } from "@/components/AccessRestricted";
import { AppShell } from "@/components/AppShell";
import { JobDesignationCombobox } from "@/components/JobDesignationCombobox";
import { InitialsAvatar } from "@/components/RoleBadge";
import { useAppStore } from "@/context/AppStoreContext";
import { resizeImageToDataUrl } from "@/lib/image-utils";
import { hasPermission } from "@/lib/permissions";
import { AdminProfile } from "@/types/management";

export default function AdminProfilePage() {
  const {
    store,
    session,
    updateAdminProfile,
    updateAdminPassword,
    pushToast,
  } = useAppStore();

  const canViewAdminProfile =
    session?.accountType === "admin" || hasPermission(session, "admin.profile");
  const isRootAdmin = session?.accountType === "admin";

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [draft, setDraft] = useState<Partial<AdminProfile>>({});
  const [currentPassword, setCurrentPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);

  const form: AdminProfile = {
    ...store.adminProfile,
    ...draft,
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await updateAdminProfile({
      fullName: form.fullName,
      displayTitle: form.displayTitle,
      email: form.email,
      phone: form.phone,
      department: form.department,
      location: form.location,
      organization: form.organization,
      avatarUrl: form.avatarUrl,
      bio: form.bio,
      sessionTimeoutMinutes: form.sessionTimeoutMinutes,
    });
    if (res.ok) {
      setDraft({});
    }
  };

  const handlePictureChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      pushToast({
        title: "Invalid file type",
        description: "Please select an image file (PNG, JPG, WebP, or GIF).",
        variant: "error",
      });
      return;
    }
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      setDraft((p) => ({ ...p, avatarUrl: dataUrl }));
      updateAdminProfile({ avatarUrl: dataUrl });
    } catch {
      pushToast({
        title: "Upload failed",
        description: "Unable to process the selected profile picture.",
        variant: "error",
      });
    } finally {
      e.target.value = "";
    }
  };

  const handleRemovePicture = () => {
    setDraft((p) => ({ ...p, avatarUrl: undefined }));
    updateAdminProfile({ avatarUrl: undefined });
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      pushToast({
        title: "Current password required",
        description: "Please enter your current administrator password.",
        variant: "error",
      });
      return;
    }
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
    const res = await updateAdminPassword(currentPassword, newPassword);
    if (res.ok) {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    }
  };

  if (!canViewAdminProfile) {
    return (
      <AppShell
        title="Admin Profile & Security"
        subtitle="Edit your administrator identity, profile picture, contact details, and login credentials."
      >
        <AccessRestricted
          section="Admin Profile"
          roleName={session?.roleName}
        />
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Admin Profile & Security"
      subtitle="Edit your administrator identity, profile picture, contact details, and login credentials."
    >
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left Identity Summary Card */}
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-xs">
            <div className="flex flex-col items-center text-center">
              <InitialsAvatar
                name={form.fullName}
                color={form.avatarColor}
                avatarUrl={form.avatarUrl}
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

            {/* Choose Profile Picture */}
            <div className="mt-6 pt-5 border-t border-slate-100 space-y-2.5">
              <span className="block text-xs font-semibold text-slate-700">
                Profile Picture
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handlePictureChange}
                className="hidden"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 transition cursor-pointer"
                >
                  <Camera className="h-3.5 w-3.5" />
                  Choose Profile Picture
                </button>
                {form.avatarUrl && (
                  <button
                    type="button"
                    onClick={handleRemovePicture}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-100 transition cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-400">
                PNG, JPG, WebP, or GIF. Automatically optimized for local
                storage.
              </p>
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
                  Admin Title / Job Designation
                </label>
                <JobDesignationCombobox
                  value={form.displayTitle}
                  options={store.masters.jobDesignations}
                  onChange={(val) =>
                    setDraft((p) => ({ ...p, displayTitle: val }))
                  }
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
                <select
                  value={form.department}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, department: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
                >
                  {!store.masters.departments.includes(form.department) &&
                    form.department && (
                      <option value={form.department}>{form.department}</option>
                    )}
                  {store.masters.departments.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Primary Location
                </label>
                <select
                  value={form.location}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, location: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
                >
                  {!store.masters.locations.includes(form.location) &&
                    form.location && (
                      <option value={form.location}>{form.location}</option>
                    )}
                  {store.masters.locations.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Company / Organization
                </label>
                <select
                  value={form.organization}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, organization: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
                >
                  {!store.masters.companies.includes(form.organization) &&
                    form.organization && (
                      <option value={form.organization}>
                        {form.organization}
                      </option>
                    )}
                  {store.masters.companies.map((comp) => (
                    <option key={comp} value={comp}>
                      {comp}
                    </option>
                  ))}
                </select>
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

          {isRootAdmin && (
            <div className="rounded-2xl bg-indigo-50/60 border border-indigo-200/80 p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-indigo-600 p-2 text-white shrink-0">
                  <SlidersHorizontal className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Branding &amp; SMTP Email Setup
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Configure Site Logo, Favicon Image, Sender Email, Access
                    Password, and multiple Receiver Emails in Master Settings.
                  </p>
                </div>
              </div>
              <Link
                href="/dashboard/master-settings"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition"
              >
                Open Master Settings
              </Link>
            </div>
          )}

          {isRootAdmin ? (
            /* Password Update Form (Administrator only — users cannot create/change passwords) */
            <form
              onSubmit={handleUpdatePassword}
              className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-xs space-y-4"
            >
              <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
                <KeyRound className="h-5 w-5 text-indigo-600" />
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Admin Login Password
                  </h3>
                  <p className="text-xs text-slate-500">
                    View your current password or set a new administrator
                    password.
                  </p>
                </div>
              </div>

              <div>
                <label
                  htmlFor="current-admin-password"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Current Password
                </label>
                <div className="relative max-w-md">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="current-admin-password"
                    type={showCurrentPassword ? "text" : "password"}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-10 py-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    aria-label={
                      showCurrentPassword
                        ? "Hide current password"
                        : "Show current password"
                    }
                  >
                    {showCurrentPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    New Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type={showNewPassword ? "text" : "password"}
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full rounded-xl border border-slate-200 pl-10 pr-10 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((p) => !p)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      aria-label={
                        showNewPassword
                          ? "Hide new password"
                          : "Show new password"
                      }
                    >
                      {showNewPassword ? (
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
                    type={showNewPassword ? "text" : "password"}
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
          ) : (
            <div className="rounded-2xl bg-slate-100/80 border border-slate-200 p-5 text-xs text-slate-600">
              Registered users sign in with their name and WhatsApp number.
              Users cannot create or change passwords.
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
