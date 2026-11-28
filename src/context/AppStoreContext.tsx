"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  AdminProfile,
  AppStoreData,
  AssetItem,
  AuthSession,
  MasterCategoryKey,
  RoleDefinition,
  UserProfile,
} from "@/types/management";
import { INITIAL_STORE_DATA } from "@/lib/seed-data";

export type { AuthSession };

export type LoginCredentials =
  | { mode: "user"; username: string; whatsapp: string }
  | { mode: "admin"; email: string; password: string };

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: "success" | "info" | "error";
}

interface ActionResult {
  ok: boolean;
  error?: string;
}

interface AppStoreContextValue {
  hydrated: boolean;
  dbConfigured: boolean;
  store: AppStoreData;
  session: AuthSession | null;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (toast: Omit<ToastMessage, "id">) => void;
  login: (credentials: LoginCredentials) => Promise<ActionResult>;
  logout: () => Promise<void>;
  updateAdminProfile: (updates: Partial<AdminProfile>) => Promise<ActionResult>;
  updateAdminPassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<ActionResult>;
  addUser: (
    user: Omit<UserProfile, "id" | "employeeId" | "createdAt" | "lastActive">
  ) => Promise<ActionResult>;
  updateUserProfile: (
    id: string,
    updates: Partial<UserProfile>
  ) => Promise<ActionResult>;
  deleteUser: (id: string) => Promise<ActionResult>;
  addRole: (role: Omit<RoleDefinition, "id">) => Promise<ActionResult>;
  updateRole: (
    id: string,
    updates: Partial<RoleDefinition>
  ) => Promise<ActionResult>;
  deleteRole: (id: string) => Promise<ActionResult>;
  addAsset: (
    asset: Omit<AssetItem, "id" | "updatedAt">
  ) => Promise<ActionResult>;
  updateAsset: (
    id: string,
    updates: Partial<AssetItem> & {
      historyMeta?: {
        eventType: "edited" | "status" | "transition";
        title?: string;
        remark?: string;
      };
    }
  ) => Promise<ActionResult>;
  deleteAsset: (id: string) => Promise<ActionResult>;
  addMasterItem: (
    category: MasterCategoryKey,
    value: string
  ) => Promise<ActionResult>;
  updateMasterItem: (
    category: MasterCategoryKey,
    oldValue: string,
    newValue: string
  ) => Promise<ActionResult>;
  deleteMasterItem: (
    category: MasterCategoryKey,
    value: string
  ) => Promise<ActionResult>;
  updateAppLogo: (logoUrl: string | undefined) => Promise<ActionResult>;
  applyStoreUpdate: (nextStore: AppStoreData) => void;
}

const AppStoreContext = createContext<AppStoreContextValue | null>(null);

async function apiJson<T>(
  url: string,
  options?: RequestInit
): Promise<{ ok: boolean; data?: T; error?: string }> {
  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options?.headers ?? {}),
      },
    });
    const data = (await res.json().catch(() => ({}))) as T & {
      error?: string;
    };
    if (!res.ok) {
      return {
        ok: false,
        error: data?.error || `Request failed (${res.status})`,
      };
    }
    return { ok: true, data };
  } catch {
    return { ok: false, error: "Network error communicating with server." };
  }
}

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [dbConfigured, setDbConfigured] = useState(true);
  const [store, setStore] = useState<AppStoreData>(INITIAL_STORE_DATA);
  const [session, setSession] = useState<AuthSession | null>(null);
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

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await apiJson<{
        authenticated: boolean;
        dbConfigured: boolean;
        appLogoUrl?: string;
        appFaviconUrl?: string;
        session?: AuthSession;
        store?: AppStoreData;
      }>("/api/bootstrap");

      if (cancelled) return;
      if (res.ok && res.data) {
        setDbConfigured(res.data.dbConfigured);
        if (res.data.authenticated && res.data.store && res.data.session) {
          setStore(res.data.store);
          setSession(res.data.session);
        } else if (res.data.appLogoUrl || res.data.appFaviconUrl) {
          setStore((prev) => ({
            ...prev,
            masters: {
              ...prev.masters,
              appLogoUrl: res.data?.appLogoUrl,
              appFaviconUrl: res.data?.appFaviconUrl,
            },
          }));
        }
      }
      setHydrated(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (credentials: LoginCredentials) => {
    const res = await apiJson<{
      ok: boolean;
      session: AuthSession;
      store: AppStoreData;
    }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    });

    if (!res.ok || !res.data) {
      return { ok: false, error: res.error ?? "Authentication failed." };
    }

    setStore(res.data.store);
    setSession(res.data.session);
    return { ok: true };
  }, []);

  const logout = useCallback(async () => {
    await apiJson("/api/auth/logout", { method: "POST" });
    setSession(null);
  }, []);

  const runMutation = useCallback(
    async (
      url: string,
      method: "POST" | "PUT" | "DELETE",
      body: unknown,
      successToast: { title: string; description?: string; variant?: "success" | "info" }
    ): Promise<ActionResult> => {
      const res = await apiJson<{ ok: boolean; store: AppStoreData }>(url, {
        method,
        body: JSON.stringify(body),
      });
      if (!res.ok || !res.data) {
        pushToast({
          title: "Action failed",
          description: res.error,
          variant: "error",
        });
        return { ok: false, error: res.error };
      }
      setStore(res.data.store);
      pushToast({
        title: successToast.title,
        description: successToast.description,
        variant: successToast.variant ?? "success",
      });
      return { ok: true };
    },
    [pushToast]
  );

  const updateAdminProfile = useCallback(
    async (updates: Partial<AdminProfile>) => {
      const res = await apiJson<{ ok: boolean; store: AppStoreData }>(
        "/api/admin-profile",
        {
          method: "PUT",
          body: JSON.stringify(updates),
        }
      );
      if (!res.ok || !res.data) {
        pushToast({
          title: "Save failed",
          description: res.error,
          variant: "error",
        });
        return { ok: false, error: res.error };
      }
      setStore(res.data.store);
      if (updates.email) {
        setSession((prev) =>
          prev ? { ...prev, email: updates.email as string } : prev
        );
      }
      pushToast({
        title: "Admin profile saved",
        description: "Administrator account settings saved to MySQL.",
        variant: "success",
      });
      return { ok: true };
    },
    [pushToast]
  );

  const updateAdminPassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      const res = await apiJson<{ ok: boolean }>(
        "/api/admin-profile/password",
        {
          method: "PUT",
          body: JSON.stringify({ currentPassword, newPassword }),
        }
      );
      if (!res.ok) {
        pushToast({
          title: "Password update failed",
          description: res.error,
          variant: "error",
        });
        return { ok: false, error: res.error };
      }
      pushToast({
        title: "Password updated",
        description: "Your administrator password has been changed.",
        variant: "success",
      });
      return { ok: true };
    },
    [pushToast]
  );

  const addUser = useCallback(
    async (
      userInput: Omit<
        UserProfile,
        "id" | "employeeId" | "createdAt" | "lastActive"
      >
    ) => {
      return runMutation("/api/users", "POST", userInput, {
        title: "New user added",
        description: `${userInput.fullName} saved to directory.`,
      });
    },
    [runMutation]
  );

  const updateUserProfile = useCallback(
    async (id: string, updates: Partial<UserProfile>) => {
      return runMutation(`/api/users/${id}`, "PUT", updates, {
        title: "User profile updated",
        description: "User details and role assignment saved.",
      });
    },
    [runMutation]
  );

  const deleteUser = useCallback(
    async (id: string) => {
      return runMutation(`/api/users/${id}`, "DELETE", {}, {
        title: "User removed",
        description: "Any assigned assets were returned to Available.",
        variant: "info",
      });
    },
    [runMutation]
  );

  const addRole = useCallback(
    async (roleInput: Omit<RoleDefinition, "id">) => {
      return runMutation("/api/roles", "POST", roleInput, {
        title: "Role created",
        description: `${roleInput.name} is now available for assignment.`,
      });
    },
    [runMutation]
  );

  const updateRole = useCallback(
    async (id: string, updates: Partial<RoleDefinition>) => {
      return runMutation(`/api/roles/${id}`, "PUT", updates, {
        title: "Role updated",
        description: "Permission matrix updated.",
      });
    },
    [runMutation]
  );

  const deleteRole = useCallback(
    async (id: string) => {
      return runMutation(`/api/roles/${id}`, "DELETE", {}, {
        title: "Role deleted",
        variant: "info",
      });
    },
    [runMutation]
  );

  const addAsset = useCallback(
    async (assetInput: Omit<AssetItem, "id" | "updatedAt">) => {
      return runMutation("/api/assets", "POST", assetInput, {
        title: "Asset registered",
        description: `${assetInput.assetTag} added to inventory.`,
      });
    },
    [runMutation]
  );

  const updateAsset = useCallback(
    async (
      id: string,
      updates: Partial<AssetItem> & {
        historyMeta?: {
          eventType: "edited" | "status" | "transition";
          title?: string;
          remark?: string;
        };
      }
    ) => {
      return runMutation(`/api/assets/${id}`, "PUT", updates, {
        title: "Asset updated",
        description: "Tracking status and history saved.",
      });
    },
    [runMutation]
  );

  const deleteAsset = useCallback(
    async (id: string) => {
      return runMutation(`/api/assets/${id}`, "DELETE", {}, {
        title: "Asset removed",
        variant: "info",
      });
    },
    [runMutation]
  );

  const addMasterItem = useCallback(
    async (category: MasterCategoryKey, value: string) => {
      return runMutation("/api/masters", "POST", { category, value }, {
        title: "Master item added",
        description: `"${value.trim()}" is now available globally.`,
      });
    },
    [runMutation]
  );

  const updateMasterItem = useCallback(
    async (category: MasterCategoryKey, oldValue: string, newValue: string) => {
      return runMutation(
        "/api/masters",
        "PUT",
        { category, oldValue, newValue },
        {
          title: "Master item updated",
          description: `Renamed "${oldValue}" to "${newValue.trim()}".`,
        }
      );
    },
    [runMutation]
  );

  const deleteMasterItem = useCallback(
    async (category: MasterCategoryKey, value: string) => {
      return runMutation("/api/masters", "DELETE", { category, value }, {
        title: "Master item removed",
        description: `Removed "${value}".`,
        variant: "info",
      });
    },
    [runMutation]
  );

  const updateAppLogo = useCallback(
    async (logoUrl: string | undefined) => {
      return runMutation(
        "/api/masters/logo",
        "PUT",
        { logoUrl: logoUrl ?? null },
        {
          title: logoUrl ? "App logo updated" : "Default logo restored",
          description: "Updated branding across login and navigation.",
        }
      );
    },
    [runMutation]
  );

  useEffect(() => {
    const favicon = store.masters.appFaviconUrl || "/api/branding/favicon";
    let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.href = favicon;
  }, [store.masters.appFaviconUrl]);

  const applyStoreUpdate = useCallback((nextStore: AppStoreData) => {
    setStore(nextStore);
  }, []);

  const value = useMemo<AppStoreContextValue>(
    () => ({
      hydrated,
      dbConfigured,
      store,
      session,
      toasts,
      dismissToast,
      pushToast,
      login,
      logout,
      updateAdminProfile,
      updateAdminPassword,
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
      applyStoreUpdate,
    }),
    [
      hydrated,
      dbConfigured,
      store,
      session,
      toasts,
      dismissToast,
      pushToast,
      login,
      logout,
      updateAdminProfile,
      updateAdminPassword,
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
      applyStoreUpdate,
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
