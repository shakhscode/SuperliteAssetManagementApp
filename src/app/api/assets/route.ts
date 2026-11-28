import { NextResponse } from "next/server";
import { requireAuthorizedSession } from "@/lib/auth";
import { generateAssetId } from "@/lib/asset-id";
import { sendAssetAlertEmail } from "@/lib/mailer";
import {
  insertActivity,
  insertAssetHistory,
  loadFullStoreData,
} from "@/lib/store-queries";
import { AssetItem } from "@/types/management";

export async function POST(request: Request) {
  const auth = await requireAuthorizedSession("assets.create_edit");
  if (!auth.ok) return auth.response;

  try {
    const input = (await request.json()) as Omit<
      AssetItem,
      "id" | "updatedAt"
    >;
    if (!input.name?.trim()) {
      return NextResponse.json(
        { error: "Asset name is required." },
        { status: 400 }
      );
    }

    if (
      auth.session.accountType !== "admin" &&
      input.assignedUserId &&
      !auth.session.permissions.includes("assets.assign")
    ) {
      return NextResponse.json(
        { error: "You do not have permission to assign assets to users." },
        { status: 403 }
      );
    }

    const { pool, actorName } = auth;
    const current = await loadFullStoreData(pool);
    const id = `ast-${Date.now().toString().slice(-6)}`;
    const updatedAt = new Date().toISOString().slice(0, 10);

    let assetId = (input.assetTag ?? "").trim() || generateAssetId();
    if (current.assets.some((a) => a.assetTag === assetId)) {
      assetId = `${generateAssetId()}_${Math.floor(10 + Math.random() * 90)}`;
    }

    await pool.query(
      `INSERT INTO assets
        (id, asset_tag, name, category, serial_number, status, assigned_user_id, location, purchase_date, warranty_until, purchase_value, condition_label, image_url, notes, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        assetId,
        input.name.trim(),
        input.category,
        (input.serialNumber ?? "").trim(),
        input.status,
        input.assignedUserId || null,
        input.location ?? "",
        input.purchaseDate ?? updatedAt,
        input.warrantyUntil ?? "",
        Number(input.purchaseValue ?? 0),
        input.condition ?? "Excellent",
        input.imageUrl ?? null,
        input.notes ?? "",
        updatedAt,
      ]
    );

    const assigneeName = input.assignedUserId
      ? current.users.find((u) => u.id === input.assignedUserId)?.fullName ?? ""
      : "";

    await insertAssetHistory(pool, {
      assetId: id,
      eventType: "created",
      title: "Asset Created",
      statusLabel: input.status,
      assignedToName: assigneeName,
      location: input.location ?? "",
      remark: input.notes ?? "",
      actorName,
    });

    await insertActivity(
      pool,
      actorName,
      "Registered Asset",
      `${assetId} (${input.name.trim()})`,
      "asset",
      `Status: ${input.status}${input.location ? ` • Location: ${input.location}` : ""}`
    );

    await sendAssetAlertEmail(pool, {
      actionTitle: "New Asset Registered",
      eventSummary: `A new asset was registered in Superlite Workspace by ${actorName}.`,
      assetTag: assetId,
      assetName: input.name.trim(),
      category: input.category,
      serialNumber: (input.serialNumber ?? "").trim(),
      status: input.status,
      assignedToName: assigneeName,
      location: input.location ?? "",
      purchaseValue: Number(input.purchaseValue ?? 0),
      warrantyUntil: input.warrantyUntil ?? "",
      remark: input.notes ?? "",
      actorName,
    });

    const store = await loadFullStoreData(pool);
    const createdAsset = store.assets.find((a) => a.id === id);
    return NextResponse.json({ ok: true, asset: createdAsset, store });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to register asset.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
