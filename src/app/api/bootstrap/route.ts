import { NextResponse } from "next/server";
import {
  clearSessionCookie,
  getSessionFromCookies,
  resolveAuthSession,
} from "@/lib/auth";
import { ensureDatabaseReady, isDatabaseConfigured } from "@/lib/db";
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
    const tokenSession = await getSessionFromCookies();
    if (!tokenSession) {
      const branding = await getPublicBranding();
      return NextResponse.json({
        authenticated: false,
        dbConfigured: true,
        appLogoUrl: branding.appLogoUrl,
        appFaviconUrl: branding.appFaviconUrl,
      });
    }

    const pool = await ensureDatabaseReady();
    const authSession = await resolveAuthSession(tokenSession, pool);
    if (!authSession) {
      const branding = await getPublicBranding();
      const res = NextResponse.json({
        authenticated: false,
        dbConfigured: true,
        appLogoUrl: branding.appLogoUrl,
        appFaviconUrl: branding.appFaviconUrl,
      });
      clearSessionCookie(res);
      return res;
    }

    const store = await loadFullStoreData(pool);
    return NextResponse.json({
      authenticated: true,
      dbConfigured: true,
      session: authSession,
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
