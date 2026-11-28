"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertCircle,
  Calculator,
  CheckCircle2,
  ChevronRight,
  Database,
  Info,
  LogOut,
  Menu,
  PackageSearch,
  SlidersHorizontal,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { AppLogo } from "@/components/AppLogo";
import { InitialsAvatar } from "@/components/RoleBadge";
import { useAppStore } from "@/context/AppStoreContext";
import {
  canAccessAssets,
  canAccessUsersSection,
  hasPermission,
} from "@/lib/permissions";

interface AppShellProps {
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function AppShell({ title, subtitle, actions, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { hydrated, session, store, logout, toasts, dismissToast } =
    useAppStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (hydrated && !session?.isAuthenticated) {
      router.replace("/");
    }
  }, [hydrated, session, router]);

  if (!hydrated || !session?.isAuthenticated) {
    return (
      <div className="flex-1 flex items-center justify-center bg-slate-50">
        <div className="flex items-center gap-3 rounded-xl bg-white px-5 py-3.5 shadow-sm ring-1 ring-slate-200">
          <div className="h-4 w-4 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
          <span className="text-sm font-medium text-slate-600">
            Verifying workspace session...
          </span>
        </div>
      </div>
    );
  }

  const navItems = [
    {
      href: "/dashboard/blocks-calculator",
      label: "Blocks Calculator",
      icon: Calculator,
      description: "Room, wall & floor area",
      visible: true,
    },
    {
      href: "/dashboard/assets",
      label: "Assets & Tracking",
      icon: PackageSearch,
      description: "Inventory & assignments",
      visible: canAccessAssets(session),
    },
    {
      href: "/dashboard/users",
      label: "Users & Roles",
      icon: Users,
      description: "Directory, profiles & RBAC",
      visible: canAccessUsersSection(session),
    },
    {
      href: "/dashboard/masters",
      label: "Master Data",
      icon: Database,
      description: "Departments, types & titles",
      visible: hasPermission(session, "masters.manage"),
    },
    {
      href: "/dashboard/master-settings",
      label: "Master Settings",
      icon: SlidersHorizontal,
      description: "Site logo, favicon & SMTP",
      visible: session.accountType === "admin",
    },
    {
      href: "/dashboard/admin-profile",
      label: "Admin Profile",
      icon: UserCog,
      description: "Account & security settings",
      visible:
        session.accountType === "admin" ||
        hasPermission(session, "admin.profile"),
    },
  ].filter((item) => item.visible);

  const currentUser =
    session.accountType === "user" && session.userId
      ? store.users.find((u) => u.id === session.userId)
      : undefined;

  const handleLogout = () => {
    logout();
    router.push("/");
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-slate-950 text-slate-200">
      {/* Brand */}
      <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
        <Link
          href="/dashboard/blocks-calculator"
          className="flex items-center gap-3"
        >
          <AppLogo size="sm" />
          <div>
            <span className="block text-sm font-semibold text-white tracking-tight leading-snug">
              Superlite Workspace
            </span>
            <span className="block text-[10px] font-medium text-indigo-300 leading-tight mt-0.5">
              Single Dashboard For All
            </span>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation (Blocks Calculator at Top, filtered by Role Permissions) */}
      <nav className="flex-1 space-y-1.5 px-3 py-5 overflow-y-auto">
        <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Workspace
        </div>
        {navItems.map((item) => {
          const active = pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`group flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                active
                  ? "bg-indigo-600 text-white shadow-sm shadow-indigo-600/30"
                  : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`h-4 w-4 ${
                    active
                      ? "text-white"
                      : "text-slate-400 group-hover:text-indigo-300"
                  }`}
                />
                <div>
                  <span className="block leading-tight">{item.label}</span>
                  <span
                    className={`block text-[11px] font-normal ${
                      active ? "text-indigo-100" : "text-slate-500"
                    }`}
                  >
                    {item.description}
                  </span>
                </div>
              </div>
              {active && <ChevronRight className="h-4 w-4 opacity-80" />}
            </Link>
          );
        })}
      </nav>

      {/* Active Account Card & Sign Out */}
      <div className="border-t border-white/10 p-4 space-y-3">
        {session.accountType === "admin" ? (
          <Link
            href="/dashboard/admin-profile"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-3 rounded-xl bg-white/[0.05] p-3 hover:bg-white/[0.09] transition ring-1 ring-white/10"
          >
            <InitialsAvatar
              name={store.adminProfile.fullName}
              color={store.adminProfile.avatarColor}
              avatarUrl={store.adminProfile.avatarUrl}
              size="sm"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">
                {store.adminProfile.fullName}
              </p>
              <p className="truncate text-[11px] text-slate-400">
                {store.adminProfile.email}
              </p>
            </div>
            <span className="inline-flex items-center rounded-md bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-300 ring-1 ring-indigo-400/30">
              Admin
            </span>
          </Link>
        ) : (
          <div className="flex items-center gap-3 rounded-xl bg-white/[0.05] p-3 ring-1 ring-white/10">
            <InitialsAvatar
              name={currentUser?.fullName ?? session.displayName}
              color={currentUser?.avatarColor ?? "#4F46E5"}
              avatarUrl={currentUser?.avatarUrl}
              size="sm"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">
                {currentUser?.fullName ?? session.displayName}
              </p>
              <p className="truncate text-[11px] text-slate-400">
                {currentUser?.phone ?? session.phone ?? session.roleName}
              </p>
            </div>
            <span className="inline-flex items-center rounded-md bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-300 ring-1 ring-indigo-400/30 max-w-[88px] truncate">
              {session.roleName}
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-rose-500/10 hover:border-rose-500/30 hover:text-rose-300 transition cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex-1 flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-68 lg:shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-lg sm:text-xl font-semibold tracking-tight text-slate-900">
                  {title}
                </h1>
                <p className="truncate text-xs sm:text-sm text-slate-500">
                  {subtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {actions}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="pointer-events-auto flex items-start gap-3 rounded-xl bg-slate-900 px-4 py-3 text-white shadow-xl ring-1 ring-white/10"
            >
              {toast.variant === "error" ? (
                <AlertCircle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
              ) : toast.variant === "info" ? (
                <Info className="h-5 w-5 text-sky-400 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">{toast.title}</p>
                {toast.description && (
                  <p className="text-xs text-slate-300 mt-0.5">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="text-slate-400 hover:text-white cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
