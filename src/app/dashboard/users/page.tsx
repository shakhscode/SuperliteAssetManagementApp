"use client";

import React, { useMemo, useState } from "react";
import {
  Check,
  Edit3,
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
import { AppShell } from "@/components/AppShell";
import {
  InitialsAvatar,
  RoleBadge,
  UserStatusBadge,
} from "@/components/RoleBadge";
import { useAppStore } from "@/context/AppStoreContext";
import { PERMISSION_CATALOG } from "@/lib/seed-data";
import {
  PermissionKey,
  RoleDefinition,
  UserProfile,
  UserStatus,
} from "@/types/management";

const AVATAR_COLORS = [
  "#4F46E5",
  "#0284C7",
  "#059669",
  "#D97706",
  "#7C3AED",
  "#DB2777",
  "#2563EB",
  "#0F172A",
];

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
    addUser,
    updateUserProfile,
    deleteUser,
    addRole,
    updateRole,
    deleteRole,
    pushToast,
  } = useAppStore();

  const [activeTab, setActiveTab] = useState<"users" | "roles">("users");
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Add User Modal state
  const [showAddUser, setShowAddUser] = useState(false);
  const [newUserForm, setNewUserForm] = useState({
    employeeId: "",
    fullName: "",
    email: "",
    phone: "",
    jobTitle: "",
    department: "Operations",
    location: "San Francisco HQ",
    roleId: store.roles[4]?.id ?? store.roles[0]?.id ?? "",
    status: "Active" as UserStatus,
    avatarColor: "#4F46E5",
    bio: "",
  });

  // Edit User Drawer state
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);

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

  const assetCountByUser = useMemo(() => {
    const map = new Map<string, number>();
    store.assets.forEach((a) => {
      if (a.assignedUserId) {
        map.set(a.assignedUserId, (map.get(a.assignedUserId) ?? 0) + 1);
      }
    });
    return map;
  }, [store.assets]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return store.users.filter((u) => {
      const matchesQuery =
        !q ||
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.employeeId.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q) ||
        u.jobTitle.toLowerCase().includes(q);
      const matchesRole = roleFilter === "all" || u.roleId === roleFilter;
      const matchesStatus = statusFilter === "all" || u.status === statusFilter;
      return matchesQuery && matchesRole && matchesStatus;
    });
  }, [store.users, searchQuery, roleFilter, statusFilter]);

  const openAddUserModal = () => {
    const nextNum = 100 + store.users.length + 1;
    setNewUserForm({
      employeeId: `SL-EMP-${nextNum}`,
      fullName: "",
      email: "",
      phone: "",
      jobTitle: "",
      department: "IT Operations",
      location: "San Francisco HQ",
      roleId:
        store.roles.find((r) => r.name === "Standard User")?.id ??
        store.roles[0]?.id ??
        "",
      status: "Active",
      avatarColor:
        AVATAR_COLORS[store.users.length % AVATAR_COLORS.length] ?? "#4F46E5",
      bio: "",
    });
    setShowAddUser(true);
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserForm.fullName.trim() || !newUserForm.email.trim()) return;
    addUser(newUserForm);
    setShowAddUser(false);
  };

  const handleSaveEditedUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    updateUserProfile(editingUser.id, editingUser);
    setEditingUser(null);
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

  const handleSaveRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleForm.name.trim()) return;
    if (roleModalMode === "create") {
      addRole({
        name: roleForm.name.trim(),
        description: roleForm.description.trim(),
        color: roleForm.color,
        permissions: roleForm.permissions,
      });
    } else if (roleModalMode === "edit" && roleForm.id) {
      updateRole(roleForm.id, {
        name: roleForm.name.trim(),
        description: roleForm.description.trim(),
        color: roleForm.color,
        permissions: roleForm.permissions,
      });
    }
    setRoleModalMode(null);
  };

  const handleDeleteRole = (role: RoleDefinition) => {
    const res = deleteRole(role.id);
    if (!res.ok && res.error) {
      pushToast({
        title: "Cannot delete role",
        description: res.error,
        variant: "error",
      });
    }
  };

  const selectedAddUserRole = roleMap.get(newUserForm.roleId);
  const activeCount = store.users.filter((u) => u.status === "Active").length;
  const invitedCount = store.users.filter((u) => u.status === "Invited").length;

  return (
    <AppShell
      title="Users & Roles"
      subtitle="Manage team member profiles, add new users with role assignments, and configure access policies."
      actions={
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={openCreateRoleModal}
            className="hidden sm:inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
          >
            <ShieldPlus className="h-4 w-4 text-indigo-600" />
            New Role
          </button>
          <button
            type="button"
            onClick={openAddUserModal}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition cursor-pointer"
          >
            <UserPlus className="h-4 w-4" />
            Add User
          </button>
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
            <span>Pending Onboarding</span>
            <KeyRound className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
            {invitedCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Awaiting first sign-in
          </p>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div className="inline-flex rounded-xl bg-slate-200/70 p-1">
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
      {activeTab === "users" && (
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
                <option value="Invited">Invited</option>
                <option value="Suspended">Suspended</option>
              </select>
            </div>
          </div>

          {/* Users Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 pl-5 pr-3">User Profile</th>
                  <th className="py-3.5 px-3">Department &amp; Location</th>
                  <th className="py-3.5 px-3">Assigned Role</th>
                  <th className="py-3.5 px-3">Tracked Assets</th>
                  <th className="py-3.5 px-3">Status</th>
                  <th className="py-3.5 pl-3 pr-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredUsers.map((user) => {
                  const role = roleMap.get(user.roleId);
                  const assignedCount = assetCountByUser.get(user.id) ?? 0;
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
                            size="md"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-slate-900 truncate">
                                {user.fullName}
                              </span>
                              <span className="font-mono text-[11px] text-slate-400">
                                {user.employeeId}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 truncate">
                              {user.jobTitle} • {user.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-3">
                        <p className="font-medium text-slate-800">
                          {user.department}
                        </p>
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="h-3 w-3 text-slate-400" />
                          {user.location}
                        </p>
                      </td>
                      <td className="py-4 px-3">
                        <RoleBadge role={role} />
                      </td>
                      <td className="py-4 px-3">
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 tabular-nums">
                          <Package className="h-3.5 w-3.5 text-slate-500" />
                          {assignedCount}{" "}
                          {assignedCount === 1 ? "asset" : "assets"}
                        </span>
                      </td>
                      <td className="py-4 px-3">
                        <UserStatusBadge status={user.status} />
                      </td>
                      <td className="py-4 pl-3 pr-5 text-right">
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
            <button
              type="button"
              onClick={openCreateRoleModal}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Create Custom Role
            </button>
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
                    Work Email *
                  </label>
                  <input
                    type="email"
                    required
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
                    Employee ID
                  </label>
                  <input
                    type="text"
                    value={newUserForm.employeeId}
                    onChange={(e) =>
                      setNewUserForm((p) => ({
                        ...p,
                        employeeId: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={newUserForm.phone}
                    onChange={(e) =>
                      setNewUserForm((p) => ({ ...p, phone: e.target.value }))
                    }
                    placeholder="+1 (415) 555-0192"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Job Title
                  </label>
                  <input
                    type="text"
                    value={newUserForm.jobTitle}
                    onChange={(e) =>
                      setNewUserForm((p) => ({ ...p, jobTitle: e.target.value }))
                    }
                    placeholder="Systems Analyst"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Department
                  </label>
                  <input
                    type="text"
                    value={newUserForm.department}
                    onChange={(e) =>
                      setNewUserForm((p) => ({
                        ...p,
                        department: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Office / Hub Location
                  </label>
                  <input
                    type="text"
                    value={newUserForm.location}
                    onChange={(e) =>
                      setNewUserForm((p) => ({ ...p, location: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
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
                    <option value="Invited">Invited</option>
                    <option value="Suspended">Suspended</option>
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

              {/* Avatar Color + Bio */}
              <div className="space-y-3">
                <div>
                  <span className="block text-xs font-semibold text-slate-700 mb-2">
                    Profile Badge Color
                  </span>
                  <div className="flex items-center gap-2">
                    {AVATAR_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() =>
                          setNewUserForm((p) => ({ ...p, avatarColor: color }))
                        }
                        className={`h-7 w-7 rounded-full transition cursor-pointer ${
                          newUserForm.avatarColor === color
                            ? "ring-2 ring-offset-2 ring-indigo-600 scale-110"
                            : "opacity-80 hover:opacity-100"
                        }`}
                        style={{ backgroundColor: color }}
                        aria-label={`Select color ${color}`}
                      />
                    ))}
                  </div>
                </div>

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
                    Full Name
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
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="email"
                      required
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
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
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
                    Employee ID
                  </label>
                  <input
                    type="text"
                    value={editingUser.employeeId}
                    onChange={(e) =>
                      setEditingUser((p) =>
                        p ? { ...p, employeeId: e.target.value } : p
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Job Title
                  </label>
                  <input
                    type="text"
                    value={editingUser.jobTitle}
                    onChange={(e) =>
                      setEditingUser((p) =>
                        p ? { ...p, jobTitle: e.target.value } : p
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Department
                  </label>
                  <input
                    type="text"
                    value={editingUser.department}
                    onChange={(e) =>
                      setEditingUser((p) =>
                        p ? { ...p, department: e.target.value } : p
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Location
                  </label>
                  <input
                    type="text"
                    value={editingUser.location}
                    onChange={(e) =>
                      setEditingUser((p) =>
                        p ? { ...p, location: e.target.value } : p
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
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
                    <option value="Invited">Invited</option>
                    <option value="Suspended">Suspended</option>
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

              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-2">
                  Avatar Accent Color
                </span>
                <div className="flex items-center gap-2">
                  {AVATAR_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() =>
                        setEditingUser((p) =>
                          p ? { ...p, avatarColor: color } : p
                        )
                      }
                      className={`h-7 w-7 rounded-full transition cursor-pointer ${
                        editingUser.avatarColor === color
                          ? "ring-2 ring-offset-2 ring-indigo-600 scale-110"
                          : "opacity-80 hover:opacity-100"
                      }`}
                      style={{ backgroundColor: color }}
                      aria-label={`Color ${color}`}
                    />
                  ))}
                </div>
              </div>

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
                            ${asset.purchaseValue.toLocaleString()}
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
