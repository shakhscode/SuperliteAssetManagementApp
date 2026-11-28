import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SignJWT, jwtVerify } from "jose";
import mysql, { Pool } from "mysql2/promise";
import { ensureDatabaseReady } from "@/lib/db";
import { ALL_PERMISSION_KEYS } from "@/lib/permissions";
import { AuthSession, PermissionKey } from "@/types/management";

const COOKIE_NAME = "superlite_session";

export interface SessionPayload {
  accountType: "admin" | "user";
  adminId: string;
  userId?: string;
  email: string;
  signedInAt: string;
}

function getAuthSecret(): Uint8Array {
  const raw =
    process.env.AUTH_SECRET ||
    "superlite-local-dev-secret-change-this-in-hostinger-env";
  return new TextEncoder().encode(raw);
}

export async function signSessionToken(
  payload: SessionPayload
): Promise<string> {
  return new SignJWT({
    accountType: payload.accountType,
    adminId: payload.adminId,
    userId: payload.userId,
    email: payload.email,
    signedInAt: payload.signedInAt,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getAuthSecret());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getAuthSecret());
    const accountType =
      payload.accountType === "user" ? ("user" as const) : ("admin" as const);
    if (
      typeof payload.adminId === "string" &&
      typeof payload.email === "string"
    ) {
      return {
        accountType,
        adminId: payload.adminId,
        userId:
          typeof payload.userId === "string" ? payload.userId : undefined,
        email: payload.email,
        signedInAt:
          typeof payload.signedInAt === "string"
            ? payload.signedInAt
            : new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function getSessionFromCookies(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

/**
 * Resolves the live session context from MySQL so role changes, permission edits,
 * and closed user statuses take effect immediately across requests.
 */
export async function resolveAuthSession(
  tokenSession: SessionPayload,
  existingPool?: Pool
): Promise<AuthSession | null> {
  const pool = existingPool ?? (await ensureDatabaseReady());

  if (tokenSession.accountType === "admin") {
    const [rows] = await pool.query<mysql.RowDataPacket[]>(
      "SELECT id, full_name, email, phone FROM admin_profiles WHERE id = ? LIMIT 1",
      [tokenSession.adminId]
    );
    const admin = rows[0];
    if (!admin) return null;

    return {
      isAuthenticated: true,
      accountType: "admin",
      email: String(admin.email),
      displayName: String(admin.full_name),
      phone: admin.phone ? String(admin.phone) : "",
      roleId: "role-super-admin",
      roleName: "Super Admin",
      permissions: ALL_PERMISSION_KEYS,
      signedInAt: tokenSession.signedInAt,
    };
  }

  const targetUserId = tokenSession.userId ?? tokenSession.adminId;
  const [userRows] = await pool.query<mysql.RowDataPacket[]>(
    "SELECT id, full_name, email, phone, role_id, status FROM users WHERE id = ? LIMIT 1",
    [targetUserId]
  );
  const user = userRows[0];
  if (!user || user.status === "Closed") {
    return null;
  }

  const [roleRows] = await pool.query<mysql.RowDataPacket[]>(
    "SELECT id, name, permissions FROM roles WHERE id = ? LIMIT 1",
    [user.role_id]
  );
  const role = roleRows[0];
  let permissions: PermissionKey[] = [];
  if (role?.permissions) {
    try {
      permissions = JSON.parse(String(role.permissions)) as PermissionKey[];
    } catch {
      permissions = [];
    }
  }

  return {
    isAuthenticated: true,
    accountType: "user",
    userId: String(user.id),
    email: String(user.email || user.phone || ""),
    displayName: String(user.full_name),
    phone: String(user.phone || ""),
    roleId: role ? String(role.id) : String(user.role_id),
    roleName: role ? String(role.name) : "Assigned User",
    permissions,
    signedInAt: tokenSession.signedInAt,
  };
}

export async function requireAuthorizedSession(
  required?: PermissionKey | PermissionKey[],
  options?: { adminOnly?: boolean }
) {
  const tokenSession = await getSessionFromCookies();
  if (!tokenSession) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const pool = await ensureDatabaseReady();
  const authSession = await resolveAuthSession(tokenSession, pool);
  if (!authSession) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Session expired or account is no longer active." },
        { status: 401 }
      ),
    };
  }

  if (options?.adminOnly && authSession.accountType !== "admin") {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Only administrators can perform this action." },
        { status: 403 }
      ),
    };
  }

  if (authSession.accountType !== "admin" && required) {
    const allowedList = Array.isArray(required) ? required : [required];
    const allowed = allowedList.some((p) =>
      authSession.permissions.includes(p)
    );
    if (!allowed) {
      return {
        ok: false as const,
        response: NextResponse.json(
          { error: "You do not have permission to perform this action." },
          { status: 403 }
        ),
      };
    }
  }

  return {
    ok: true as const,
    pool,
    tokenSession,
    session: authSession,
    actorName: authSession.displayName,
  };
}

export async function requireAdminSession() {
  return requireAuthorizedSession(undefined, { adminOnly: true });
}

export function attachSessionCookie(
  response: NextResponse,
  token: string,
  request: Request
) {
  const isHttps =
    request.headers.get("x-forwarded-proto") === "https" ||
    request.url.startsWith("https://");

  response.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isHttps,
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}
