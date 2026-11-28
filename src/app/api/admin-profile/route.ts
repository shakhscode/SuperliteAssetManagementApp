import { NextResponse } from "next/server";
import {
  attachSessionCookie,
  requireAuthorizedSession,
  signSessionToken,
} from "@/lib/auth";
import { ensureDatabaseReady } from "@/lib/db";
import {
  ensureJobDesignationMaster,
  insertActivity,
  loadFullStoreData,
} from "@/lib/store-queries";
import { AdminProfile } from "@/types/management";

export async function PUT(request: Request) {
  const auth = await requireAuthorizedSession("admin.profile");
  if (!auth.ok) return auth.response;

  try {
    const updates = (await request.json()) as Partial<AdminProfile>;
    const pool = await ensureDatabaseReady();

    const current = await loadFullStoreData(pool);
    const nextAdmin: AdminProfile = {
      ...current.adminProfile,
      ...updates,
      displayTitle: (
        updates.displayTitle ?? current.adminProfile.displayTitle
      ).trim(),
    };

    await pool.query(
      `UPDATE admin_profiles
       SET full_name = ?, display_title = ?, email = ?, phone = ?, department = ?, location = ?, organization = ?, avatar_color = ?, avatar_url = ?, bio = ?, session_timeout_minutes = ?, email_alerts_enabled = ?
       WHERE id = ?`,
      [
        nextAdmin.fullName,
        nextAdmin.displayTitle,
        nextAdmin.email,
        nextAdmin.phone,
        nextAdmin.department,
        nextAdmin.location,
        nextAdmin.organization,
        nextAdmin.avatarColor,
        nextAdmin.avatarUrl ?? null,
        nextAdmin.bio,
        nextAdmin.sessionTimeoutMinutes,
        nextAdmin.emailAlertsEnabled ? 1 : 0,
        nextAdmin.id,
      ]
    );

    if (nextAdmin.displayTitle) {
      await ensureJobDesignationMaster(pool, nextAdmin.displayTitle);
    }

    await insertActivity(
      pool,
      nextAdmin.fullName,
      "Updated Admin Profile",
      nextAdmin.email,
      "profile",
      "Modified administrator profile details."
    );

    const store = await loadFullStoreData(pool);
    const response = NextResponse.json({ ok: true, store });

    if (
      auth.tokenSession.accountType === "admin" &&
      updates.email &&
      updates.email !== auth.session.email
    ) {
      const token = await signSessionToken({
        accountType: "admin",
        adminId: auth.tokenSession.adminId,
        email: nextAdmin.email,
        signedInAt: auth.tokenSession.signedInAt,
      });
      attachSessionCookie(response, token, request);
    }

    return response;
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update admin profile.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
