import { NextResponse } from "next/server";
import { getSessionFromCookies } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/db";
import { getPublicBranding, loadFullStoreData } from "@/lib/store-queries";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({
      authenticated: false,
      dbConfigured: false,
      appLogoUrl: undefined,
    });
  }

  try {
    const session = await getSessionFromCookies();
    if (!session) {
      const branding = await getPublicBranding();
      return NextResponse.json({
        authenticated: false,
        dbConfigured: true,
        appLogoUrl: branding.appLogoUrl,
      });
    }

    const store = await loadFullStoreData();
    return NextResponse.json({
      authenticated: true,
      dbConfigured: true,
      session: {
        isAuthenticated: true,
        email: session.email,
        accountType: "admin" as const,
        signedInAt: session.signedInAt,
      },
      store,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Bootstrap failed.";
    return NextResponse.json(
      { authenticated: false, dbConfigured: true, error: message },
      { status: 500 }
    );
  }
}
