"use client";

import { AssetStatus, RoleDefinition, UserStatus } from "@/types/management";

const ROLE_COLOR_CLASSES: Record<RoleDefinition["color"], string> = {
  indigo: "bg-indigo-50 text-indigo-700 ring-indigo-600/20",
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  sky: "bg-sky-50 text-sky-700 ring-sky-600/20",
  amber: "bg-amber-50 text-amber-800 ring-amber-600/20",
  rose: "bg-rose-50 text-rose-700 ring-rose-600/20",
  slate: "bg-slate-100 text-slate-700 ring-slate-500/20",
};

export function RoleBadge({ role }: { role?: RoleDefinition }) {
  if (!role) {
    return (
      <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-500/20">
        Unassigned
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${ROLE_COLOR_CLASSES[role.color]}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      {role.name}
    </span>
  );
}

export function UserStatusBadge({ status }: { status: UserStatus }) {
  const styles: Record<UserStatus, string> = {
    Active: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    Closed: "bg-slate-100 text-slate-600 ring-slate-500/20",
  };
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${styles[status]}`}
    >
      {status}
    </span>
  );
}

export function AssetStatusBadge({ status }: { status: AssetStatus }) {
  const styles: Record<string, string> = {
    Assigned: "bg-indigo-50 text-indigo-700 ring-indigo-600/20",
    Available: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    "In Maintenance": "bg-amber-50 text-amber-800 ring-amber-600/20",
    Retired: "bg-slate-100 text-slate-600 ring-slate-500/20",
  };
  const badgeStyle =
    styles[status] ?? "bg-sky-50 text-sky-700 ring-sky-600/20";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${badgeStyle}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

export function InitialsAvatar({
  name,
  color,
  avatarUrl,
  size = "md",
}: {
  name: string;
  color: string;
  avatarUrl?: string;
  size?: "sm" | "md" | "lg";
}) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  const sizeClasses = {
    sm: "h-8 w-8 text-xs",
    md: "h-10 w-10 text-sm",
    lg: "h-16 w-16 text-lg",
  }[size];

  if (avatarUrl) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={avatarUrl}
        alt={name}
        className={`${sizeClasses} shrink-0 rounded-full object-cover shadow-sm ring-2 ring-white`}
      />
    );
  }

  return (
    <div
      className={`${sizeClasses} shrink-0 rounded-full flex items-center justify-center font-semibold text-white shadow-sm ring-2 ring-white`}
      style={{ backgroundColor: color || "#4F46E5" }}
      aria-hidden="true"
    >
      {initials || "AD"}
    </div>
  );
}
