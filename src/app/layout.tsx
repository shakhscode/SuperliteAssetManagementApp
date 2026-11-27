import type { Metadata } from "next";
import "./globals.css";
import { AppStoreProvider } from "@/context/AppStoreContext";

export const metadata: Metadata = {
  title:
    "Superlite Assets Tracking — Keep Tracks of Every Asset Seamlessly.",
  description:
    "Keep Tracks of Every Asset Seamlessly. Admin-first asset tracking, user directory, and role-based access control.",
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
