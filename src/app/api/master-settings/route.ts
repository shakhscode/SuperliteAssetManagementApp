import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import {
  loadResolvedMasterSettings,
  normalizeEmailList,
  toMasterSettingsView,
} from "@/lib/mailer";
import {
  insertActivity,
  loadFullStoreData,
  saveAppSetting,
} from "@/lib/store-queries";

export async function GET() {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const cfg = await loadResolvedMasterSettings(auth.pool);
    return NextResponse.json({
      ok: true,
      settings: toMasterSettingsView(cfg),
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load master settings.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      appLogoUrl?: string | null;
      appFaviconUrl?: string | null;
      smtpHost?: string;
      smtpPort?: number;
      senderEmail?: string;
      smtpPass?: string;
      clearSmtpPassword?: boolean;
      receiverEmails?: string[];
      emailAlertsEnabled?: boolean;
    };

    const { pool, actorName } = auth;

    if (body.appLogoUrl !== undefined) {
      await saveAppSetting(pool, "app_logo_url", body.appLogoUrl);
    }
    if (body.appFaviconUrl !== undefined) {
      await saveAppSetting(pool, "app_favicon_url", body.appFaviconUrl);
    }
    if (body.smtpHost !== undefined) {
      await saveAppSetting(
        pool,
        "smtp_host",
        body.smtpHost.trim() || "smtp.hostinger.com"
      );
    }
    if (body.smtpPort !== undefined) {
      const portNum = Number(body.smtpPort);
      await saveAppSetting(
        pool,
        "smtp_port",
        String(Number.isFinite(portNum) && portNum > 0 ? portNum : 465)
      );
    }
    if (body.senderEmail !== undefined) {
      await saveAppSetting(pool, "smtp_sender_email", body.senderEmail.trim());
    }
    if (body.clearSmtpPassword) {
      await saveAppSetting(pool, "smtp_access_password", null);
    } else if (body.smtpPass && body.smtpPass.trim() !== "") {
      await saveAppSetting(pool, "smtp_access_password", body.smtpPass);
    }
    if (body.receiverEmails !== undefined) {
      const cleanEmails = normalizeEmailList(body.receiverEmails);
      await saveAppSetting(
        pool,
        "smtp_receiver_emails",
        JSON.stringify(cleanEmails)
      );
    }
    if (body.emailAlertsEnabled !== undefined) {
      await pool.query("UPDATE admin_profiles SET email_alerts_enabled = ?", [
        body.emailAlertsEnabled ? 1 : 0,
      ]);
    }

    await insertActivity(
      pool,
      actorName,
      "Updated Master Settings",
      "Superlite Workspace",
      "profile",
      "Saved branding (logo/favicon) and SMTP email configuration."
    );

    const cfg = await loadResolvedMasterSettings(pool);
    const store = await loadFullStoreData(pool);
    return NextResponse.json({
      ok: true,
      settings: toMasterSettingsView(cfg),
      store,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to save master settings.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
