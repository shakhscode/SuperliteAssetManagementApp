import { NextResponse } from "next/server";
import { requireAuthorizedSession } from "@/lib/auth";
import { sendAssetAlertEmail } from "@/lib/mailer";
import {
  insertActivity,
  insertAssetHistory,
  loadFullStoreData,
} from "@/lib/store-queries";
import { AssetHistoryEntry, AssetItem } from "@/types/management";

interface UpdateAssetBody extends Partial<AssetItem> {
  historyMeta?: {
    eventType?: AssetHistoryEntry["eventType"];
    title?: string;
    remark?: string;
  };
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthorizedSession([
    "assets.create_edit",
    "assets.assign",
    "assets.retire",
  ]);
  if (!auth.ok) return auth.response;

  try {
    const { id } = await params;
    const body = (await request.json()) as UpdateAssetBody;
    const { historyMeta, ...updates } = body;
    const { pool, actorName, session } = auth;
    const current = await loadFullStoreData(pool);
    const existing = current.assets.find((a) => a.id === id);

    if (!existing) {
      return NextResponse.json({ error: "Asset not found." }, { status: 404 });
    }

    if (session.accountType !== "admin") {
      const eventType = historyMeta?.eventType ?? "edited";
      const touchesAssignmentOrStatus =
        eventType === "status" ||
        (updates.status !== undefined && updates.status !== existing.status) ||
        (updates.assignedUserId !== undefined &&
          updates.assignedUserId !== existing.assignedUserId);

      if (
        eventType !== "status" &&
        !session.permissions.includes("assets.create_edit")
      ) {
        return NextResponse.json(
          { error: "You do not have permission to edit asset details." },
          { status: 403 }
        );
      }

      if (
        touchesAssignmentOrStatus &&
        !session.permissions.includes("assets.assign") &&
        !session.permissions.includes("assets.retire")
      ) {
        return NextResponse.json(
          { error: "You do not have permission to change status or assignees." },
          { status: 403 }
        );
      }
    }

    const updatedAt = new Date().toISOString().slice(0, 10);
    const nextAsset: AssetItem = { ...existing, ...updates, updatedAt };

    await pool.query(
      `UPDATE assets
       SET asset_tag = ?, name = ?, category = ?, serial_number = ?, status = ?, assigned_user_id = ?, location = ?, purchase_date = ?, warranty_until = ?, purchase_value = ?, condition_label = ?, image_url = ?, notes = ?, updated_at = ?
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
        nextAsset.imageUrl ?? null,
        nextAsset.notes ?? "",
        updatedAt,
        id,
      ]
    );

    const assignee = nextAsset.assignedUserId
      ? current.users.find((u) => u.id === nextAsset.assignedUserId)?.fullName ??
        ""
      : "";

    const eventType: AssetHistoryEntry["eventType"] =
      historyMeta?.eventType ?? "edited";
    const defaultTitle =
      eventType === "transition"
        ? "Asset Update"
        : eventType === "status"
        ? "Status Changed"
        : "Asset Edited";

    await insertAssetHistory(pool, {
      assetId: id,
      eventType,
      title: historyMeta?.title?.trim() || defaultTitle,
      statusLabel: nextAsset.status,
      assignedToName: assignee,
      location: nextAsset.location ?? "",
      remark: historyMeta?.remark ?? nextAsset.notes ?? "",
      actorName,
    });

    await insertActivity(
      pool,
      actorName,
      historyMeta?.title?.trim() || "Updated Asset",
      `${nextAsset.assetTag} (${nextAsset.name})`,
      "asset",
      assignee
        ? `${nextAsset.status} • Assigned to ${assignee}`
        : `${nextAsset.status}${nextAsset.location ? ` • ${nextAsset.location}` : ""}`
    );

    const resolvedActionTitle = historyMeta?.title?.trim() || defaultTitle;
    await sendAssetAlertEmail(pool, {
      actionTitle: resolvedActionTitle,
      eventSummary: `Asset record ${nextAsset.assetTag} was updated (${resolvedActionTitle}) by ${actorName}.`,
      assetTag: nextAsset.assetTag,
      assetName: nextAsset.name,
      category: nextAsset.category,
      serialNumber: nextAsset.serialNumber,
      status: nextAsset.status,
      assignedToName: assignee,
      location: nextAsset.location ?? "",
      purchaseValue: Number(nextAsset.purchaseValue ?? 0),
      warrantyUntil: nextAsset.warrantyUntil ?? "",
      remark: historyMeta?.remark ?? nextAsset.notes ?? "",
      actorName,
    });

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
  const auth = await requireAuthorizedSession("assets.retire");
  if (!auth.ok) return auth.response;

  try {
    const { id } = await params;
    const { pool, actorName } = auth;
    const current = await loadFullStoreData(pool);
    const target = current.assets.find((a) => a.id === id);

    if (!target) {
      return NextResponse.json({ error: "Asset not found." }, { status: 404 });
    }

    await pool.query("DELETE FROM asset_history WHERE asset_id = ?", [id]);
    await pool.query("DELETE FROM assets WHERE id = ?", [id]);
    await insertActivity(
      pool,
      actorName,
      "Deleted Asset",
      `${target.assetTag} (${target.name})`,
      "asset",
      "Removed asset record from registry."
    );

    const prevAssignee = target.assignedUserId
      ? current.users.find((u) => u.id === target.assignedUserId)?.fullName ??
        ""
      : "";
    await sendAssetAlertEmail(pool, {
      actionTitle: "Asset Removed",
      eventSummary: `Asset record ${target.assetTag} (${target.name}) was deleted from Superlite Workspace by ${actorName}.`,
      assetTag: target.assetTag,
      assetName: target.name,
      category: target.category,
      serialNumber: target.serialNumber,
      status: target.status,
      assignedToName: prevAssignee,
      location: target.location ?? "",
      purchaseValue: Number(target.purchaseValue ?? 0),
      warrantyUntil: target.warrantyUntil ?? "",
      remark: target.notes ?? "",
      actorName,
    });

    const store = await loadFullStoreData(pool);
    return NextResponse.json({ ok: true, store });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to delete asset.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
