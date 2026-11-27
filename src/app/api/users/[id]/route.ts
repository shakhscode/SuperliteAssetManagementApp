import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { ensureDatabaseReady } from "@/lib/db";
import {
  ensureJobDesignationMaster,
  insertActivity,
  loadFullStoreData,
} from "@/lib/store-queries";
import { UserProfile } from "@/types/management";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await params;
    const updates = (await request.json()) as Partial<UserProfile>;
    const pool = await ensureDatabaseReady();
    const current = await loadFullStoreData(pool);
    const existing = current.users.find((u) => u.id === id);

    if (!existing) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const nextUser: UserProfile = {
      ...existing,
      ...updates,
      jobTitle: (updates.jobTitle ?? existing.jobTitle).trim(),
      status:
        (updates.status ?? existing.status) === "Closed" ? "Closed" : "Active",
    };

    await pool.query(
      `UPDATE users
       SET full_name = ?, email = ?, phone = ?, company = ?, job_title = ?, department = ?, location = ?, role_id = ?, status = ?, avatar_color = ?, avatar_url = ?, bio = ?
       WHERE id = ?`,
      [
        nextUser.fullName.trim(),
        (nextUser.email ?? "").trim(),
        nextUser.phone.trim(),
        nextUser.company,
        nextUser.jobTitle,
        nextUser.department,
        nextUser.location,
        nextUser.roleId,
        nextUser.status,
        nextUser.avatarColor || "#4F46E5",
        nextUser.avatarUrl ?? null,
        nextUser.bio ?? "",
        id,
      ]
    );

    if (nextUser.jobTitle) {
      await ensureJobDesignationMaster(pool, nextUser.jobTitle);
    }

    const roleName =
      current.roles.find((r) => r.id === nextUser.roleId)?.name ?? "Role";
    await insertActivity(
      pool,
      current.adminProfile.fullName,
      "Edited User Profile",
      nextUser.fullName,
      "user",
      `Updated profile • Role: ${roleName} • Status: ${nextUser.status}`
    );

    const store = await loadFullStoreData(pool);
    return NextResponse.json({ ok: true, store });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update user.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await params;
    const pool = await ensureDatabaseReady();
    const current = await loadFullStoreData(pool);
    const target = current.users.find((u) => u.id === id);

    if (!target) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query("DELETE FROM users WHERE id = ?", [id]);
      await conn.query(
        `UPDATE assets
         SET assigned_user_id = NULL,
             status = CASE WHEN status = 'Assigned' THEN 'Available' ELSE status END,
             updated_at = ?
         WHERE assigned_user_id = ?`,
        [new Date().toISOString().slice(0, 10), id]
      );
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }

    await insertActivity(
      pool,
      current.adminProfile.fullName,
      "Removed User",
      target.fullName,
      "user",
      "Removed user from directory and unassigned linked assets."
    );

    const store = await loadFullStoreData(pool);
    return NextResponse.json({ ok: true, store });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to delete user.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
