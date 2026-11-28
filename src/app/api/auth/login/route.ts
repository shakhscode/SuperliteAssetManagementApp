import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import mysql from "mysql2/promise";
import { ensureDatabaseReady, isDatabaseConfigured } from "@/lib/db";
import {
  attachSessionCookie,
  resolveAuthSession,
  signSessionToken,
} from "@/lib/auth";
import { normalizeName, phonesMatch } from "@/lib/permissions";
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
      mode?: "user" | "admin";
      username?: string;
      whatsapp?: string;
      email?: string;
      password?: string;
    };

    const mode: "user" | "admin" =
      body.mode === "admin" || (!body.username && Boolean(body.email))
        ? "admin"
        : "user";

    const pool = await ensureDatabaseReady();
    const signedInAt = new Date().toISOString();

    if (mode === "user") {
      const username = (body.username ?? "").trim();
      const whatsapp = (body.whatsapp ?? "").trim();

      if (!username || !whatsapp) {
        return NextResponse.json(
          { error: "User Name and WhatsApp Number are required." },
          { status: 400 }
        );
      }

      const targetName = normalizeName(username);
      const targetCode = username.toLowerCase();

      const [userRows] = await pool.query<mysql.RowDataPacket[]>(
        "SELECT id, employee_id, full_name, email, phone, status FROM users"
      );

      const matched = userRows.find((u) => {
        const nameMatch =
          normalizeName(String(u.full_name ?? "")) === targetName ||
          String(u.employee_id ?? "").trim().toLowerCase() === targetCode;
        return nameMatch && phonesMatch(String(u.phone ?? ""), whatsapp);
      });

      if (!matched) {
        return NextResponse.json(
          { error: "Invalid user name or WhatsApp number." },
          { status: 401 }
        );
      }

      if (matched.status === "Closed") {
        return NextResponse.json(
          {
            error:
              "This user account is closed. Please contact your administrator.",
          },
          { status: 403 }
        );
      }

      await pool.query("UPDATE users SET last_active = ? WHERE id = ?", [
        "Active now",
        matched.id,
      ]);

      await insertActivity(
        pool,
        String(matched.full_name),
        "User Login",
        "Superlite Workspace",
        "auth",
        `Signed in via WhatsApp (${matched.phone})`
      );

      const tokenPayload = {
        accountType: "user" as const,
        adminId: String(matched.id),
        userId: String(matched.id),
        email: String(matched.email || matched.phone || ""),
        signedInAt,
      };
      const token = await signSessionToken(tokenPayload);
      const authSession = await resolveAuthSession(tokenPayload, pool);
      const store = await loadFullStoreData(pool);

      const response = NextResponse.json({
        ok: true,
        session: authSession,
        store,
      });
      attachSessionCookie(response, token, request);
      return response;
    }

    // Administrator login (email + password)
    const email = (body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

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

    await pool.query(
      "UPDATE admin_profiles SET last_login_at = ? WHERE id = ?",
      [signedInAt, admin.id]
    );
    await insertActivity(
      pool,
      String(admin.full_name),
      "Admin Login",
      "Superlite Workspace",
      "auth",
      `Signed in as ${admin.email}`
    );

    const tokenPayload = {
      accountType: "admin" as const,
      adminId: String(admin.id),
      email: String(admin.email),
      signedInAt,
    };
    const token = await signSessionToken(tokenPayload);
    const authSession = await resolveAuthSession(tokenPayload, pool);
    const store = await loadFullStoreData(pool);

    const response = NextResponse.json({
      ok: true,
      session: authSession,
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
