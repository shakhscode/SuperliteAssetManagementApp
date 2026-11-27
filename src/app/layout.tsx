import type { Metadata } from "next";
import "./globals.css";
import { AppStoreProvider } from "@/context/AppStoreContext";

export const metadata: Metadata = {
  title: "Superlite — Enterprise Asset Management & Tracking",
  description:
    "Admin-first asset tracking, lifecycle management, user directory, and role-based access control platform.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
        <AppStoreProvider>{children}</AppStoreProvider>
      </body>
    </html>
  );
}
