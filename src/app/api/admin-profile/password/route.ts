import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import mysql from "mysql2/promise";
import { requireAdminSession } from "@/lib/auth";
import { ensureDatabaseReady } from "@/lib/db";
import { insertActivity } from "@/lib/store-queries";

export async function PUT(request: Request) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      currentPassword?: string;
      newPassword?: string;
    };

    const currentPassword = body.currentPassword ?? "";
    const newPassword = body.newPassword ?? "";

    if (!currentPassword || newPassword.length < 6) {
      return NextResponse.json(
        {
          error:
            "Current password is required and new password must be at least 6 characters.",
        },
        { status: 400 }
      );
    }

    const pool = await ensureDatabaseReady();
    const [rows] = await pool.query<mysql.RowDataPacket[]>(
      "SELECT id, full_name, email, password_hash FROM admin_profiles WHERE id = ? LIMIT 1",
      [auth.tokenSession.adminId]
    );
    const admin = rows[0];
    if (!admin) {
      return NextResponse.json(
        { error: "Administrator record not found." },
        { status: 404 }
      );
    }

    const matches = await bcrypt.compare(
      currentPassword,
      String(admin.password_hash)
    );
    if (!matches) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 400 }
      );
    }

    const nextHash = await bcrypt.hash(newPassword, 10);
    await pool.query(
      "UPDATE admin_profiles SET password_hash = ? WHERE id = ?",
      [nextHash, admin.id]
    );
    await insertActivity(
      pool,
      String(admin.full_name),
      "Updated Admin Password",
      String(admin.email),
      "profile",
      "Changed administrator login password."
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update password.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
