import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { sendTestEmail } from "@/lib/mailer";

export async function POST(request: Request) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json().catch(() => ({}))) as {
      smtpHost?: string;
      smtpPort?: number;
      senderEmail?: string;
      smtpPass?: string;
      receiverEmails?: string[];
    };

    const result = await sendTestEmail(auth.pool, auth.actorName, body);
    return NextResponse.json({
      ok: true,
      message: `Test email sent from ${result.senderEmail} to ${result.receiverEmails.join(", ")}.`,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to send test email.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
