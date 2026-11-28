"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  Image as ImageIcon,
  KeyRound,
  Mail,
  Plus,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { AccessRestricted } from "@/components/AccessRestricted";
import { AppLogo } from "@/components/AppLogo";
import { AppShell } from "@/components/AppShell";
import { useAppStore } from "@/context/AppStoreContext";
import { resizeImageToDataUrl } from "@/lib/image-utils";
import { AppStoreData, MasterSettingsView } from "@/types/management";

function fileToRawDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Failed to read file."));
    };
    reader.onerror = () => reject(new Error("Failed to read file."));
    reader.readAsDataURL(file);
  });
}

export default function MasterSettingsPage() {
  const { session, store, applyStoreUpdate, pushToast } = useAppStore();
  const isRootAdmin = session?.accountType === "admin";

  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const faviconInputRef = useRef<HTMLInputElement | null>(null);

  const [loading, setLoading] = useState(isRootAdmin);
  const [saving, setSaving] = useState(false);
  const [testingEmail, setTestingEmail] = useState(false);

  const [appLogoUrl, setAppLogoUrl] = useState<string | undefined>(
    store.masters.appLogoUrl
  );
  const [appFaviconUrl, setAppFaviconUrl] = useState<string | undefined>(
    store.masters.appFaviconUrl
  );
  const [smtpHost, setSmtpHost] = useState("smtp.hostinger.com");
  const [smtpPort, setSmtpPort] = useState("465");
  const [senderEmail, setSenderEmail] = useState("it@kamakhyasuperlite.com");
  const [accessPassword, setAccessPassword] = useState("");
  const [hasSmtpPassword, setHasSmtpPassword] = useState(false);
  const [clearSmtpPassword, setClearSmtpPassword] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [receiverEmails, setReceiverEmails] = useState<string[]>([
    "backoffice.superlite@gmail.com",
  ]);
  const [newReceiverEmail, setNewReceiverEmail] = useState("");
  const [emailAlertsEnabled, setEmailAlertsEnabled] = useState(true);

  useEffect(() => {
    if (!isRootAdmin) return;
    let cancelled = false;
    fetch("/api/master-settings")
      .then((res) => res.json())
      .then((data: { ok?: boolean; settings?: MasterSettingsView }) => {
        if (cancelled || !data?.ok || !data.settings) return;
        const s = data.settings;
        setAppLogoUrl(s.appLogoUrl);
        setAppFaviconUrl(s.appFaviconUrl);
        setSmtpHost(s.smtpHost || "smtp.hostinger.com");
        setSmtpPort(String(s.smtpPort || 465));
        setSenderEmail(s.senderEmail || "it@kamakhyasuperlite.com");
        setHasSmtpPassword(s.hasSmtpPassword);
        setReceiverEmails(s.receiverEmails ?? []);
        setEmailAlertsEnabled(s.emailAlertsEnabled);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isRootAdmin]);

  if (!isRootAdmin) {
    return (
      <AppShell
        title="Master Settings"
        subtitle="Administrator-only branding and SMTP mail authentication settings."
      >
        <AccessRestricted
          section="Master Settings"
          roleName={session?.roleName}
        />
      </AppShell>
    );
  }

  const handleImagePick = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: "logo" | "favicon"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      pushToast({
        title: "Invalid file type",
        description: "Please upload a PNG, JPG, WebP, SVG, or ICO image.",
        variant: "error",
      });
      e.target.value = "";
      return;
    }
    try {
      let dataUrl: string;
      if (file.type === "image/svg+xml" || file.type === "image/x-icon" || file.name.toLowerCase().endsWith(".ico")) {
        dataUrl = await fileToRawDataUrl(file);
      } else {
        dataUrl = await resizeImageToDataUrl(file, kind === "favicon" ? 64 : 256);
      }
      if (kind === "logo") setAppLogoUrl(dataUrl);
      else setAppFaviconUrl(dataUrl);
    } catch {
      pushToast({
        title: "Image processing failed",
        description: "Could not process the selected image file.",
        variant: "error",
      });
    } finally {
      e.target.value = "";
    }
  };

  const addReceiverEmails = () => {
    const candidates = newReceiverEmail
      .split(/[\s,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (candidates.length === 0) return;

    const invalid = candidates.filter(
      (item) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(item)
    );
    if (invalid.length > 0) {
      pushToast({
        title: "Invalid email address",
        description: `Please check: ${invalid.join(", ")}`,
        variant: "error",
      });
      return;
    }

    setReceiverEmails((prev) => Array.from(new Set([...prev, ...candidates])));
    setNewReceiverEmail("");
  };

  const removeReceiverEmail = (emailToRemove: string) => {
    setReceiverEmails((prev) => prev.filter((item) => item !== emailToRemove));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    let pendingReceivers = receiverEmails;
    if (newReceiverEmail.trim()) {
      const candidate = newReceiverEmail.trim();
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(candidate)) {
        pendingReceivers = Array.from(new Set([...receiverEmails, candidate]));
        setReceiverEmails(pendingReceivers);
        setNewReceiverEmail("");
      }
    }

    try {
      const res = await fetch("/api/master-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appLogoUrl: appLogoUrl ?? null,
          appFaviconUrl: appFaviconUrl ?? null,
          smtpHost,
          smtpPort: Number(smtpPort) || 465,
          senderEmail,
          smtpPass: accessPassword.trim() ? accessPassword : undefined,
          clearSmtpPassword,
          receiverEmails: pendingReceivers,
          emailAlertsEnabled,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        settings?: MasterSettingsView;
        store?: AppStoreData;
      };
      if (!res.ok || !data.ok) {
        pushToast({
          title: "Save failed",
          description: data.error || "Unable to save master settings.",
          variant: "error",
        });
        return;
      }

      if (data.store) {
        applyStoreUpdate(data.store);
      }
      if (data.settings) {
        setHasSmtpPassword(data.settings.hasSmtpPassword);
        setReceiverEmails(data.settings.receiverEmails);
      }
      setAccessPassword("");
      setClearSmtpPassword(false);

      pushToast({
        title: "Master Settings saved",
        description: "Site branding and SMTP email settings updated.",
        variant: "success",
      });
    } catch {
      pushToast({
        title: "Network error",
        description: "Unable to save master settings.",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSendTestEmail = async () => {
    setTestingEmail(true);
    try {
      const res = await fetch("/api/master-settings/test-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          smtpHost,
          smtpPort: Number(smtpPort) || 465,
          senderEmail,
          smtpPass: accessPassword.trim() ? accessPassword : undefined,
          receiverEmails,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        pushToast({
          title: "Authentication / Email failed",
          description: data.error || "Check your sender email & access password.",
          variant: "error",
        });
      } else {
        pushToast({
          title: "Test email sent",
          description: data.message,
          variant: "success",
        });
      }
    } catch {
      pushToast({
        title: "Network error",
        description: "Unable to send test email.",
        variant: "error",
      });
    } finally {
      setTestingEmail(false);
    }
  };

  return (
    <AppShell
      title="Master Settings"
      subtitle="Admin-only control center for Site Logo, Favicon Image, and Hostinger SMTP auto-email setup."
    >
      <form onSubmit={handleSave} className="space-y-6 max-w-5xl">
        {/* Admin-Only Notice */}
        <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/60 p-4 sm:p-5 flex items-start gap-3">
          <div className="rounded-xl bg-indigo-600 p-2 text-white shrink-0 mt-0.5">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Administrator Restricted Configuration
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Only the Administrator can access Master Settings. Branding
              changes apply across the entire workspace immediately, and all
              auto-email notifications authenticate using the Sender Email and
              Access Password configured below.
            </p>
          </div>
        </div>

        {/* Site Logo & Favicon */}
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
            <ImageIcon className="h-5 w-5 text-indigo-600" />
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Site Logo &amp; Favicon Image
              </h3>
              <p className="text-xs text-slate-500">
                Customize the workspace logo and browser tab favicon icon.
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Site Logo */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 flex flex-col justify-between gap-4">
              <div className="flex items-center gap-4">
                {appLogoUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={appLogoUrl}
                    alt="Site logo preview"
                    className="h-14 w-14 rounded-2xl object-contain bg-white p-1.5 shadow-sm ring-1 ring-slate-200 shrink-0"
                  />
                ) : (
                  <AppLogo size="lg" />
                )}
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">
                    Site Logo
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Shown on the User Login card and workspace sidebar.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={(e) => handleImagePick(e, "logo")}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition cursor-pointer"
                >
                  <Camera className="h-3.5 w-3.5" />
                  {appLogoUrl ? "Change Site Logo" : "Upload Site Logo"}
                </button>
                {appLogoUrl && (
                  <button
                    type="button"
                    onClick={() => setAppLogoUrl(undefined)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Restore Default
                  </button>
                )}
              </div>
            </div>

            {/* Favicon Image */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 flex flex-col justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="h-14 w-14 rounded-2xl bg-white ring-1 ring-slate-200 shadow-sm flex items-center justify-center shrink-0">
                  {appFaviconUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={appFaviconUrl}
                      alt="Favicon preview"
                      className="h-8 w-8 object-contain"
                    />
                  ) : (
                    <Globe className="h-7 w-7 text-indigo-600" />
                  )}
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">
                    Favicon Image
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Displayed on browser tabs and bookmarks (PNG, ICO, or SVG).
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={faviconInputRef}
                  type="file"
                  accept="image/png,image/x-icon,image/vnd.microsoft.icon,image/svg+xml,image/webp,image/jpeg,.ico"
                  onChange={(e) => handleImagePick(e, "favicon")}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => faviconInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition cursor-pointer"
                >
                  <Camera className="h-3.5 w-3.5" />
                  {appFaviconUrl ? "Change Favicon" : "Upload Favicon"}
                </button>
                {appFaviconUrl && (
                  <button
                    type="button"
                    onClick={() => setAppFaviconUrl(undefined)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Restore Default
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Email Authentication & Multi-Receivers */}
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <Mail className="h-5 w-5 text-indigo-600" />
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Auto-Email Authentication &amp; Receivers
                </h3>
                <p className="text-xs text-slate-500">
                  Configure Hostinger SMTP sender credentials and multiple alert
                  receiver email addresses.
                </p>
              </div>
            </div>
            {!loading && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                  (hasSmtpPassword && !clearSmtpPassword) ||
                  accessPassword.trim()
                    ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20"
                    : "bg-amber-50 text-amber-800 ring-amber-600/20"
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {(hasSmtpPassword && !clearSmtpPassword) ||
                accessPassword.trim()
                  ? "Password Configured"
                  : "Access Password Required"}
              </span>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="ms-smtp-host"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                SMTP Host
              </label>
              <input
                id="ms-smtp-host"
                type="text"
                value={smtpHost}
                onChange={(e) => setSmtpHost(e.target.value)}
                placeholder="smtp.hostinger.com"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="ms-smtp-port"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                SMTP Port
              </label>
              <select
                id="ms-smtp-port"
                value={smtpPort}
                onChange={(e) => setSmtpPort(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-mono focus:border-indigo-500 focus:outline-none"
              >
                <option value="465">465 (SSL — Hostinger Default)</option>
                <option value="587">587 (STARTTLS)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="ms-sender-email"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Sender Email *
              </label>
              <input
                id="ms-sender-email"
                type="email"
                required
                value={senderEmail}
                onChange={(e) => setSenderEmail(e.target.value)}
                placeholder="it@kamakhyasuperlite.com"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="ms-access-password"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Access Password
                </label>
                {hasSmtpPassword && !clearSmtpPassword && (
                  <button
                    type="button"
                    onClick={() => {
                      setClearSmtpPassword(true);
                      setAccessPassword("");
                    }}
                    className="text-[11px] font-medium text-rose-600 hover:underline cursor-pointer"
                  >
                    Clear saved password
                  </button>
                )}
              </div>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  id="ms-access-password"
                  type={showPassword ? "text" : "password"}
                  value={accessPassword}
                  onChange={(e) => {
                    setClearSmtpPassword(false);
                    setAccessPassword(e.target.value);
                  }}
                  placeholder={
                    hasSmtpPassword && !clearSmtpPassword
                      ? "Saved (leave blank to keep current)"
                      : "Enter sender email password"
                  }
                  className="w-full rounded-xl border border-slate-200 pl-10 pr-10 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Multiple Receiver Emails */}
          <div className="pt-2 border-t border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <label
                htmlFor="ms-add-receiver"
                className="block text-xs font-semibold text-slate-700"
              >
                Receiver Emails ({receiverEmails.length})
              </label>
              <span className="text-[11px] text-slate-400">
                Add one or multiple comma-separated emails
              </span>
            </div>

            <div className="flex gap-2">
              <input
                id="ms-add-receiver"
                type="text"
                value={newReceiverEmail}
                onChange={(e) => setNewReceiverEmail(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addReceiverEmails();
                  }
                }}
                placeholder="e.g. backoffice.superlite@gmail.com"
                className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={addReceiverEmails}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition cursor-pointer shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Email
              </button>
            </div>

            {receiverEmails.length > 0 ? (
              <div className="flex flex-wrap gap-2 pt-1">
                {receiverEmails.map((email) => (
                  <span
                    key={email}
                    className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 pl-3 pr-2 py-1 text-xs font-mono font-medium text-indigo-800 ring-1 ring-indigo-600/20"
                  >
                    {email}
                    <button
                      type="button"
                      onClick={() => removeReceiverEmail(email)}
                      aria-label={`Remove ${email}`}
                      className="rounded-full p-0.5 text-indigo-500 hover:bg-indigo-100 hover:text-indigo-800 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-amber-700 bg-amber-50 rounded-xl px-3 py-2 ring-1 ring-amber-200">
                No receiver emails added yet. Add at least one email address to
                receive asset alerts.
              </p>
            )}
          </div>

          {/* Toggle + Actions */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100">
            <label className="inline-flex items-center gap-2.5 text-sm font-medium text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={emailAlertsEnabled}
                onChange={(e) => setEmailAlertsEnabled(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Enable automatic asset alert emails
            </label>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={testingEmail}
                onClick={handleSendTestEmail}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-60 transition cursor-pointer"
              >
                <Send className="h-4 w-4" />
                {testingEmail ? "Testing..." : "Send Test Email"}
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 transition cursor-pointer"
              >
                <Save className="h-4 w-4" />
                {saving ? "Saving..." : "Save Master Settings"}
              </button>
            </div>
          </div>
        </div>
      </form>
    </AppShell>
  );
}
