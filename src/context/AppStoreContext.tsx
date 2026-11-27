"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import {
  AdminProfile,
  AppStoreData,
  AssetActivity,
  AssetItem,
  MasterCategoryKey,
  RoleDefinition,
  UserProfile,
} from "@/types/management";
import { INITIAL_STORE_DATA } from "@/lib/seed-data";
import {
  formatLocalDateStamp,
  generateEmployeeId,
} from "@/lib/employee-id";

const STORAGE_KEY = "superlite_asset_mgmt_store_v1";
const AUTH_KEY = "superlite_asset_mgmt_auth_v1";

export interface AuthSession {
  isAuthenticated: boolean;
  email: string;
  accountType: "admin" | "user";
  userId?: string;
  signedInAt: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: "success" | "info" | "error";
}

interface PersistedSnapshot {
  hydrated: boolean;
  store: AppStoreData;
  session: AuthSession | null;
}

const SERVER_SNAPSHOT: PersistedSnapshot = {
  hydrated: false,
  store: INITIAL_STORE_DATA,
  session: null,
};

let clientCache: PersistedSnapshot | null = null;
const listeners = new Set<() => void>();

function readClientSnapshot(): PersistedSnapshot {
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  if (clientCache) return clientCache;

  let store = INITIAL_STORE_DATA;
  let session: AuthSession | null = null;

  try {
    const rawStore = window.localStorage.getItem(STORAGE_KEY);
    if (rawStore) {
      const parsed = JSON.parse(rawStore) as Partial<AppStoreData>;
      if (parsed && parsed.adminProfile && Array.isArray(parsed.users)) {
        store = {
          ...INITIAL_STORE_DATA,
          ...parsed,
          users: parsed.users.map((u) => ({
            ...u,
            company:
              u.company || INITIAL_STORE_DATA.masters.companies[0] || "",
            status:
              (u.status as string) === "Closed" ||
              (u.status as string) === "Suspended"
                ? "Closed"
                : "Active",
          })),
          masters: {
            ...INITIAL_STORE_DATA.masters,
            ...(parsed.masters ?? {}),
          },
        };
      }
    }
    const rawAuth = window.localStorage.getItem(AUTH_KEY);
    if (rawAuth) {
      const parsedAuth = JSON.parse(rawAuth) as AuthSession;
      if (parsedAuth && parsedAuth.isAuthenticated) {
        session = parsedAuth;
      }
    }
  } catch {
    // Fallback safely to seeded store
  }

  clientCache = { hydrated: true, store, session };
  return clientCache;
}

function writeSnapshot(
  updater: (prev: PersistedSnapshot) => PersistedSnapshot
) {
  const prev = readClientSnapshot();
  const next = updater(prev);
  clientCache = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next.store));
      if (next.session) {
        window.localStorage.setItem(AUTH_KEY, JSON.stringify(next.session));
      } else {
        window.localStorage.removeItem(AUTH_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getServerSnapshot(): PersistedSnapshot {
  return SERVER_SNAPSHOT;
}

interface AppStoreContextValue {
  hydrated: boolean;
  store: AppStoreData;
  session: AuthSession | null;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (toast: Omit<ToastMessage, "id">) => void;
  login: (
    email: string,
    password: string
  ) => { ok: boolean; error?: string };
  logout: () => void;
  updateAdminProfile: (updates: Partial<AdminProfile>) => void;
  addUser: (
    user: Omit<UserProfile, "id" | "employeeId" | "createdAt" | "lastActive"> & {
      employeeId?: string;
    }
  ) => UserProfile;
  updateUserProfile: (id: string, updates: Partial<UserProfile>) => void;
  deleteUser: (id: string) => void;
  addRole: (role: Omit<RoleDefinition, "id">) => RoleDefinition;
  updateRole: (id: string, updates: Partial<RoleDefinition>) => void;
  deleteRole: (id: string) => { ok: boolean; error?: string };
  addAsset: (asset: Omit<AssetItem, "id" | "updatedAt">) => AssetItem;
  updateAsset: (id: string, updates: Partial<AssetItem>) => void;
  deleteAsset: (id: string) => void;
  addMasterItem: (
    category: MasterCategoryKey,
    value: string
  ) => { ok: boolean; error?: string };
  updateMasterItem: (
    category: MasterCategoryKey,
    oldValue: string,
    newValue: string
  ) => { ok: boolean; error?: string };
  deleteMasterItem: (
    category: MasterCategoryKey,
    value: string
  ) => { ok: boolean; error?: string };
  updateAppLogo: (logoUrl: string | undefined) => void;
  resetDemoData: () => void;
}

const AppStoreContext = createContext<AppStoreContextValue | null>(null);

function makeActivity(
  actorName: string,
  action: string,
  targetName: string,
  category: AssetActivity["category"],
  detail: string
): AssetActivity {
  return {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: "Just now",
    actorName,
    action,
    targetName,
    category,
    detail,
  };
}

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const snapshot = useSyncExternalStore(
    subscribe,
    readClientSnapshot,
    getServerSnapshot
  );
  const { hydrated, store, session } = snapshot;
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastMessage, "id">) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const login = useCallback((email: string, password: string) => {
    const current = readClientSnapshot();
    const normalizedEmail = email.trim().toLowerCase();
    const adminEmail = current.store.adminProfile.email.trim().toLowerCase();

    if (
      normalizedEmail === adminEmail &&
      password === current.store.adminProfile.password
    ) {
      const nextSession: AuthSession = {
        isAuthenticated: true,
        email: current.store.adminProfile.email,
        accountType: "admin",
        signedInAt: new Date().toISOString(),
      };
      writeSnapshot((prev) => ({
        ...prev,
        session: nextSession,
        store: {
          ...prev.store,
          adminProfile: {
            ...prev.store.adminProfile,
            lastLoginAt: new Date().toISOString(),
          },
          activities: [
            makeActivity(
              prev.store.adminProfile.fullName,
              "Admin Login",
              "Superlite Console",
              "auth",
              `Signed in as ${prev.store.adminProfile.email}`
            ),
            ...prev.store.activities.slice(0, 24),
          ],
        },
      }));
      return { ok: true };
    }

    return {
      ok: false,
      error:
        "Invalid administrator credentials. Use the configured admin email and password.",
    };
  }, []);

  const logout = useCallback(() => {
    writeSnapshot((prev) => ({
      ...prev,
      session: null,
    }));
  }, []);

  const updateAdminProfile = useCallback(
    (updates: Partial<AdminProfile>) => {
      writeSnapshot((prev) => {
        const nextAdmin = {
          ...prev.store.adminProfile,
          ...updates,
          displayTitle: (
            updates.displayTitle ?? prev.store.adminProfile.displayTitle
          ).trim(),
        };
        const existingDesignations = prev.store.masters.jobDesignations;
        const shouldAddDesignation =
          Boolean(nextAdmin.displayTitle) &&
          !existingDesignations.some(
            (d) => d.toLowerCase() === nextAdmin.displayTitle.toLowerCase()
          );
        return {
          ...prev,
          session:
            prev.session && updates.email
              ? { ...prev.session, email: updates.email }
              : prev.session,
          store: {
            ...prev.store,
            masters: shouldAddDesignation
              ? {
                  ...prev.store.masters,
                  jobDesignations: [
                    ...existingDesignations,
                    nextAdmin.displayTitle,
                  ],
                }
              : prev.store.masters,
            adminProfile: nextAdmin,
            activities: [
              makeActivity(
                nextAdmin.fullName,
                "Updated Admin Profile",
                nextAdmin.email,
                "profile",
                "Modified administrator profile or security settings."
              ),
              ...prev.store.activities.slice(0, 24),
            ],
          },
        };
      });
      pushToast({
        title: "Admin profile saved",
        description: "Administrator account settings updated successfully.",
        variant: "success",
      });
    },
    [pushToast]
  );

  const addUser = useCallback(
    (
      userInput: Omit<
        UserProfile,
        "id" | "employeeId" | "createdAt" | "lastActive"
      > & { employeeId?: string }
    ) => {
      const currentUsers = readClientSnapshot().store.users;
      const now = new Date();
      const autoEmployeeId = generateEmployeeId(
        userInput.company,
        currentUsers,
        now
      );
      const trimmedJobTitle = userInput.jobTitle.trim();
      const newUser: UserProfile = {
        ...userInput,
        jobTitle: trimmedJobTitle,
        id: `usr-${Date.now().toString().slice(-5)}`,
        employeeId: autoEmployeeId,
        lastActive:
          userInput.status === "Closed" ? "Closed" : "Just added",
        createdAt: formatLocalDateStamp(now),
      };

      writeSnapshot((prev) => {
        const roleName =
          prev.store.roles.find((r) => r.id === newUser.roleId)?.name ??
          "Custom Role";
        const existingDesignations = prev.store.masters.jobDesignations;
        const shouldAddDesignation =
          Boolean(trimmedJobTitle) &&
          !existingDesignations.some(
            (d) => d.toLowerCase() === trimmedJobTitle.toLowerCase()
          );
        return {
          ...prev,
          store: {
            ...prev.store,
            masters: shouldAddDesignation
              ? {
                  ...prev.store.masters,
                  jobDesignations: [...existingDesignations, trimmedJobTitle],
                }
              : prev.store.masters,
            users: [newUser, ...prev.store.users],
            activities: [
              makeActivity(
                prev.store.adminProfile.fullName,
                "Added User",
                `${newUser.fullName} (${roleName})`,
                "user",
                `ID: ${newUser.employeeId} • Assigned ${roleName} in ${newUser.department}.`
              ),
              ...prev.store.activities.slice(0, 24),
            ],
          },
        };
      });

      pushToast({
        title: "New user added",
        description: `${newUser.fullName} (${newUser.employeeId}) added to directory.`,
        variant: "success",
      });
      return newUser;
    },
    [pushToast]
  );

  const updateUserProfile = useCallback(
    (id: string, updates: Partial<UserProfile>) => {
      writeSnapshot((prev) => {
        const target = prev.store.users.find((u) => u.id === id);
        if (!target) return prev;
        const updatedUser = {
          ...target,
          ...updates,
          jobTitle: (updates.jobTitle ?? target.jobTitle).trim(),
        };
        const roleName =
          prev.store.roles.find((r) => r.id === updatedUser.roleId)?.name ??
          "Role";
        const existingDesignations = prev.store.masters.jobDesignations;
        const shouldAddDesignation =
          Boolean(updatedUser.jobTitle) &&
          !existingDesignations.some(
            (d) => d.toLowerCase() === updatedUser.jobTitle.toLowerCase()
          );
        return {
          ...prev,
          store: {
            ...prev.store,
            masters: shouldAddDesignation
              ? {
                  ...prev.store.masters,
                  jobDesignations: [
                    ...existingDesignations,
                    updatedUser.jobTitle,
                  ],
                }
              : prev.store.masters,
            users: prev.store.users.map((u) => (u.id === id ? updatedUser : u)),
            activities: [
              makeActivity(
                prev.store.adminProfile.fullName,
                "Edited User Profile",
                updatedUser.fullName,
                "user",
                `Updated profile details • Role: ${roleName} • Status: ${updatedUser.status}`
              ),
              ...prev.store.activities.slice(0, 24),
            ],
          },
        };
      });
      pushToast({
        title: "User profile updated",
        description: "User details and role assignment saved.",
        variant: "success",
      });
    },
    [pushToast]
  );

  const deleteUser = useCallback(
    (id: string) => {
      writeSnapshot((prev) => {
        const target = prev.store.users.find((u) => u.id === id);
        return {
          ...prev,
          store: {
            ...prev.store,
            users: prev.store.users.filter((u) => u.id !== id),
            assets: prev.store.assets.map((asset) =>
              asset.assignedUserId === id
                ? {
                    ...asset,
                    assignedUserId: null,
                    status:
                      asset.status === "Assigned" ? "Available" : asset.status,
                    updatedAt: new Date().toISOString().slice(0, 10),
                  }
                : asset
            ),
            activities: target
              ? [
                  makeActivity(
                    prev.store.adminProfile.fullName,
                    "Removed User",
                    target.fullName,
                    "user",
                    "Removed user from directory and unassigned linked assets."
                  ),
                  ...prev.store.activities.slice(0, 24),
                ]
              : prev.store.activities,
          },
        };
      });
      pushToast({
        title: "User removed",
        description: "Any assigned assets were returned to Available.",
        variant: "info",
      });
    },
    [pushToast]
  );

  const addRole = useCallback(
    (roleInput: Omit<RoleDefinition, "id">) => {
      const newRole: RoleDefinition = {
        ...roleInput,
        id: `role-${Date.now().toString().slice(-5)}`,
        isSystem: false,
      };
      writeSnapshot((prev) => ({
        ...prev,
        store: {
          ...prev.store,
          roles: [...prev.store.roles, newRole],
          activities: [
            makeActivity(
              prev.store.adminProfile.fullName,
              "Created Role",
              newRole.name,
              "role",
              `Configured ${newRole.permissions.length} permission rules.`
            ),
            ...prev.store.activities.slice(0, 24),
          ],
        },
      }));
      pushToast({
        title: "Role created",
        description: `${newRole.name} is now available for user assignment.`,
        variant: "success",
      });
      return newRole;
    },
    [pushToast]
  );

  const updateRole = useCallback(
    (id: string, updates: Partial<RoleDefinition>) => {
      writeSnapshot((prev) => {
        const target = prev.store.roles.find((r) => r.id === id);
        if (!target) return prev;
        const updated = { ...target, ...updates };
        return {
          ...prev,
          store: {
            ...prev.store,
            roles: prev.store.roles.map((r) => (r.id === id ? updated : r)),
            activities: [
              makeActivity(
                prev.store.adminProfile.fullName,
                "Updated Role Permissions",
                updated.name,
                "role",
                `Role now has ${updated.permissions.length} enabled permissions.`
              ),
              ...prev.store.activities.slice(0, 24),
            ],
          },
        };
      });
      pushToast({
        title: "Role updated",
        description: "Permission matrix updated.",
        variant: "success",
      });
    },
    [pushToast]
  );

  const deleteRole = useCallback(
    (id: string) => {
      const current = readClientSnapshot().store;
      const inUse = current.users.some((u) => u.roleId === id);
      const role = current.roles.find((r) => r.id === id);
      if (role?.isSystem) {
        return { ok: false, error: "Built-in system roles cannot be deleted." };
      }
      if (inUse) {
        return {
          ok: false,
          error: "Reassign users holding this role before deleting it.",
        };
      }
      writeSnapshot((prev) => ({
        ...prev,
        store: {
          ...prev.store,
          roles: prev.store.roles.filter((r) => r.id !== id),
        },
      }));
      pushToast({
        title: "Role deleted",
        description: role ? `Removed ${role.name}.` : undefined,
        variant: "info",
      });
      return { ok: true };
    },
    [pushToast]
  );

  const addAsset = useCallback(
    (assetInput: Omit<AssetItem, "id" | "updatedAt">) => {
      const newAsset: AssetItem = {
        ...assetInput,
        id: `ast-${Date.now().toString().slice(-5)}`,
        updatedAt: new Date().toISOString().slice(0, 10),
      };
      writeSnapshot((prev) => ({
        ...prev,
        store: {
          ...prev.store,
          assets: [newAsset, ...prev.store.assets],
          activities: [
            makeActivity(
              prev.store.adminProfile.fullName,
              "Registered Asset",
              `${newAsset.assetTag} (${newAsset.name})`,
              "asset",
              `Status: ${newAsset.status} • Location: ${newAsset.location}`
            ),
            ...prev.store.activities.slice(0, 24),
          ],
        },
      }));
      pushToast({
        title: "Asset registered",
        description: `${newAsset.assetTag} added to inventory.`,
        variant: "success",
      });
      return newAsset;
    },
    [pushToast]
  );

  const updateAsset = useCallback(
    (id: string, updates: Partial<AssetItem>) => {
      writeSnapshot((prev) => {
        const target = prev.store.assets.find((a) => a.id === id);
        if (!target) return prev;
        const nextAsset: AssetItem = {
          ...target,
          ...updates,
          updatedAt: new Date().toISOString().slice(0, 10),
        };
        const assignee = nextAsset.assignedUserId
          ? prev.store.users.find((u) => u.id === nextAsset.assignedUserId)
              ?.fullName
          : null;
        return {
          ...prev,
          store: {
            ...prev.store,
            assets: prev.store.assets.map((a) =>
              a.id === id ? nextAsset : a
            ),
            activities: [
              makeActivity(
                prev.store.adminProfile.fullName,
                "Updated Asset",
                `${nextAsset.assetTag} (${nextAsset.name})`,
                "asset",
                assignee
                  ? `${nextAsset.status} • Assigned to ${assignee}`
                  : `${nextAsset.status} • ${nextAsset.location}`
              ),
              ...prev.store.activities.slice(0, 24),
            ],
          },
        };
      });
      pushToast({
        title: "Asset updated",
        description: "Tracking status and custody saved.",
        variant: "success",
      });
    },
    [pushToast]
  );

  const deleteAsset = useCallback(
    (id: string) => {
      writeSnapshot((prev) => {
        const target = prev.store.assets.find((a) => a.id === id);
        return {
          ...prev,
          store: {
            ...prev.store,
            assets: prev.store.assets.filter((a) => a.id !== id),
            activities: target
              ? [
                  makeActivity(
                    prev.store.adminProfile.fullName,
                    "Deleted Asset",
                    `${target.assetTag} (${target.name})`,
                    "asset",
                    "Removed asset record from registry."
                  ),
                  ...prev.store.activities.slice(0, 24),
                ]
              : prev.store.activities,
          },
        };
      });
      pushToast({
        title: "Asset removed",
        variant: "info",
      });
    },
    [pushToast]
  );

  const addMasterItem = useCallback(
    (category: MasterCategoryKey, value: string) => {
      const trimmed = value.trim();
      if (!trimmed) {
        return { ok: false, error: "Entry value cannot be empty." };
      }
      const currentList = readClientSnapshot().store.masters[category] ?? [];
      if (
        currentList.some(
          (item) => item.toLowerCase() === trimmed.toLowerCase()
        )
      ) {
        return { ok: false, error: `"${trimmed}" already exists in this list.` };
      }
      writeSnapshot((prev) => ({
        ...prev,
        store: {
          ...prev.store,
          masters: {
            ...prev.store.masters,
            [category]: [...prev.store.masters[category], trimmed],
          },
          activities: [
            makeActivity(
              prev.store.adminProfile.fullName,
              "Added Master Entry",
              trimmed,
              "profile",
              `Added "${trimmed}" to ${category}.`
            ),
            ...prev.store.activities.slice(0, 24),
          ],
        },
      }));
      pushToast({
        title: "Master item added",
        description: `"${trimmed}" is now available globally.`,
        variant: "success",
      });
      return { ok: true };
    },
    [pushToast]
  );

  const updateMasterItem = useCallback(
    (category: MasterCategoryKey, oldValue: string, newValue: string) => {
      const trimmed = newValue.trim();
      if (!trimmed) {
        return { ok: false, error: "Entry value cannot be empty." };
      }
      const currentList = readClientSnapshot().store.masters[category] ?? [];
      if (
        oldValue.toLowerCase() !== trimmed.toLowerCase() &&
        currentList.some(
          (item) => item.toLowerCase() === trimmed.toLowerCase()
        )
      ) {
        return { ok: false, error: `"${trimmed}" already exists.` };
      }
      writeSnapshot((prev) => ({
        ...prev,
        store: {
          ...prev.store,
          masters: {
            ...prev.store.masters,
            [category]: prev.store.masters[category].map((item) =>
              item === oldValue ? trimmed : item
            ),
          },
          adminProfile: {
            ...prev.store.adminProfile,
            organization:
              category === "companies" &&
              prev.store.adminProfile.organization === oldValue
                ? trimmed
                : prev.store.adminProfile.organization,
            department:
              category === "departments" &&
              prev.store.adminProfile.department === oldValue
                ? trimmed
                : prev.store.adminProfile.department,
            displayTitle:
              category === "jobDesignations" &&
              prev.store.adminProfile.displayTitle === oldValue
                ? trimmed
                : prev.store.adminProfile.displayTitle,
            location:
              category === "locations" &&
              prev.store.adminProfile.location === oldValue
                ? trimmed
                : prev.store.adminProfile.location,
          },
          users: prev.store.users.map((u) => {
            if (category === "companies" && u.company === oldValue) {
              return { ...u, company: trimmed };
            }
            if (category === "departments" && u.department === oldValue) {
              return { ...u, department: trimmed };
            }
            if (category === "jobDesignations" && u.jobTitle === oldValue) {
              return { ...u, jobTitle: trimmed };
            }
            if (category === "locations" && u.location === oldValue) {
              return { ...u, location: trimmed };
            }
            return u;
          }),
          assets: prev.store.assets.map((a) => {
            if (category === "assetTypes" && a.category === oldValue) {
              return { ...a, category: trimmed };
            }
            if (category === "locations" && a.location === oldValue) {
              return { ...a, location: trimmed };
            }
            return a;
          }),
        },
      }));
      pushToast({
        title: "Master item updated",
        description: `Renamed "${oldValue}" to "${trimmed}".`,
        variant: "success",
      });
      return { ok: true };
    },
    [pushToast]
  );

  const deleteMasterItem = useCallback(
    (category: MasterCategoryKey, value: string) => {
      const current = readClientSnapshot().store;
      const inUseByUser = current.users.some((u) => {
        if (category === "companies") return u.company === value;
        if (category === "departments") return u.department === value;
        if (category === "jobDesignations") return u.jobTitle === value;
        if (category === "locations") return u.location === value;
        return false;
      });
      const inUseByAsset = current.assets.some((a) => {
        if (category === "assetTypes") return a.category === value;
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
        return {
          ok: false,
          error: `"${value}" is currently assigned to an existing profile or asset.`,
        };
      }
      writeSnapshot((prev) => ({
        ...prev,
        store: {
          ...prev.store,
          masters: {
            ...prev.store.masters,
            [category]: prev.store.masters[category].filter(
              (item) => item !== value
            ),
          },
        },
      }));
      pushToast({
        title: "Master item removed",
        description: `Removed "${value}".`,
        variant: "info",
      });
      return { ok: true };
    },
    [pushToast]
  );

  const updateAppLogo = useCallback(
    (logoUrl: string | undefined) => {
      writeSnapshot((prev) => ({
        ...prev,
        store: {
          ...prev.store,
          masters: {
            ...prev.store.masters,
            appLogoUrl: logoUrl,
          },
          activities: [
            makeActivity(
              prev.store.adminProfile.fullName,
              logoUrl ? "Updated App Logo" : "Restored Default Logo",
              "Superlite Assets Tracking",
              "profile",
              logoUrl
                ? "Uploaded custom application logo in Master Data."
                : "Restored default application icon."
            ),
            ...prev.store.activities.slice(0, 24),
          ],
        },
      }));
      pushToast({
        title: logoUrl ? "App logo updated" : "Default logo restored",
        description: "Updated branding across login and navigation.",
        variant: "success",
      });
    },
    [pushToast]
  );

  const resetDemoData = useCallback(() => {
    writeSnapshot((prev) => ({
      ...prev,
      store: INITIAL_STORE_DATA,
    }));
    pushToast({
      title: "Demo data restored",
      description:
        "Reset all users, roles, assets, and admin profile to defaults.",
      variant: "info",
    });
  }, [pushToast]);

  const value = useMemo<AppStoreContextValue>(
    () => ({
      hydrated,
      store,
      session,
      toasts,
      dismissToast,
      pushToast,
      login,
      logout,
      updateAdminProfile,
      addUser,
      updateUserProfile,
      deleteUser,
      addRole,
      updateRole,
      deleteRole,
      addAsset,
      updateAsset,
      deleteAsset,
      addMasterItem,
      updateMasterItem,
      deleteMasterItem,
      updateAppLogo,
      resetDemoData,
    }),
    [
      hydrated,
      store,
      session,
      toasts,
      dismissToast,
      pushToast,
      login,
      logout,
      updateAdminProfile,
      addUser,
      updateUserProfile,
      deleteUser,
      addRole,
      updateRole,
      deleteRole,
      addAsset,
      updateAsset,
      deleteAsset,
      addMasterItem,
      updateMasterItem,
      deleteMasterItem,
      updateAppLogo,
      resetDemoData,
    ]
  );

  return (
    <AppStoreContext.Provider value={value}>
      {children}
    </AppStoreContext.Provider>
  );
}

export function useAppStore() {
  const ctx = useContext(AppStoreContext);
  if (!ctx) {
    throw new Error("useAppStore must be used inside AppStoreProvider");
  }
  return ctx;
}
