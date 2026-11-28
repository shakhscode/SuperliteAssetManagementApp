import type { Metadata } from "next";
import "./globals.css";
import { AppStoreProvider } from "@/context/AppStoreContext";

export const metadata: Metadata = {
  title: "Superlite Workspace — Single Dashboard For All",
  description:
    "Single Dashboard For All. Role-based workspace for Blocks Calculator, asset tracking, user directory, and master data.",
  icons: {
    icon: "/api/branding/favicon",
    shortcut: "/api/branding/favicon",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
        <AppStoreProvider>
          <div className="flex-1 flex flex-col">{children}</div>
          <footer className="border-t border-slate-200/80 bg-white/90 py-3 px-4 text-center text-xs text-slate-500">
            Designed by{" "}
            <span className="font-semibold text-slate-700">IT Executive</span>
          </footer>
        </AppStoreProvider>
      </body>
    </html>
  );
}
