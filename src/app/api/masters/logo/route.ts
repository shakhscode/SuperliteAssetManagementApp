import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { ensureDatabaseReady } from "@/lib/db";
import { insertActivity, loadFullStoreData } from "@/lib/store-queries";

export async function PUT(request: Request) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as { logoUrl?: string | null };
    const logoUrl = body.logoUrl ?? null;
    const pool = await ensureDatabaseReady();
    const current = await loadFullStoreData(pool);

    if (logoUrl) {
      await pool.query(
        `INSERT INTO app_settings (setting_key, setting_value)
         VALUES ('app_logo_url', ?)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
        [logoUrl]
      );
    } else {
      await pool.query(
        "DELETE FROM app_settings WHERE setting_key = 'app_logo_url'"
      );
    }

    await insertActivity(
      pool,
      current.adminProfile.fullName,
      logoUrl ? "Updated App Logo" : "Restored Default Logo",
      "Superlite Assets Tracking",
      "profile",
      logoUrl
        ? "Uploaded custom application logo in Master Data."
        : "Restored default application icon."
    );

    const store = await loadFullStoreData(pool);
    return NextResponse.json({ ok: true, store });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update app logo.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
