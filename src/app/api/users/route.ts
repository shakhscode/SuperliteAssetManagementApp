import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { ensureDatabaseReady } from "@/lib/db";
import {
  formatLocalDateStamp,
  generateEmployeeId,
} from "@/lib/employee-id";
import {
  ensureJobDesignationMaster,
  insertActivity,
  loadFullStoreData,
} from "@/lib/store-queries";
import { UserProfile } from "@/types/management";

export async function POST(request: Request) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const input = (await request.json()) as Omit<
      UserProfile,
      "id" | "employeeId" | "createdAt" | "lastActive"
    >;

    if (!input.fullName?.trim() || !input.phone?.trim()) {
      return NextResponse.json(
        { error: "Full Name and WhatsApp No are required." },
        { status: 400 }
      );
    }

    const pool = await ensureDatabaseReady();
    const current = await loadFullStoreData(pool);
    const now = new Date();
    const employeeId = generateEmployeeId(input.company, current.users, now);
    const createdAt = formatLocalDateStamp(now);
    const trimmedJobTitle = (input.jobTitle ?? "").trim();
    const newUserId = `usr-${Date.now().toString().slice(-6)}`;
    const status = input.status === "Closed" ? "Closed" : "Active";
    const lastActive = status === "Closed" ? "Closed" : "Just added";

    await pool.query(
      `INSERT INTO users
        (id, employee_id, full_name, email, phone, company, job_title, department, location, role_id, status, avatar_color, avatar_url, bio, last_active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newUserId,
        employeeId,
        input.fullName.trim(),
        (input.email ?? "").trim(),
        input.phone.trim(),
        input.company ?? "",
        trimmedJobTitle,
        input.department ?? "",
        input.location ?? "",
        input.roleId,
        status,
        input.avatarColor || "#4F46E5",
        input.avatarUrl ?? null,
        input.bio ?? "",
        lastActive,
        createdAt,
      ]
    );

    if (trimmedJobTitle) {
      await ensureJobDesignationMaster(pool, trimmedJobTitle);
    }

    const roleName =
      current.roles.find((r) => r.id === input.roleId)?.name ?? "Role";
    await insertActivity(
      pool,
      current.adminProfile.fullName,
      "Added User",
      `${input.fullName.trim()} (${roleName})`,
      "user",
      `ID: ${employeeId} • Assigned ${roleName} in ${input.department}.`
    );

    const store = await loadFullStoreData(pool);
    const createdUser = store.users.find((u) => u.id === newUserId);
    return NextResponse.json({ ok: true, user: createdUser, store });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to create user.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
