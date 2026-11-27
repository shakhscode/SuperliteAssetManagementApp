"use client";

import React from "react";
import { Box } from "lucide-react";
import { useAppStore } from "@/context/AppStoreContext";

export function AppLogo({
  size = "md",
}: {
  size?: "sm" | "md" | "lg";
}) {
  const { store } = useAppStore();
  const logoUrl = store.masters.appLogoUrl;

  const boxSizes = {
    sm: "h-9 w-9 rounded-xl",
    md: "h-12 w-12 rounded-2xl",
    lg: "h-14 w-14 rounded-2xl",
  }[size];

  const iconSizes = {
    sm: "h-5 w-5",
    md: "h-6 w-6",
    lg: "h-7 w-7",
  }[size];

  if (logoUrl) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={logoUrl}
        alt="Superlite Assets Tracking logo"
        className={`${boxSizes} shrink-0 object-contain bg-white p-1 shadow-sm ring-1 ring-slate-200/80`}
      />
    );
  }

  return (
    <div
      className={`${boxSizes} shrink-0 flex items-center justify-center bg-indigo-600 text-white shadow-md shadow-indigo-600/20`}
    >
      <Box className={iconSizes} />
    </div>
  );
}
