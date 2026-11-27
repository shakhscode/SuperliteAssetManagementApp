import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { ensureDatabaseReady } from "@/lib/db";
import { insertActivity, loadFullStoreData } from "@/lib/store-queries";
import { MasterCategoryKey } from "@/types/management";

const VALID_CATEGORIES = new Set<MasterCategoryKey>([
  "companies",
  "departments",
  "jobDesignations",
  "assetTypes",
  "assetStatuses",
  "locations",
]);

export async function POST(request: Request) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      category?: MasterCategoryKey;
      value?: string;
    };
    const category = body.category;
    const trimmed = (body.value ?? "").trim();

    if (!category || !VALID_CATEGORIES.has(category)) {
      return NextResponse.json({ error: "Invalid category." }, { status: 400 });
    }
    if (!trimmed) {
      return NextResponse.json(
        { error: "Entry value cannot be empty." },
        { status: 400 }
      );
    }

    const pool = await ensureDatabaseReady();
    const current = await loadFullStoreData(pool);
    if (
      current.masters[category].some(
        (item) => item.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      return NextResponse.json(
        { error: `"${trimmed}" already exists in this list.` },
        { status: 409 }
      );
    }

    await pool.query(
      "INSERT INTO master_entries (category, value) VALUES (?, ?)",
      [category, trimmed]
    );
    await insertActivity(
      pool,
      current.adminProfile.fullName,
      "Added Master Entry",
      trimmed,
      "profile",
      `Added "${trimmed}" to ${category}.`
    );

    const store = await loadFullStoreData(pool);
    return NextResponse.json({ ok: true, store });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to add master entry.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      category?: MasterCategoryKey;
      oldValue?: string;
      newValue?: string;
    };
    const category = body.category;
    const oldValue = body.oldValue ?? "";
    const trimmed = (body.newValue ?? "").trim();

    if (!category || !VALID_CATEGORIES.has(category) || !trimmed) {
      return NextResponse.json(
        { error: "Category and non-empty value are required." },
        { status: 400 }
      );
    }

    const pool = await ensureDatabaseReady();
    const current = await loadFullStoreData(pool);
    if (
      oldValue.toLowerCase() !== trimmed.toLowerCase() &&
      current.masters[category].some(
        (item) => item.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      return NextResponse.json(
        { error: `"${trimmed}" already exists.` },
        { status: 409 }
      );
    }

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query(
        "UPDATE master_entries SET value = ? WHERE category = ? AND value = ?",
        [trimmed, category, oldValue]
      );

      if (category === "companies") {
        await conn.query(
          "UPDATE admin_profiles SET organization = ? WHERE organization = ?",
          [trimmed, oldValue]
        );
        await conn.query(
          "UPDATE users SET company = ? WHERE company = ?",
          [trimmed, oldValue]
        );
      } else if (category === "departments") {
        await conn.query(
          "UPDATE admin_profiles SET department = ? WHERE department = ?",
          [trimmed, oldValue]
        );
        await conn.query(
          "UPDATE users SET department = ? WHERE department = ?",
          [trimmed, oldValue]
        );
      } else if (category === "jobDesignations") {
        await conn.query(
          "UPDATE admin_profiles SET display_title = ? WHERE display_title = ?",
          [trimmed, oldValue]
        );
        await conn.query(
          "UPDATE users SET job_title = ? WHERE job_title = ?",
          [trimmed, oldValue]
        );
      } else if (category === "assetTypes") {
        await conn.query(
          "UPDATE assets SET category = ? WHERE category = ?",
          [trimmed, oldValue]
        );
      } else if (category === "assetStatuses") {
        await conn.query("UPDATE assets SET status = ? WHERE status = ?", [
          trimmed,
          oldValue,
        ]);
      } else if (category === "locations") {
        await conn.query(
          "UPDATE admin_profiles SET location = ? WHERE location = ?",
          [trimmed, oldValue]
        );
        await conn.query(
          "UPDATE users SET location = ? WHERE location = ?",
          [trimmed, oldValue]
        );
        await conn.query(
          "UPDATE assets SET location = ? WHERE location = ?",
          [trimmed, oldValue]
        );
      }

      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }

    const store = await loadFullStoreData(pool);
    return NextResponse.json({ ok: true, store });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to rename master entry.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      category?: MasterCategoryKey;
      value?: string;
    };
    const category = body.category;
    const value = body.value ?? "";

    if (!category || !VALID_CATEGORIES.has(category) || !value) {
      return NextResponse.json(
        { error: "Category and value are required." },
        { status: 400 }
      );
    }

    const pool = await ensureDatabaseReady();
    const current = await loadFullStoreData(pool);

    const inUseByUser = current.users.some((u) => {
      if (category === "companies") return u.company === value;
      if (category === "departments") return u.department === value;
      if (category === "jobDesignations") return u.jobTitle === value;
      if (category === "locations") return u.location === value;
      return false;
    });
    const inUseByAsset = current.assets.some((a) => {
      if (category === "assetTypes") return a.category === value;
      if (category === "assetStatuses") return a.status === value;
      if (category === "locations") return a.location === value;
      return false;
    });
    const inUseByAdmin =
      (category === "companies" &&
        current.adminProfile.organization === value) ||
      (category === "departments" &&
        current.adminProfile.department === value) ||
      (category === "jobDesignations" &&
        current.adminProfile.displayTitle === value) ||
      (category === "locations" && current.adminProfile.location === value);

    if (inUseByUser || inUseByAsset || inUseByAdmin) {
      return NextResponse.json(
        {
          error: `"${value}" is currently assigned to an existing profile or asset.`,
        },
        { status: 409 }
      );
    }

    await pool.query(
      "DELETE FROM master_entries WHERE category = ? AND value = ?",
      [category, value]
    );
    const store = await loadFullStoreData(pool);
    return NextResponse.json({ ok: true, store });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to delete master entry.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
