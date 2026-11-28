"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Activity,
  Briefcase,
  Building,
  Building2,
  Camera,
  Check,
  Edit3,
  Layers,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { AccessRestricted } from "@/components/AccessRestricted";
import { AppLogo } from "@/components/AppLogo";
import { AppShell } from "@/components/AppShell";
import { RoleBadge } from "@/components/RoleBadge";
import { useAppStore } from "@/context/AppStoreContext";
import { resizeImageToDataUrl } from "@/lib/image-utils";
import { hasPermission } from "@/lib/permissions";
import { MasterCategoryKey } from "@/types/management";

const MASTER_TABS: {
  key: MasterCategoryKey;
  label: string;
  singular: string;
  description: string;
  placeholder: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    key: "companies",
    label: "Companies",
    singular: "Company",
    description:
      "Legal entities & companies used in user profiles and auto-generated Employee IDs.",
    placeholder: "e.g. Superlite AAC Blocks Industry",
    icon: Building,
  },
  {
    key: "departments",
    label: "Departments",
    singular: "Department",
    description:
      "Organizational departments fed into user onboarding and profile forms.",
    placeholder: "e.g. Cybersecurity Operations",
    icon: Building2,
  },
  {
    key: "jobDesignations",
    label: "Job Designations",
    singular: "Job Designation",
    description:
      "Standardized job titles and designations selectable across user profiles.",
    placeholder: "e.g. Cloud Security Architect",
    icon: Briefcase,
  },
  {
    key: "assetTypes",
    label: "Asset Types",
    singular: "Asset Type",
    description:
      "Hardware & license classifications used when registering and filtering assets.",
    placeholder: "e.g. Audio & Conferencing Gear",
    icon: Layers,
  },
  {
    key: "assetStatuses",
    label: "Asset Status",
    singular: "Asset Status",
    description:
      "Lifecycle statuses available when registering or tracking assets.",
    placeholder: "e.g. Under Audit",
    icon: Activity,
  },
  {
    key: "locations",
    label: "Locations / Hubs",
    singular: "Location",
    description:
      "Offices, cages, and regional hubs shared across both users and assets.",
    placeholder: "e.g. London Bridge Hub",
    icon: MapPin,
  },
];

export default function MasterDataPage() {
  const {
    store,
    session,
    addMasterItem,
    updateMasterItem,
    deleteMasterItem,
    updateAppLogo,
    pushToast,
  } = useAppStore();

  const canManageMasters = hasPermission(session, "masters.manage");

  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const [activeKey, setActiveKey] = useState<MasterCategoryKey>("companies");
  const [newValue, setNewValue] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");

  const activeTab =
    MASTER_TABS.find((t) => t.key === activeKey) ?? MASTER_TABS[0];

  const authorizedRoles = useMemo(
    () =>
      store.roles.filter((role) =>
        role.permissions.includes("masters.manage")
      ),
    [store.roles]
  );

  const authorizedUsersCount = useMemo(() => {
    const roleIds = new Set(authorizedRoles.map((r) => r.id));
    return store.users.filter((u) => roleIds.has(u.roleId)).length;
  }, [authorizedRoles, store.users]);

  const filteredItems = useMemo(() => {
    const list = store.masters[activeKey] ?? [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter((item) => item.toLowerCase().includes(q));
  }, [store.masters, activeKey, searchQuery]);

  const getUsageCount = (category: MasterCategoryKey, value: string) => {
    if (category === "companies") {
      const count = store.users.filter((u) => u.company === value).length;
      return `${count} ${count === 1 ? "user" : "users"}`;
    }
    if (category === "departments") {
      const count = store.users.filter((u) => u.department === value).length;
      return `${count} ${count === 1 ? "user" : "users"}`;
    }
    if (category === "jobDesignations") {
      const count = store.users.filter((u) => u.jobTitle === value).length;
      return `${count} ${count === 1 ? "user" : "users"}`;
    }
    if (category === "assetTypes") {
      const count = store.assets.filter((a) => a.category === value).length;
      return `${count} ${count === 1 ? "asset" : "assets"}`;
    }
    if (category === "assetStatuses") {
      const count = store.assets.filter((a) => a.status === value).length;
      return `${count} ${count === 1 ? "asset" : "assets"}`;
    }
    const userCount = store.users.filter((u) => u.location === value).length;
    const assetCount = store.assets.filter((a) => a.location === value).length;
    return `${userCount} users • ${assetCount} assets`;
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await addMasterItem(activeKey, newValue);
    if (res.ok) {
      setNewValue("");
    }
  };

  const startEdit = (value: string) => {
    setEditingItem(value);
    setEditingText(value);
  };

  const handleSaveEdit = async (oldValue: string) => {
    const res = await updateMasterItem(activeKey, oldValue, editingText);
    if (res.ok) {
      setEditingItem(null);
      setEditingText("");
    }
  };

  const handleDelete = async (value: string) => {
    await deleteMasterItem(activeKey, value);
  };

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      pushToast({
        title: "Invalid file type",
        description: "Please select a PNG, JPG, WebP, or SVG image.",
        variant: "error",
      });
      e.target.value = "";
      return;
    }
    try {
      if (file.type === "image/svg+xml") {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === "string") {
            updateAppLogo(reader.result);
          }
        };
        reader.readAsDataURL(file);
      } else {
        const dataUrl = await resizeImageToDataUrl(file, 256);
        updateAppLogo(dataUrl);
      }
    } catch {
      pushToast({
        title: "Logo upload failed",
        description: "Unable to process the selected logo image.",
        variant: "error",
      });
    } finally {
      e.target.value = "";
    }
  };

  if (!canManageMasters) {
    return (
      <AppShell
        title="Master Data"
        subtitle="Manage global Departments, Job Designations, Asset Types, and Locations used across user & asset registration."
      >
        <AccessRestricted section="Master Data" roleName={session?.roleName} />
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Master Data"
      subtitle="Manage global Departments, Job Designations, Asset Types, and Locations used across user & asset registration."
    >
      {/* Access Governance Banner */}
      <div className="mb-6 rounded-2xl border border-indigo-200/80 bg-indigo-50/60 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-indigo-600 p-2 text-white shrink-0 mt-0.5">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Global Master Data Access
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Changes made here feed directly into User Registration, Profile
              Editing, and Asset Registration forms. Authorized for Admin and{" "}
              <span className="font-semibold text-slate-800">
                {authorizedUsersCount} assigned directory{" "}
                {authorizedUsersCount === 1 ? "user" : "users"}
              </span>
              .
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {authorizedRoles.map((role) => (
            <RoleBadge key={role.id} role={role} />
          ))}
        </div>
      </div>

      {/* App Logo & Branding Master Card */}
      <div className="mb-6 rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <AppLogo size="md" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Application Logo
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Update the global logo displayed on the Admin Login screen and
              workspace sidebar.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <input
            ref={logoInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            onChange={handleLogoChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => logoInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 transition cursor-pointer"
          >
            <Camera className="h-3.5 w-3.5" />
            {store.masters.appLogoUrl ? "Change App Logo" : "Upload App Logo"}
          </button>
          {store.masters.appLogoUrl && (
            <button
              type="button"
              onClick={() => updateAppLogo(undefined)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Default
            </button>
          )}
        </div>
      </div>

      {/* Category Selector Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
        {MASTER_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = tab.key === activeKey;
          const count = store.masters[tab.key]?.length ?? 0;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setActiveKey(tab.key);
                setEditingItem(null);
                setSearchQuery("");
              }}
              className={`text-left rounded-2xl p-4 sm:p-5 border transition cursor-pointer ${
                active
                  ? "bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/20"
                  : "bg-white text-slate-900 border-slate-200/80 hover:border-indigo-300"
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-xs font-medium ${
                    active ? "text-indigo-100" : "text-slate-500"
                  }`}
                >
                  {tab.label}
                </span>
                <Icon
                  className={`h-4 w-4 ${
                    active ? "text-white" : "text-indigo-600"
                  }`}
                />
              </div>
              <p className="mt-2 text-2xl font-semibold tabular-nums">
                {count}
              </p>
              <p
                className={`mt-1 text-[11px] ${
                  active ? "text-indigo-100" : "text-slate-400"
                }`}
              >
                Configured entries
              </p>
            </button>
          );
        })}
      </div>

      {/* Active Master Table & Add Form */}
      <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="border-b border-slate-200/80 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                {activeTab.label}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {activeTab.description}
              </p>
            </div>

            <div className="relative w-full md:w-64">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Filter ${activeTab.label.toLowerCase()}...`}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Add New Master Entry Form */}
          <form
            onSubmit={handleAdd}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1"
          >
            <input
              type="text"
              required
              value={newValue}
              onChange={(e) => setNewValue(e.target.value)}
              placeholder={activeTab.placeholder}
              className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition cursor-pointer shrink-0"
            >
              <Plus className="h-4 w-4" />
              Add {activeTab.singular}
            </button>
          </form>
        </div>

        {/* Entries List */}
        <div className="divide-y divide-slate-100">
          {filteredItems.map((item) => {
            const isEditing = editingItem === item;
            return (
              <div
                key={item}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 sm:px-6 py-3.5 hover:bg-slate-50/70 transition-colors"
              >
                {isEditing ? (
                  <div className="flex flex-1 items-center gap-2">
                    <input
                      type="text"
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                      className="flex-1 max-w-md rounded-xl border border-indigo-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveEdit(item)}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingItem(null);
                        setEditingText("");
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                      Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-medium text-sm text-slate-900 truncate">
                        {item}
                      </span>
                      <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 tabular-nums">
                        {getUsageCount(activeKey, item)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 transition cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Rename
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        aria-label={`Delete ${item}`}
                        className="inline-flex items-center justify-center rounded-lg border border-transparent p-1.5 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}

          {filteredItems.length === 0 && (
            <div className="py-12 text-center text-sm text-slate-500">
              No {activeTab.label.toLowerCase()} match your filter.
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
