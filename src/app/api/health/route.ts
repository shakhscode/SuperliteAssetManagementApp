import { NextResponse } from "next/server";
import { ensureDatabaseReady, isDatabaseConfigured } from "@/lib/db";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        configured: false,
        error:
          "Database environment variables (DATABASE_URL or DB_HOST/DB_USER/DB_NAME) are not set.",
      },
      { status: 503 }
    );
  }

  try {
    const pool = await ensureDatabaseReady();
    await pool.query("SELECT 1");
    return NextResponse.json({ ok: true, configured: true, db: "mysql" });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Database connection failed.";
    return NextResponse.json(
      { ok: false, configured: true, error: message },
      { status: 500 }
    );
  }
}
