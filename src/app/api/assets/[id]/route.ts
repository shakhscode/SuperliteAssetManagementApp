import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { ensureDatabaseReady } from "@/lib/db";
import { insertActivity, loadFullStoreData } from "@/lib/store-queries";
import { AssetItem } from "@/types/management";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await params;
    const updates = (await request.json()) as Partial<AssetItem>;
    const pool = await ensureDatabaseReady();
    const current = await loadFullStoreData(pool);
    const existing = current.assets.find((a) => a.id === id);

    if (!existing) {
      return NextResponse.json({ error: "Asset not found." }, { status: 404 });
    }

    const updatedAt = new Date().toISOString().slice(0, 10);
    const nextAsset: AssetItem = { ...existing, ...updates, updatedAt };

    await pool.query(
      `UPDATE assets
       SET asset_tag = ?, name = ?, category = ?, serial_number = ?, status = ?, assigned_user_id = ?, location = ?, purchase_date = ?, warranty_until = ?, purchase_value = ?, condition_label = ?, notes = ?, updated_at = ?
       WHERE id = ?`,
      [
        nextAsset.assetTag,
        nextAsset.name,
        nextAsset.category,
        nextAsset.serialNumber,
        nextAsset.status,
        nextAsset.assignedUserId || null,
        nextAsset.location,
        nextAsset.purchaseDate,
        nextAsset.warrantyUntil,
        Number(nextAsset.purchaseValue ?? 0),
        nextAsset.condition,
        nextAsset.notes ?? "",
        updatedAt,
        id,
      ]
    );

    const assignee = nextAsset.assignedUserId
      ? current.users.find((u) => u.id === nextAsset.assignedUserId)?.fullName
      : null;
    await insertActivity(
      pool,
      current.adminProfile.fullName,
      "Updated Asset",
      `${nextAsset.assetTag} (${nextAsset.name})`,
      "asset",
      assignee
        ? `${nextAsset.status} • Assigned to ${assignee}`
        : `${nextAsset.status} • ${nextAsset.location}`
    );

    const store = await loadFullStoreData(pool);
    return NextResponse.json({ ok: true, store });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update asset.";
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
    const target = current.assets.find((a) => a.id === id);

    if (!target) {
      return NextResponse.json({ error: "Asset not found." }, { status: 404 });
    }

    await pool.query("DELETE FROM assets WHERE id = ?", [id]);
    await insertActivity(
      pool,
      current.adminProfile.fullName,
      "Deleted Asset",
      `${target.assetTag} (${target.name})`,
      "asset",
      "Removed asset record from registry."
    );

    const store = await loadFullStoreData(pool);
    return NextResponse.json({ ok: true, store });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to delete asset.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
