import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import mysql from "mysql2/promise";
import { ensureDatabaseReady, isDatabaseConfigured } from "@/lib/db";
import { attachSessionCookie, signSessionToken } from "@/lib/auth";
import { insertActivity, loadFullStoreData } from "@/lib/store-queries";

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "MySQL database is not configured yet. Add DATABASE_URL or DB_HOST/DB_USER/DB_PASSWORD/DB_NAME in environment variables.",
      },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
    };
    const email = (body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const pool = await ensureDatabaseReady();
    const [rows] = await pool.query<mysql.RowDataPacket[]>(
      "SELECT * FROM admin_profiles WHERE LOWER(email) = ? LIMIT 1",
      [email]
    );

    const admin = rows[0];
    if (!admin) {
      return NextResponse.json(
        { error: "Invalid administrator email or password." },
        { status: 401 }
      );
    }

    const valid = await bcrypt.compare(password, String(admin.password_hash));
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid administrator email or password." },
        { status: 401 }
      );
    }

    const signedInAt = new Date().toISOString();
    await pool.query(
      "UPDATE admin_profiles SET last_login_at = ? WHERE id = ?",
      [signedInAt, admin.id]
    );
    await insertActivity(
      pool,
      String(admin.full_name),
      "Admin Login",
      "Superlite Assets Tracking",
      "auth",
      `Signed in as ${admin.email}`
    );

    const token = await signSessionToken({
      adminId: String(admin.id),
      email: String(admin.email),
      signedInAt,
    });

    const store = await loadFullStoreData(pool);
    const response = NextResponse.json({
      ok: true,
      session: {
        isAuthenticated: true,
        email: String(admin.email),
        accountType: "admin" as const,
        signedInAt,
      },
      store,
    });
    attachSessionCookie(response, token, request);
    return response;
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Authentication error.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
