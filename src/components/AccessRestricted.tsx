"use client";

import React from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export function AccessRestricted({
  section,
  roleName,
}: {
  section: string;
  roleName?: string;
}) {
  return (
    <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs p-8 text-center max-w-lg mx-auto my-8">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
        <ShieldAlert className="h-6 w-6" />
      </div>
      <h2 className="text-base font-semibold text-slate-900">
        Access Restricted
      </h2>
      <p className="mt-1.5 text-sm text-slate-500">
        Your assigned role{" "}
        {roleName ? (
          <span className="font-semibold text-slate-700">({roleName})</span>
        ) : null}{" "}
        does not currently have permission to access{" "}
        <span className="font-medium text-slate-700">{section}</span>. Contact
        your administrator if you need access.
      </p>
      <Link
        href="/dashboard/blocks-calculator"
        className="mt-5 inline-flex items-center justify-center rounded-xl bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 transition"
      >
        Go to Blocks Calculator
      </Link>
    </div>
  );
}
