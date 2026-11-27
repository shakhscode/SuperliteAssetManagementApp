import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { ensureDatabaseReady } from "@/lib/db";
import { insertActivity, loadFullStoreData } from "@/lib/store-queries";
import { RoleDefinition } from "@/types/management";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await params;
    const updates = (await request.json()) as Partial<RoleDefinition>;
    const pool = await ensureDatabaseReady();
    const current = await loadFullStoreData(pool);
    const existing = current.roles.find((r) => r.id === id);

    if (!existing) {
      return NextResponse.json({ error: "Role not found." }, { status: 404 });
    }

    const nextRole: RoleDefinition = { ...existing, ...updates };
    await pool.query(
      `UPDATE roles SET name = ?, description = ?, color = ?, permissions = ? WHERE id = ?`,
      [
        nextRole.name.trim(),
        nextRole.description ?? "",
        nextRole.color,
        JSON.stringify(nextRole.permissions ?? []),
        id,
      ]
    );

    await insertActivity(
      pool,
      current.adminProfile.fullName,
      "Updated Role Permissions",
      nextRole.name,
      "role",
      `Role now has ${nextRole.permissions.length} enabled permissions.`
    );

    const store = await loadFullStoreData(pool);
    return NextResponse.json({ ok: true, store });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update role.";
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
    const role = current.roles.find((r) => r.id === id);

    if (!role) {
      return NextResponse.json({ error: "Role not found." }, { status: 404 });
    }
    if (role.isSystem) {
      return NextResponse.json(
        { error: "Built-in system roles cannot be deleted." },
        { status: 400 }
      );
    }
    if (current.users.some((u) => u.roleId === id)) {
      return NextResponse.json(
        { error: "Reassign users holding this role before deleting it." },
        { status: 400 }
      );
    }

    await pool.query("DELETE FROM roles WHERE id = ?", [id]);
    const store = await loadFullStoreData(pool);
    return NextResponse.json({ ok: true, store });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to delete role.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
