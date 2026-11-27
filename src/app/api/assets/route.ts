import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { ensureDatabaseReady } from "@/lib/db";
import { insertActivity, loadFullStoreData } from "@/lib/store-queries";
import { AssetItem } from "@/types/management";

export async function POST(request: Request) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const input = (await request.json()) as Omit<
      AssetItem,
      "id" | "updatedAt"
    >;
    if (!input.assetTag?.trim() || !input.name?.trim()) {
      return NextResponse.json(
        { error: "Asset tag and asset name are required." },
        { status: 400 }
      );
    }

    const pool = await ensureDatabaseReady();
    const current = await loadFullStoreData(pool);
    const id = `ast-${Date.now().toString().slice(-6)}`;
    const updatedAt = new Date().toISOString().slice(0, 10);

    await pool.query(
      `INSERT INTO assets
        (id, asset_tag, name, category, serial_number, status, assigned_user_id, location, purchase_date, warranty_until, purchase_value, condition_label, notes, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        input.assetTag.trim(),
        input.name.trim(),
        input.category,
        input.serialNumber ?? "",
        input.status,
        input.assignedUserId || null,
        input.location ?? "",
        input.purchaseDate ?? updatedAt,
        input.warrantyUntil ?? "",
        Number(input.purchaseValue ?? 0),
        input.condition ?? "Excellent",
        input.notes ?? "",
        updatedAt,
      ]
    );

    await insertActivity(
      pool,
      current.adminProfile.fullName,
      "Registered Asset",
      `${input.assetTag.trim()} (${input.name.trim()})`,
      "asset",
      `Status: ${input.status} • Location: ${input.location}`
    );

    const store = await loadFullStoreData(pool);
    const createdAsset = store.assets.find((a) => a.id === id);
    return NextResponse.json({ ok: true, asset: createdAsset, store });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to register asset.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
