import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { ensureDatabaseReady } from "@/lib/db";
import { insertActivity, loadFullStoreData } from "@/lib/store-queries";
import { RoleDefinition } from "@/types/management";

export async function POST(request: Request) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const input = (await request.json()) as Omit<RoleDefinition, "id">;
    if (!input.name?.trim()) {
      return NextResponse.json(
        { error: "Role name is required." },
        { status: 400 }
      );
    }

    const pool = await ensureDatabaseReady();
    const current = await loadFullStoreData(pool);
    const id = `role-${Date.now().toString().slice(-6)}`;

    await pool.query(
      `INSERT INTO roles (id, name, description, color, is_system, permissions)
       VALUES (?, ?, ?, ?, 0, ?)`,
      [
        id,
        input.name.trim(),
        input.description ?? "",
        input.color ?? "indigo",
        JSON.stringify(input.permissions ?? []),
      ]
    );

    await insertActivity(
      pool,
      current.adminProfile.fullName,
      "Created Role",
      input.name.trim(),
      "role",
      `Configured ${(input.permissions ?? []).length} permission rules.`
    );

    const store = await loadFullStoreData(pool);
    const createdRole = store.roles.find((r) => r.id === id);
    return NextResponse.json({ ok: true, role: createdRole, store });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to create role.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
