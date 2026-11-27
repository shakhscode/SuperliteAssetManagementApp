"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  Box,
  CheckCircle2,
  DollarSign,
  Package,
  ShieldCheck,
  UserCog,
  UserPlus,
  Users,
  Wrench,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  AssetStatusBadge,
  InitialsAvatar,
  RoleBadge,
} from "@/components/RoleBadge";
import { useAppStore } from "@/context/AppStoreContext";

export default function DashboardPage() {
  const { store } = useAppStore();

  const metrics = useMemo(() => {
    const totalAssets = store.assets.length;
    const assigned = store.assets.filter((a) => a.status === "Assigned").length;
    const available = store.assets.filter(
      (a) => a.status === "Available"
    ).length;
    const maintenance = store.assets.filter(
      (a) => a.status === "In Maintenance"
    ).length;
    const retired = store.assets.filter((a) => a.status === "Retired").length;
    const totalValue = store.assets.reduce(
      (sum, a) => sum + (a.purchaseValue || 0),
      0
    );
    const utilization =
      totalAssets > 0 ? Math.round((assigned / totalAssets) * 100) : 0;

    return {
      totalAssets,
      assigned,
      available,
      maintenance,
      retired,
      totalValue,
      utilization,
    };
  }, [store.assets]);

  const categoryBreakdown = useMemo(() => {
    const counts = new Map<string, { count: number; value: number }>();
    store.assets.forEach((asset) => {
      const current = counts.get(asset.category) ?? { count: 0, value: 0 };
      counts.set(asset.category, {
        count: current.count + 1,
        value: current.value + asset.purchaseValue,
      });
    });
    return Array.from(counts.entries()).sort((a, b) => b[1].count - a[1].count);
  }, [store.assets]);

  const userMap = useMemo(() => {
    const map = new Map(store.users.map((u) => [u.id, u]));
    return map;
  }, [store.users]);

  const roleMap = useMemo(() => {
    const map = new Map(store.roles.map((r) => [r.id, r]));
    return map;
  }, [store.roles]);

  return (
    <AppShell
      title="Asset Management Dashboard"
      subtitle={`Welcome back, ${store.adminProfile.fullName}. Monitor inventory custody, team roles, and tracking activity.`}
      actions={
        <div className="flex items-center gap-2">
          <Link
            href="/dashboard/users"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition"
          >
            <UserPlus className="h-4 w-4" />
            Users &amp; Roles
          </Link>
        </div>
      }
    >
      {/* Executive KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Total Tracked Assets
            </span>
            <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
              <Box className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-semibold text-slate-900 tabular-nums">
            {metrics.totalAssets}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            <span className="font-semibold text-indigo-600">
              {metrics.assigned} assigned
            </span>{" "}
            • {metrics.available} available
          </p>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Asset Portfolio Value
            </span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <DollarSign className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-semibold text-slate-900 tabular-nums">
            ${metrics.totalValue.toLocaleString()}
          </p>
          <p className="mt-1.5 text-xs text-emerald-600 font-medium">
            {metrics.utilization}% active deployment rate
          </p>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Users &amp; Access Roles
            </span>
            <div className="rounded-lg bg-sky-50 p-2 text-sky-600">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-semibold text-slate-900 tabular-nums">
            {store.users.length}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Governed across{" "}
            <span className="font-semibold text-slate-800">
              {store.roles.length} roles
            </span>
          </p>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Maintenance &amp; Alerts
            </span>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <Wrench className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-semibold text-slate-900 tabular-nums">
            {metrics.maintenance}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {metrics.retired} retired in archive
          </p>
        </div>
      </div>

      {/* Quick Management Shortcuts */}
      <div className="grid md:grid-cols-3 gap-4 mb-6">
        <Link
          href="/dashboard/admin-profile"
          className="group rounded-2xl bg-white p-5 border border-slate-200/80 hover:border-indigo-300 hover:shadow-md transition flex items-center justify-between"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <UserCog className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Edit Admin Profile
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Update {store.adminProfile.fullName}&apos;s account &amp;
                password
              </p>
            </div>
          </div>
          <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-indigo-600 transition" />
        </Link>

        <Link
          href="/dashboard/users"
          className="group rounded-2xl bg-white p-5 border border-slate-200/80 hover:border-indigo-300 hover:shadow-md transition flex items-center justify-between"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Users, Profiles &amp; Roles
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Edit user profiles or add new users with roles
              </p>
            </div>
          </div>
          <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-emerald-600 transition" />
        </Link>

        <Link
          href="/dashboard/assets"
          className="group rounded-2xl bg-white p-5 border border-slate-200/80 hover:border-indigo-300 hover:shadow-md transition flex items-center justify-between"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <Package className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Asset Inventory &amp; Tracking
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Check-in/out hardware &amp; track custody
              </p>
            </div>
          </div>
          <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-sky-600 transition" />
        </Link>
      </div>

      {/* Main Analytics & Activity Split */}
      <div className="grid lg:grid-cols-12 gap-6 mb-6">
        {/* Category Distribution */}
        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200/80 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Asset Distribution by Category
              </h2>
              <p className="text-xs text-slate-500">
                Live inventory allocation and valuation across asset classes
              </p>
            </div>
            <Link
              href="/dashboard/assets"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View all assets →
            </Link>
          </div>

          <div className="space-y-4">
            {categoryBreakdown.map(([category, info]) => {
              const pct =
                metrics.totalAssets > 0
                  ? Math.round((info.count / metrics.totalAssets) * 100)
                  : 0;
              return (
                <div key={category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">
                      {category}
                    </span>
                    <span className="text-slate-500 tabular-nums">
                      {info.count} units • ${info.value.toLocaleString()} ({pct}
                      %)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                      style={{ width: `${Math.max(pct, 6)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Tracking Activity */}
        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/80 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-indigo-600" />
              <h2 className="text-base font-semibold text-slate-900">
                Recent Audit Trail
              </h2>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
              <CheckCircle2 className="h-3 w-3" />
              Live
            </span>
          </div>

          <div className="space-y-4 max-h-72 overflow-y-auto pr-1">
            {store.activities.slice(0, 6).map((act) => (
              <div
                key={act.id}
                className="relative pl-4 border-l-2 border-slate-200 pb-1"
              >
                <span className="absolute -left-[5px] top-1.5 h-2 w-2 rounded-full bg-indigo-600" />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900">
                    {act.action}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {act.timestamp}
                  </span>
                </div>
                <p className="text-xs font-medium text-indigo-600 mt-0.5">
                  {act.targetName}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">{act.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Split: Recent Tracked Assets & Team Roles Snapshot */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <h2 className="text-base font-semibold text-slate-900">
              Tracked Asset Registry
            </h2>
            <Link
              href="/dashboard/assets"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Manage inventory →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 pl-6 pr-3">Asset</th>
                  <th className="py-3 px-3">Custodian</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 pl-3 pr-6 text-right">Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {store.assets.slice(0, 5).map((asset) => {
                  const owner = asset.assignedUserId
                    ? userMap.get(asset.assignedUserId)
                    : null;
                  return (
                    <tr key={asset.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 pl-6 pr-3">
                        <p className="font-semibold text-slate-900">
                          {asset.name}
                        </p>
                        <p className="text-xs font-mono text-slate-400">
                          {asset.assetTag} • {asset.location}
                        </p>
                      </td>
                      <td className="py-3.5 px-3 text-slate-700">
                        {owner ? owner.fullName : "Unassigned"}
                      </td>
                      <td className="py-3.5 px-3">
                        <AssetStatusBadge status={asset.status} />
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right font-mono font-medium text-slate-900">
                        ${asset.purchaseValue.toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <h2 className="text-base font-semibold text-slate-900">
              Directory &amp; Roles Snapshot
            </h2>
            <Link
              href="/dashboard/users"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Manage users →
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {store.users.slice(0, 5).map((user) => (
              <div
                key={user.id}
                className="flex items-center justify-between gap-3 px-6 py-3.5 hover:bg-slate-50/70"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <InitialsAvatar
                    name={user.fullName}
                    color={user.avatarColor}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {user.fullName}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {user.department}
                    </p>
                  </div>
                </div>
                <RoleBadge role={roleMap.get(user.roleId)} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
