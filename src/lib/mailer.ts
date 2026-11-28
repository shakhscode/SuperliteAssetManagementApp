import nodemailer from "nodemailer";
import mysql, { Pool } from "mysql2/promise";
import { ensureDatabaseReady } from "@/lib/db";
import { getAppSettingsMap } from "@/lib/store-queries";
import { MasterSettingsView } from "@/types/management";

export interface ResolvedSmtpConfig {
  appLogoUrl?: string;
  appFaviconUrl?: string;
  smtpHost: string;
  smtpPort: number;
  secure: boolean;
  senderEmail: string;
  smtpPass: string;
  from: string;
  receiverEmails: string[];
  emailAlertsEnabled: boolean;
  configured: boolean;
}

export interface AssetEmailPayload {
  actionTitle: string;
  eventSummary: string;
  assetTag: string;
  assetName: string;
  category: string;
  serialNumber?: string;
  status: string;
  assignedToName?: string;
  location?: string;
  purchaseValue?: number;
  warrantyUntil?: string;
  remark?: string;
  actorName: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function normalizeEmailList(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return Array.from(
      new Set(
        raw
          .map((item) => String(item).trim())
          .filter((item) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(item))
      )
    );
  }
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) return normalizeEmailList(parsed);
    } catch {
      // Fallback to comma/newline separated string
    }
    return normalizeEmailList(raw.split(/[\s,;]+/));
  }
  return [];
}

/**
 * Loads live branding and Hostinger SMTP settings from MySQL `app_settings`
 * (managed via Admin-only Master Settings), falling back to env defaults.
 */
export async function loadResolvedMasterSettings(
  existingPool?: Pool
): Promise<ResolvedSmtpConfig> {
  const pool = existingPool ?? (await ensureDatabaseReady());
  const settingsMap = await getAppSettingsMap(pool);
  const [adminRows] = await pool.query<mysql.RowDataPacket[]>(
    "SELECT email_alerts_enabled FROM admin_profiles LIMIT 1"
  );

  const smtpHost = (
    settingsMap.get("smtp_host") ||
    process.env.SMTP_HOST ||
    "smtp.hostinger.com"
  ).trim();
  const portRaw =
    settingsMap.get("smtp_port") || process.env.SMTP_PORT || "465";
  const smtpPort = Number(portRaw) || 465;
  const secure = process.env.SMTP_SECURE
    ? process.env.SMTP_SECURE === "true"
    : smtpPort === 465;

  const senderEmail = (
    settingsMap.get("smtp_sender_email") ||
    process.env.SMTP_USER ||
    "it@kamakhyasuperlite.com"
  ).trim();

  const dbPass = settingsMap.get("smtp_access_password") ?? "";
  const smtpPass = dbPass || process.env.SMTP_PASS || "";
  const from = `Superlite Workspace <${senderEmail}>`;

  const hasReceiverKey = settingsMap.has("smtp_receiver_emails");
  const dbReceivers = normalizeEmailList(
    settingsMap.get("smtp_receiver_emails")
  );
  const envReceivers = normalizeEmailList(
    process.env.ALERT_RECEIVER_EMAIL || "backoffice.superlite@gmail.com"
  );
  const receiverEmails = hasReceiverKey ? dbReceivers : envReceivers;

  const emailAlertsEnabled =
    adminRows[0] !== undefined
      ? Boolean(adminRows[0].email_alerts_enabled)
      : true;

  return {
    appLogoUrl: settingsMap.get("app_logo_url") || undefined,
    appFaviconUrl: settingsMap.get("app_favicon_url") || undefined,
    smtpHost,
    smtpPort,
    secure,
    senderEmail,
    smtpPass,
    from,
    receiverEmails,
    emailAlertsEnabled,
    configured: Boolean(
      smtpHost && senderEmail && smtpPass && receiverEmails.length > 0
    ),
  };
}

export function toMasterSettingsView(
  cfg: ResolvedSmtpConfig
): MasterSettingsView {
  return {
    appLogoUrl: cfg.appLogoUrl,
    appFaviconUrl: cfg.appFaviconUrl,
    smtpHost: cfg.smtpHost,
    smtpPort: cfg.smtpPort,
    senderEmail: cfg.senderEmail,
    hasSmtpPassword: Boolean(cfg.smtpPass),
    receiverEmails: cfg.receiverEmails,
    emailAlertsEnabled: cfg.emailAlertsEnabled,
  };
}

function buildTransporter(cfg: ResolvedSmtpConfig) {
  return nodemailer.createTransport({
    host: cfg.smtpHost,
    port: cfg.smtpPort,
    secure: cfg.secure,
    auth: {
      user: cfg.senderEmail,
      pass: cfg.smtpPass,
    },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
  });
}

export async function sendAssetAlertEmail(
  pool: Pool,
  payload: AssetEmailPayload
): Promise<{ sent: boolean; skipped?: boolean; error?: string }> {
  const cfg = await loadResolvedMasterSettings(pool);

  if (!cfg.emailAlertsEnabled) {
    return { sent: false, skipped: true, error: "Email alerts disabled." };
  }
  if (!cfg.configured) {
    return {
      sent: false,
      skipped: true,
      error: "SMTP sender password or receiver emails not configured.",
    };
  }

  const timestamp = new Date().toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });

  const rows: [string, string][] = [
    ["Event", payload.actionTitle],
    ["Asset ID", payload.assetTag],
    ["Asset Name", payload.assetName],
    ["Asset Type", payload.category],
    ["UID / Serial No.", payload.serialNumber || "—"],
    ["Status", payload.status],
    ["Assigned To", payload.assignedToName || "Unassigned"],
    ["Location", payload.location || "—"],
    [
      "Value (INR)",
      `₹${Number(payload.purchaseValue ?? 0).toLocaleString("en-IN")}`,
    ],
    ["Warranty Upto", payload.warrantyUntil || "—"],
    ["Remark", payload.remark || "—"],
    ["Updated By", payload.actorName],
    ["Timestamp (IST)", timestamp],
  ];

  const text = [
    `Superlite Workspace — ${payload.actionTitle}`,
    payload.eventSummary,
    "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    "",
    "Designed by IT Executive",
  ].join("\n");

  const htmlRows = rows
    .map(
      ([k, v]) =>
        `<tr>
          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;font-size:13px;width:160px;font-weight:600;">${escapeHtml(k)}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:13px;">${escapeHtml(v)}</td>
        </tr>`
    )
    .join("");

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;background:#ffffff;">
      <div style="background:#4f46e5;color:#ffffff;padding:18px 22px;">
        <div style="font-size:12px;opacity:0.85;text-transform:uppercase;letter-spacing:0.06em;">Superlite Workspace • Auto-Alert</div>
        <h2 style="margin:6px 0 0;font-size:18px;">${escapeHtml(payload.actionTitle)}: ${escapeHtml(payload.assetName)}</h2>
      </div>
      <div style="padding:18px 22px;">
        <p style="margin:0 0 14px;color:#334155;font-size:14px;">${escapeHtml(payload.eventSummary)}</p>
        <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;border-radius:8px;">
          ${htmlRows}
        </table>
      </div>
      <div style="background:#f8fafc;padding:12px 22px;font-size:12px;color:#64748b;text-align:center;border-top:1px solid #e2e8f0;">
        Superlite Workspace — Single Dashboard For All • Designed by IT Executive
      </div>
    </div>
  `;

  try {
    const transporter = buildTransporter(cfg);
    await transporter.sendMail({
      from: cfg.from,
      to: cfg.receiverEmails,
      subject: `[Superlite Workspace] ${payload.actionTitle}: ${payload.assetTag} (${payload.assetName})`,
      text,
      html,
    });
    return { sent: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "SMTP send failed.";
    console.error("[Mailer] Failed to send asset notification:", message);
    return { sent: false, error: message };
  }
}

export async function sendTestEmail(
  pool: Pool,
  actorName: string,
  overrides?: {
    smtpHost?: string;
    smtpPort?: number;
    senderEmail?: string;
    smtpPass?: string;
    receiverEmails?: string[];
  }
): Promise<{
  senderEmail: string;
  receiverEmails: string[];
}> {
  const saved = await loadResolvedMasterSettings(pool);
  const smtpHost = (overrides?.smtpHost ?? saved.smtpHost).trim();
  const smtpPort = Number(overrides?.smtpPort ?? saved.smtpPort) || 465;
  const senderEmail = (overrides?.senderEmail ?? saved.senderEmail).trim();
  const smtpPass = overrides?.smtpPass ? overrides.smtpPass : saved.smtpPass;
  const receiverEmails =
    overrides?.receiverEmails !== undefined
      ? normalizeEmailList(overrides.receiverEmails)
      : saved.receiverEmails;

  if (!smtpHost || !senderEmail) {
    throw new Error("SMTP Host and Sender Email are required.");
  }
  if (!smtpPass) {
    throw new Error(
      "Access Password is missing. Enter your Sender Email password in Master Settings."
    );
  }
  if (receiverEmails.length === 0) {
    throw new Error("Add at least one Receiver Email address first.");
  }

  const effectiveCfg: ResolvedSmtpConfig = {
    ...saved,
    smtpHost,
    smtpPort,
    secure: smtpPort === 465,
    senderEmail,
    smtpPass,
    from: `Superlite Workspace <${senderEmail}>`,
    receiverEmails,
    configured: true,
  };

  const transporter = buildTransporter(effectiveCfg);
  await transporter.verify();
  await transporter.sendMail({
    from: effectiveCfg.from,
    to: receiverEmails,
    subject: "[Superlite Workspace] Master Settings SMTP Test Email",
    text: `Hello,\n\nYour Superlite Workspace email authentication from Master Settings is working.\nTriggered by: ${actorName}\nSender: ${senderEmail}\nReceivers: ${receiverEmails.join(", ")}\n\nDesigned by IT Executive`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;background:#ffffff;">
        <div style="background:#059669;color:#ffffff;padding:18px 22px;">
          <div style="font-size:12px;opacity:0.9;">Superlite Workspace • Master Settings</div>
          <h2 style="margin:6px 0 0;font-size:18px;">Email Service Authenticated</h2>
        </div>
        <div style="padding:20px 22px;color:#334155;font-size:14px;line-height:1.6;">
          <p style="margin:0 0 10px;">Your SMTP settings verified successfully and alert emails will be sent automatically.</p>
          <p style="margin:0;"><strong>Sender:</strong> ${escapeHtml(senderEmail)}<br/>
          <strong>Receivers:</strong> ${escapeHtml(receiverEmails.join(", "))}<br/>
          <strong>Triggered by:</strong> ${escapeHtml(actorName)}</p>
        </div>
        <div style="background:#f8fafc;padding:12px 22px;font-size:12px;color:#64748b;text-align:center;border-top:1px solid #e2e8f0;">
          Designed by IT Executive
        </div>
      </div>
    `,
  });

  return { senderEmail, receiverEmails };
}
