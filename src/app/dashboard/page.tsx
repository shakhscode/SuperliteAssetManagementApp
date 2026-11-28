"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/context/AppStoreContext";

export default function DashboardRedirectPage() {
  const router = useRouter();
  const { hydrated, session } = useAppStore();

  useEffect(() => {
    if (!hydrated) return;
    router.replace(
      session?.isAuthenticated ? "/dashboard/blocks-calculator" : "/"
    );
  }, [hydrated, session, router]);

  return null;
}
