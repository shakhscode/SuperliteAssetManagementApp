"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  Edit3,
  Info,
  KeyRound,
  Mail,
  MapPin,
  Package,
  Phone,
  Plus,
  Search,
  Shield,
  ShieldPlus,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { AccessRestricted } from "@/components/AccessRestricted";
import { AppShell } from "@/components/AppShell";
import { AvatarPicker, BADGE_COLORS } from "@/components/AvatarPicker";
import { JobDesignationCombobox } from "@/components/JobDesignationCombobox";
import { RegisterAssetModal } from "@/components/RegisterAssetModal";
import {
  AssetStatusBadge,
  InitialsAvatar,
  RoleBadge,
  UserStatusBadge,
} from "@/components/RoleBadge";
import { useAppStore } from "@/context/AppStoreContext";
import { generateEmployeeId } from "@/lib/employee-id";
import {
  canAccessUsersSection,
  hasAnyPermission,
  hasPermission,
} from "@/lib/permissions";
import { PERMISSION_CATALOG } from "@/lib/seed-data";
import {
  AssetItem,
  PermissionKey,
  RoleDefinition,
  UserProfile,
  UserStatus,
} from "@/types/management";

const ROLE_COLORS: RoleDefinition["color"][] = [
  "indigo",
  "emerald",
  "sky",
  "amber",
  "rose",
  "slate",
];

export default function UsersAndRolesPage() {
  const {
    store,
    session,
    addUser,
    updateUserProfile,
    deleteUser,
    addRole,
    updateRole,
    deleteRole,
    pushToast,
  } = useAppStore();

  const canAccessSection = canAccessUsersSection(session);
  const canViewUsers = hasAnyPermission(session, [
    "users.view",
    "users.manage",
  ]);
  const canManageUsers = hasPermission(session, "users.manage");
  const canManageRoles = hasPermission(session, "roles.manage");
  const canCreateEditAssets = hasPermission(session, "assets.create_edit");

  const [activeTab, setActiveTab] = useState<"users" | "roles">(() =>
    !canViewUsers && canManageRoles ? "roles" : "users"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Add User Modal state
  const [showAddUser, setShowAddUser] = useState(false);
  const [newUserForm, setNewUserForm] = useState<{
    fullName: string;
    phone: string;
    email: string;
    company: string;
    jobTitle: string;
    department: string;
    location: string;
    roleId: string;
    status: UserStatus;
    avatarColor: string;
    avatarUrl?: string;
    bio: string;
  }>({
    fullName: "",
    phone: "",
    email: "",
    company: store.masters.companies[0] ?? "",
    jobTitle: store.masters.jobDesignations[0] ?? "",
    department: store.masters.departments[0] ?? "",
    location: store.masters.locations[0] ?? "",
    roleId: store.roles[4]?.id ?? store.roles[0]?.id ?? "",
    status: "Active",
    avatarColor: "#4F46E5",
    avatarUrl: undefined,
    bio: "",
  });

  // Edit User Drawer state
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);

  // Assign New Asset Modal state (triggered from + icon on a user row)
  const [assignAssetForUserId, setAssignAssetForUserId] = useState<
    string | null
  >(null);

  // Add / Edit Role Modal state
  const [roleModalMode, setRoleModalMode] = useState<"create" | "edit" | null>(
    null
  );
  const [roleForm, setRoleForm] = useState<{
    id?: string;
    name: string;
    description: string;
    color: RoleDefinition["color"];
    permissions: PermissionKey[];
  }>({
    name: "",
    description: "",
    color: "indigo",
    permissions: ["assets.view", "users.view"],
  });

  const roleMap = useMemo(() => {
    const map = new Map<string, RoleDefinition>();
    store.roles.forEach((r) => map.set(r.id, r));
    return map;
  }, [store.roles]);

  const assetsByUser = useMemo(() => {
    const map = new Map<string, AssetItem[]>();
    store.assets.forEach((a) => {
      if (a.assignedUserId) {
        const list = map.get(a.assignedUserId) ?? [];
        list.push(a);
        map.set(a.assignedUserId, list);
      }
    });
    return map;
  }, [store.assets]);

  const [userInfoPopup, setUserInfoPopup] = useState<{
    user: UserProfile;
    top: number;
    left: number;
    pinned: boolean;
  } | null>(null);

  const [assetsInfoPopup, setAssetsInfoPopup] = useState<{
    user: UserProfile;
    top: number;
    left: number;
  } | null>(null);

  const hoverCloseTimeout = useRef<number | null>(null);

  const cancelHoverClose = () => {
    if (hoverCloseTimeout.current) {
      window.clearTimeout(hoverCloseTimeout.current);
      hoverCloseTimeout.current = null;
    }
  };

  const scheduleHoverClose = () => {
    cancelHoverClose();
    hoverCloseTimeout.current = window.setTimeout(() => {
      setUserInfoPopup((prev) => (prev && !prev.pinned ? null : prev));
    }, 180);
  };

  const openUserInfoPopup = (
    e: React.MouseEvent<HTMLElement>,
    user: UserProfile,
    pinned: boolean
  ) => {
    cancelHoverClose();
    const rect = e.currentTarget.getBoundingClientRect();
    const top = Math.min(rect.bottom + 8, window.innerHeight - 320);
    const left = Math.max(16, Math.min(rect.left - 24, window.innerWidth - 340));
    setAssetsInfoPopup(null);
    setUserInfoPopup((prev) => {
      if (pinned && prev?.pinned && prev.user.id === user.id) {
        return null;
      }
      return { user, top, left, pinned };
    });
  };

  const openAssetsInfoPopup = (
    e: React.MouseEvent<HTMLElement>,
    user: UserProfile
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const top = Math.min(rect.bottom + 8, window.innerHeight - 300);
    const left = Math.max(16, Math.min(rect.left - 80, window.innerWidth - 350));
    setUserInfoPopup(null);
    setAssetsInfoPopup((prev) =>
      prev?.user.id === user.id ? null : { user, top, left }
    );
  };

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return store.users.filter((u) => {
      const matchesQuery =
        !q ||
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q) ||
        u.company.toLowerCase().includes(q) ||
        u.employeeId.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q) ||
        u.jobTitle.toLowerCase().includes(q);
      const matchesRole = roleFilter === "all" || u.roleId === roleFilter;
      const matchesStatus = statusFilter === "all" || u.status === statusFilter;
      return matchesQuery && matchesRole && matchesStatus;
    });
  }, [store.users, searchQuery, roleFilter, statusFilter]);

  const previewEmployeeId = useMemo(
    () => generateEmployeeId(newUserForm.company, store.users),
    [newUserForm.company, store.users]
  );

  const openAddUserModal = () => {
    setNewUserForm({
      fullName: "",
      phone: "",
      email: "",
      company: store.masters.companies[0] ?? "",
      jobTitle: store.masters.jobDesignations[0] ?? "",
      department: store.masters.departments[0] ?? "",
      location: store.masters.locations[0] ?? "",
      roleId:
        store.roles.find((r) => r.name === "Standard User")?.id ??
        store.roles[0]?.id ??
        "",
      status: "Active",
      avatarColor:
        BADGE_COLORS[store.users.length % BADGE_COLORS.length] ?? "#4F46E5",
      avatarUrl: undefined,
      bio: "",
    });
    setShowAddUser(true);
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserForm.fullName.trim() || !newUserForm.phone.trim()) {
      pushToast({
        title: "Missing required details",
        description: "Full Name and WhatsApp No are required.",
        variant: "error",
      });
      return;
    }
    if (!newUserForm.avatarUrl && !newUserForm.avatarColor) {
      pushToast({
        title: "Avatar selection required",
        description:
          "Please choose a profile picture or select a badge color.",
        variant: "error",
      });
      return;
    }
    const res = await addUser({
      ...newUserForm,
      avatarColor: newUserForm.avatarColor || "#4F46E5",
    });
    if (res.ok) {
      setShowAddUser(false);
    }
  };

  const handleSaveEditedUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    if (!editingUser.fullName.trim() || !editingUser.phone.trim()) {
      pushToast({
        title: "Missing required details",
        description: "Full Name and WhatsApp No are required.",
        variant: "error",
      });
      return;
    }
    if (!editingUser.avatarUrl && !editingUser.avatarColor) {
      pushToast({
        title: "Avatar selection required",
        description:
          "Please choose a profile picture or select a badge color.",
        variant: "error",
      });
      return;
    }
    const res = await updateUserProfile(editingUser.id, {
      ...editingUser,
      avatarColor: editingUser.avatarColor || "#4F46E5",
    });
    if (res.ok) {
      setEditingUser(null);
    }
  };

  const openCreateRoleModal = () => {
    setRoleForm({
      name: "",
      description: "",
      color: "indigo",
      permissions: ["assets.view", "users.view"],
    });
    setRoleModalMode("create");
  };

  const openEditRoleModal = (role: RoleDefinition) => {
    setRoleForm({
      id: role.id,
      name: role.name,
      description: role.description,
      color: role.color,
      permissions: [...role.permissions],
    });
    setRoleModalMode("edit");
  };

  const toggleRolePermission = (perm: PermissionKey) => {
    setRoleForm((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(perm)
        ? prev.permissions.filter((p) => p !== perm)
        : [...prev.permissions, perm],
    }));
  };

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleForm.name.trim()) return;
    const res =
      roleModalMode === "create"
        ? await addRole({
            name: roleForm.name.trim(),
            description: roleForm.description.trim(),
            color: roleForm.color,
            permissions: roleForm.permissions,
          })
        : roleModalMode === "edit" && roleForm.id
        ? await updateRole(roleForm.id, {
            name: roleForm.name.trim(),
            description: roleForm.description.trim(),
            color: roleForm.color,
            permissions: roleForm.permissions,
          })
        : { ok: false };
    if (res.ok) {
      setRoleModalMode(null);
    }
  };

  const handleDeleteRole = async (role: RoleDefinition) => {
    await deleteRole(role.id);
  };

  const selectedAddUserRole = roleMap.get(newUserForm.roleId);
  const activeCount = store.users.filter((u) => u.status === "Active").length;
  const closedCount = store.users.filter((u) => u.status === "Closed").length;

  if (!canAccessSection) {
    return (
      <AppShell
        title="Users & Roles"
        subtitle="Manage team member profiles, add new users with role assignments, and configure access policies."
      >
        <AccessRestricted
          section="Users & Roles"
          roleName={session?.roleName}
        />
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Users & Roles"
      subtitle="Manage team member profiles, add new users with role assignments, and configure access policies."
      actions={
        <div className="flex items-center gap-2.5">
          {canManageRoles && (
            <button
              type="button"
              onClick={openCreateRoleModal}
              className="hidden sm:inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              <ShieldPlus className="h-4 w-4 text-indigo-600" />
              New Role
            </button>
          )}
          {canManageUsers && (
            <button
              type="button"
              onClick={openAddUserModal}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition cursor-pointer"
            >
              <UserPlus className="h-4 w-4" />
              Add User
            </button>
          )}
        </div>
      }
    >
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="rounded-2xl bg-white p-4 sm:p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Directory Users</span>
            <Users className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
            {store.users.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Across {new Set(store.users.map((u) => u.department)).size}{" "}
            departments
          </p>
        </div>

        <div className="rounded-2xl bg-white p-4 sm:p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Active Profiles</span>
            <Check className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
            {activeCount}
          </p>
          <p className="mt-1 text-xs text-emerald-600 font-medium">
            Verified directory access
          </p>
        </div>

        <div className="rounded-2xl bg-white p-4 sm:p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Roles Configured</span>
            <Shield className="h-4 w-4 text-sky-600" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
            {store.roles.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Granular permission sets
          </p>
        </div>

        <div className="rounded-2xl bg-white p-4 sm:p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Closed Profiles</span>
            <KeyRound className="h-4 w-4 text-slate-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
            {closedCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Archived / deactivated
          </p>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div className="inline-flex rounded-xl bg-slate-200/70 p-1">
          {canViewUsers && (
            <button
              type="button"
              onClick={() => setActiveTab("users")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition cursor-pointer ${
                activeTab === "users"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Users className="h-4 w-4" />
              User Directory ({store.users.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveTab("roles")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition cursor-pointer ${
              activeTab === "roles"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Shield className="h-4 w-4" />
            Roles &amp; Permissions ({store.roles.length})
          </button>
        </div>
      </div>

      {/* TAB 1: USER DIRECTORY */}
      {activeTab === "users" && canViewUsers && (
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
          {/* Search & Filters */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-200/80 p-4 sm:p-5 bg-slate-50/50">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, email, employee ID, or department..."
                className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                aria-label="Filter by role"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
              >
                <option value="all">All Roles</option>
                {store.roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by status"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Closed">Closed</option>
              </select>
            </div>
          </div>

          {/* Users Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 pl-5 pr-3">User Profile</th>
                  <th className="py-3.5 px-3">Department / Company / Location</th>
                  <th className="py-3.5 px-3">Assigned Role</th>
                  <th className="py-3.5 px-3">Assigned Assets</th>
                  <th className="py-3.5 px-3">Status</th>
                  <th className="py-3.5 pl-3 pr-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredUsers.map((user) => {
                  const role = roleMap.get(user.roleId);
                  const userAssets = assetsByUser.get(user.id) ?? [];
                  return (
                    <tr
                      key={user.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-4 pl-5 pr-3">
                        <div className="flex items-center gap-3">
                          <InitialsAvatar
                            name={user.fullName}
                            color={user.avatarColor}
                            avatarUrl={user.avatarUrl}
                            size="md"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-slate-900 truncate">
                                {user.fullName}
                              </span>
                              <button
                                type="button"
                                onMouseEnter={(e) =>
                                  openUserInfoPopup(e, user, false)
                                }
                                onMouseLeave={scheduleHoverClose}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openUserInfoPopup(e, user, true);
                                }}
                                aria-label={`View full profile details for ${user.fullName}`}
                                className="inline-flex items-center justify-center rounded-full p-0.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 transition cursor-pointer"
                              >
                                <Info className="h-4 w-4" />
                              </button>
                            </div>
                            <p className="text-xs text-slate-500 truncate mt-0.5">
                              {user.jobTitle || "—"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-3">
                        <p className="font-medium text-slate-800 leading-snug">
                          {user.department}
                        </p>
                        <p className="text-xs text-slate-600 leading-snug mt-0.5">
                          {user.company || "—"}
                        </p>
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
                          <span>{user.location}</span>
                        </p>
                      </td>
                      <td className="py-4 px-3">
                        <RoleBadge role={role} />
                      </td>
                      <td className="py-4 px-3">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 tabular-nums">
                            <Package className="h-3.5 w-3.5 text-slate-500" />
                            {userAssets.length}{" "}
                            {userAssets.length === 1 ? "asset" : "assets"}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openAssetsInfoPopup(e, user);
                            }}
                            aria-label={`View assigned assets for ${user.fullName}`}
                            className="inline-flex items-center justify-center rounded-full p-1 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 transition cursor-pointer"
                          >
                            <Info className="h-4 w-4" />
                          </button>
                          {canCreateEditAssets && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setAssignAssetForUserId(user.id);
                              }}
                              title={`Assign new asset to ${user.fullName}`}
                              aria-label={`Assign new asset to ${user.fullName}`}
                              className="inline-flex items-center justify-center rounded-full bg-indigo-50 p-1 text-indigo-600 hover:bg-indigo-600 hover:text-white transition cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-3">
                        <UserStatusBadge status={user.status} />
                      </td>
                      <td className="py-4 pl-3 pr-5 text-right">
                        {canManageUsers ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingUser({ ...user })}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 transition cursor-pointer"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              Edit Profile
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteUser(user.id)}
                              aria-label={`Remove ${user.fullName}`}
                              className="inline-flex items-center justify-center rounded-lg border border-transparent p-1.5 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">
                            View only
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {filteredUsers.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-12 text-center text-sm text-slate-500"
                    >
                      No user profiles match your current search or filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: ROLES & PERMISSIONS MATRIX */}
      {activeTab === "roles" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200/70 bg-indigo-50/50 p-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Role-Based Access Control (RBAC)
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Define what each role can view, edit, assign, or export across
                Superlite. New roles immediately appear when adding users.
              </p>
            </div>
            {canManageRoles && (
              <button
                type="button"
                onClick={openCreateRoleModal}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Create Custom Role
              </button>
            )}
          </div>

          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
            {store.roles.map((role) => {
              const memberCount = store.users.filter(
                (u) => u.roleId === role.id
              ).length;
              return (
                <div
                  key={role.id}
                  className="flex flex-col justify-between rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <RoleBadge role={role} />
                      <span className="text-xs font-medium text-slate-500 tabular-nums">
                        {memberCount}{" "}
                        {memberCount === 1 ? "member" : "members"}
                      </span>
                    </div>

                    <p className="mt-3 text-xs text-slate-600 leading-relaxed">
                      {role.description}
                    </p>

                    <div className="mt-4 pt-4 border-t border-slate-100">
                      <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                        Permissions ({role.permissions.length}/
                        {PERMISSION_CATALOG.length})
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {role.permissions.map((permKey) => {
                          const meta = PERMISSION_CATALOG.find(
                            (p) => p.key === permKey
                          );
                          return (
                            <span
                              key={permKey}
                              className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                            >
                              {meta?.label ?? permKey}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
                    {canManageRoles ? (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditRoleModal(role)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit Role &amp; Permissions
                        </button>
                        {!role.isSystem ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteRole(role)}
                            className="text-xs font-medium text-rose-600 hover:text-rose-700 cursor-pointer"
                          >
                            Delete
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400">
                            System Role
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-[11px] text-slate-400">
                        {role.isSystem ? "System Role" : "Custom Role"}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MODAL: ADD NEW USER WITH A ROLE */}
      {showAddUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  Add New User with Role
                </h3>
                <p className="text-xs text-slate-500">
                  Create a directory profile and assign their access role.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddUser(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="p-6 space-y-5">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newUserForm.fullName}
                    onChange={(e) =>
                      setNewUserForm((p) => ({ ...p, fullName: e.target.value }))
                    }
                    placeholder="e.g. Jordan Patel"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    WhatsApp No *
                  </label>
                  <input
                    type="tel"
                    required
                    value={newUserForm.phone}
                    onChange={(e) =>
                      setNewUserForm((p) => ({ ...p, phone: e.target.value }))
                    }
                    placeholder="+91 98765 43210"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Email <span className="font-normal text-slate-400">(Optional)</span>
                  </label>
                  <input
                    type="email"
                    value={newUserForm.email}
                    onChange={(e) =>
                      setNewUserForm((p) => ({ ...p, email: e.target.value }))
                    }
                    placeholder="jordan.patel@superlite.io"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Company *
                  </label>
                  <select
                    required
                    value={newUserForm.company}
                    onChange={(e) =>
                      setNewUserForm((p) => ({ ...p, company: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  >
                    {store.masters.companies.map((comp) => (
                      <option key={comp} value={comp}>
                        {comp}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Employee ID
                    </label>
                    <span className="text-[11px] font-medium text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">
                      Auto-generated from Company &amp; Daily Serial
                    </span>
                  </div>
                  <input
                    type="text"
                    readOnly
                    value={previewEmployeeId}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-mono font-semibold text-indigo-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Job Designation
                  </label>
                  <JobDesignationCombobox
                    value={newUserForm.jobTitle}
                    options={store.masters.jobDesignations}
                    onChange={(val) =>
                      setNewUserForm((p) => ({ ...p, jobTitle: val }))
                    }
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Department
                  </label>
                  <select
                    value={newUserForm.department}
                    onChange={(e) =>
                      setNewUserForm((p) => ({
                        ...p,
                        department: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  >
                    {store.masters.departments.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Office / Hub Location
                  </label>
                  <select
                    value={newUserForm.location}
                    onChange={(e) =>
                      setNewUserForm((p) => ({ ...p, location: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  >
                    {store.masters.locations.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Account Status
                  </label>
                  <select
                    value={newUserForm.status}
                    onChange={(e) =>
                      setNewUserForm((p) => ({
                        ...p,
                        status: e.target.value as UserStatus,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="Active">Active</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>
              </div>

              {/* Role Assignment Card */}
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-indigo-800">
                    Assign Role *
                  </label>
                  <select
                    value={newUserForm.roleId}
                    onChange={(e) =>
                      setNewUserForm((p) => ({ ...p, roleId: e.target.value }))
                    }
                    className="rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none"
                  >
                    {store.roles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedAddUserRole && (
                  <div className="text-xs text-slate-600 space-y-2">
                    <p>{selectedAddUserRole.description}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedAddUserRole.permissions.map((perm) => {
                        const meta = PERMISSION_CATALOG.find(
                          (c) => c.key === perm
                        );
                        return (
                          <span
                            key={perm}
                            className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-indigo-700 ring-1 ring-indigo-200"
                          >
                            <Check className="h-3 w-3" />
                            {meta?.label ?? perm}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Profile Picture or Badge Color + Bio */}
              <div className="space-y-4">
                <AvatarPicker
                  name={newUserForm.fullName}
                  avatarColor={newUserForm.avatarColor}
                  avatarUrl={newUserForm.avatarUrl}
                  onChangeColor={(color) =>
                    setNewUserForm((p) => ({ ...p, avatarColor: color }))
                  }
                  onChangeAvatarUrl={(url) =>
                    setNewUserForm((p) => ({ ...p, avatarUrl: url }))
                  }
                  onError={(msg) =>
                    pushToast({
                      title: "Image error",
                      description: msg,
                      variant: "error",
                    })
                  }
                />

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Profile Notes / Bio
                  </label>
                  <textarea
                    rows={2}
                    value={newUserForm.bio}
                    onChange={(e) =>
                      setNewUserForm((p) => ({ ...p, bio: e.target.value }))
                    }
                    placeholder="Optional onboarding notes or responsibilities..."
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddUser(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition cursor-pointer"
                >
                  <UserPlus className="h-4 w-4" />
                  Create User Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SLIDE-OVER DRAWER: EDIT USER PROFILE */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-xl h-full bg-white shadow-2xl overflow-y-auto flex flex-col">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
              <div className="flex items-center gap-3">
                <InitialsAvatar
                  name={editingUser.fullName}
                  color={editingUser.avatarColor}
                  avatarUrl={editingUser.avatarUrl}
                  size="md"
                />
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Edit User Profile
                  </h3>
                  <p className="text-xs text-slate-500 font-mono">
                    {editingUser.employeeId} • Created {editingUser.createdAt}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveEditedUser}
              className="flex-1 p-6 space-y-5"
            >
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingUser.fullName}
                    onChange={(e) =>
                      setEditingUser((p) =>
                        p ? { ...p, fullName: e.target.value } : p
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    WhatsApp No *
                  </label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="tel"
                      required
                      value={editingUser.phone}
                      onChange={(e) =>
                        setEditingUser((p) =>
                          p ? { ...p, phone: e.target.value } : p
                        )
                      }
                      className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Email <span className="font-normal text-slate-400">(Optional)</span>
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="email"
                      value={editingUser.email}
                      onChange={(e) =>
                        setEditingUser((p) =>
                          p ? { ...p, email: e.target.value } : p
                        )
                      }
                      className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Company
                  </label>
                  <select
                    value={editingUser.company}
                    onChange={(e) =>
                      setEditingUser((p) =>
                        p ? { ...p, company: e.target.value } : p
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  >
                    {!store.masters.companies.includes(editingUser.company) &&
                      editingUser.company && (
                        <option value={editingUser.company}>
                          {editingUser.company}
                        </option>
                      )}
                    {store.masters.companies.map((comp) => (
                      <option key={comp} value={comp}>
                        {comp}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Employee ID
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={editingUser.employeeId}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-mono text-slate-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Job Designation
                  </label>
                  <JobDesignationCombobox
                    value={editingUser.jobTitle}
                    options={store.masters.jobDesignations}
                    onChange={(val) =>
                      setEditingUser((p) =>
                        p ? { ...p, jobTitle: val } : p
                      )
                    }
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Department
                  </label>
                  <select
                    value={editingUser.department}
                    onChange={(e) =>
                      setEditingUser((p) =>
                        p ? { ...p, department: e.target.value } : p
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  >
                    {!store.masters.departments.includes(
                      editingUser.department
                    ) &&
                      editingUser.department && (
                        <option value={editingUser.department}>
                          {editingUser.department}
                        </option>
                      )}
                    {store.masters.departments.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Location
                  </label>
                  <select
                    value={editingUser.location}
                    onChange={(e) =>
                      setEditingUser((p) =>
                        p ? { ...p, location: e.target.value } : p
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  >
                    {!store.masters.locations.includes(editingUser.location) &&
                      editingUser.location && (
                        <option value={editingUser.location}>
                          {editingUser.location}
                        </option>
                      )}
                    {store.masters.locations.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Account Status
                  </label>
                  <select
                    value={editingUser.status}
                    onChange={(e) =>
                      setEditingUser((p) =>
                        p ? { ...p, status: e.target.value as UserStatus } : p
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="Active">Active</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>
              </div>

              {/* Role Reassignment */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Assigned Role &amp; Access Level
                </label>
                <select
                  value={editingUser.roleId}
                  onChange={(e) =>
                    setEditingUser((p) =>
                      p ? { ...p, roleId: e.target.value } : p
                    )
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium focus:border-indigo-500 focus:outline-none"
                >
                  {store.roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-slate-500">
                  {roleMap.get(editingUser.roleId)?.description}
                </p>
              </div>

              <AvatarPicker
                name={editingUser.fullName}
                avatarColor={editingUser.avatarColor}
                avatarUrl={editingUser.avatarUrl}
                onChangeColor={(color) =>
                  setEditingUser((p) =>
                    p ? { ...p, avatarColor: color } : p
                  )
                }
                onChangeAvatarUrl={(url) =>
                  setEditingUser((p) =>
                    p ? { ...p, avatarUrl: url } : p
                  )
                }
                onError={(msg) =>
                  pushToast({
                    title: "Image error",
                    description: msg,
                    variant: "error",
                  })
                }
              />

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Bio / Administrative Notes
                </label>
                <textarea
                  rows={3}
                  value={editingUser.bio}
                  onChange={(e) =>
                    setEditingUser((p) =>
                      p ? { ...p, bio: e.target.value } : p
                    )
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              {/* Assigned Assets Snapshot */}
              <div className="rounded-xl border border-slate-200 p-4">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
                  Assets Assigned to {editingUser.fullName}
                </h4>
                {store.assets.filter((a) => a.assignedUserId === editingUser.id)
                  .length === 0 ? (
                  <p className="text-xs text-slate-400">
                    No assets currently checked out to this user.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {store.assets
                      .filter((a) => a.assignedUserId === editingUser.id)
                      .map((asset) => (
                        <li
                          key={asset.id}
                          className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs"
                        >
                          <div>
                            <span className="font-semibold text-slate-800">
                              {asset.name}
                            </span>
                            <span className="ml-2 font-mono text-slate-400">
                              {asset.assetTag}
                            </span>
                          </div>
                          <span className="font-medium text-indigo-600">
                            ₹{asset.purchaseValue.toLocaleString("en-IN")}
                          </span>
                        </li>
                      ))}
                  </ul>
                )}
              </div>

              <div className="sticky bottom-0 flex items-center justify-end gap-3 border-t border-slate-200 bg-white pt-4 pb-2">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition cursor-pointer"
                >
                  Save Profile Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POPUP: USER DETAILS (HOVER OR CLICK INFO ICON) */}
      {(userInfoPopup?.pinned || assetsInfoPopup) && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => {
            setUserInfoPopup(null);
            setAssetsInfoPopup(null);
          }}
        />
      )}

      {userInfoPopup && (
        <div
          onMouseEnter={cancelHoverClose}
          onMouseLeave={scheduleHoverClose}
          style={{ top: userInfoPopup.top, left: userInfoPopup.left }}
          className="fixed z-50 w-80 rounded-2xl bg-white p-4 shadow-2xl ring-1 ring-slate-200 space-y-3"
        >
          <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <InitialsAvatar
                name={userInfoPopup.user.fullName}
                color={userInfoPopup.user.avatarColor}
                avatarUrl={userInfoPopup.user.avatarUrl}
                size="sm"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 truncate">
                  {userInfoPopup.user.fullName}
                </p>
                <p className="text-xs text-slate-500 truncate">
                  {userInfoPopup.user.jobTitle || "—"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setUserInfoPopup(null)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              aria-label="Close user details"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">Employee ID</span>
              <span className="font-mono font-semibold text-indigo-700">
                {userInfoPopup.user.employeeId}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">WhatsApp No</span>
              <span className="font-medium text-slate-900">
                {userInfoPopup.user.phone || "—"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">Email</span>
              <span className="font-medium text-slate-800 truncate max-w-[180px]">
                {userInfoPopup.user.email || "Not provided"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">Role</span>
              <RoleBadge role={roleMap.get(userInfoPopup.user.roleId)} />
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">Status</span>
              <UserStatusBadge status={userInfoPopup.user.status} />
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">Added On</span>
              <span className="text-slate-700">
                {userInfoPopup.user.createdAt}
              </span>
            </div>
            {userInfoPopup.user.bio && (
              <div className="pt-2 border-t border-slate-100">
                <span className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Notes / Bio
                </span>
                <p className="text-slate-600 leading-relaxed">
                  {userInfoPopup.user.bio}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* POPUP: TRACKED ASSETS LIST (CLICK INFO ICON) */}
      {assetsInfoPopup && (
        <div
          style={{ top: assetsInfoPopup.top, left: assetsInfoPopup.left }}
          className="fixed z-50 w-84 rounded-2xl bg-white p-4 shadow-2xl ring-1 ring-slate-200 space-y-3"
        >
          {(() => {
            const list = assetsByUser.get(assetsInfoPopup.user.id) ?? [];
            return (
              <>
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">
                      Total Assets ({list.length})
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Assigned to {assetsInfoPopup.user.fullName}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAssetsInfoPopup(null)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                    aria-label="Close assets popup"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {list.length === 0 ? (
                  <p className="py-3 text-center text-xs text-slate-500">
                    No assets currently assigned to this user.
                  </p>
                ) : (
                  <div className="max-h-60 overflow-y-auto space-y-1.5 pr-0.5">
                    {list.map((asset) => (
                      <Link
                        key={asset.id}
                        href={`/dashboard/assets?tag=${encodeURIComponent(
                          asset.assetTag
                        )}`}
                        onClick={() => setAssetsInfoPopup(null)}
                        className="group flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 hover:border-indigo-300 hover:bg-indigo-50/60 transition"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 group-hover:text-indigo-700 truncate">
                            {asset.name}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="font-mono text-[11px] text-indigo-600">
                              {asset.assetTag}
                            </span>
                            <AssetStatusBadge status={asset.status} />
                          </div>
                        </div>
                        <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-indigo-600 shrink-0" />
                      </Link>
                    ))}
                  </div>
                )}
              </>
            );
          })()}
        </div>
      )}

      {/* MODAL: ASSIGN NEW ASSET TO USER */}
      {assignAssetForUserId && (
        <RegisterAssetModal
          initialAssignedUserId={assignAssetForUserId}
          onClose={() => setAssignAssetForUserId(null)}
        />
      )}

      {/* MODAL: CREATE / EDIT ROLE */}
      {roleModalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  {roleModalMode === "create"
                    ? "Create Custom Role"
                    : "Edit Role & Permissions"}
                </h3>
                <p className="text-xs text-slate-500">
                  Configure role identity and granular access capabilities.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRoleModalMode(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRole} className="p-6 space-y-5">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Role Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={roleForm.name}
                    onChange={(e) =>
                      setRoleForm((p) => ({ ...p, name: e.target.value }))
                    }
                    placeholder="e.g. Regional Procurement Lead"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Badge Theme
                  </label>
                  <select
                    value={roleForm.color}
                    onChange={(e) =>
                      setRoleForm((p) => ({
                        ...p,
                        color: e.target.value as RoleDefinition["color"],
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm capitalize focus:border-indigo-500 focus:outline-none"
                  >
                    {ROLE_COLORS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={roleForm.description}
                  onChange={(e) =>
                    setRoleForm((p) => ({ ...p, description: e.target.value }))
                  }
                  placeholder="Describe what responsibilities this role holds..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
                  Permission Capabilities
                </span>
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {PERMISSION_CATALOG.map((perm) => {
                    const checked = roleForm.permissions.includes(perm.key);
                    return (
                      <label
                        key={perm.key}
                        className={`flex items-start gap-3 rounded-xl border p-3 cursor-pointer transition ${
                          checked
                            ? "border-indigo-300 bg-indigo-50/60"
                            : "border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleRolePermission(perm.key)}
                          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-medium text-slate-900">
                              {perm.label}
                            </span>
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                              {perm.group}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {perm.description}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setRoleModalMode(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition cursor-pointer"
                >
                  {roleModalMode === "create" ? "Create Role" : "Save Role"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
