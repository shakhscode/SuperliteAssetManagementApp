"use client";

import React, { Suspense, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Edit3,
  History,
  MapPin,
  Package,
  PackagePlus,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import { AccessRestricted } from "@/components/AccessRestricted";
import { AppShell } from "@/components/AppShell";
import { AssetImagePicker } from "@/components/AssetImagePicker";
import { AssetStatusAssignmentSelect } from "@/components/AssetStatusAssignmentSelect";
import { RegisterAssetModal } from "@/components/RegisterAssetModal";
import { AssetStatusBadge } from "@/components/RoleBadge";
import { useAppStore } from "@/context/AppStoreContext";
import { canAccessAssets, hasPermission } from "@/lib/permissions";
import { calculateWarrantyUntil, getWarrantyDisplay } from "@/lib/warranty";
import { AssetItem } from "@/types/management";

function AssetsTrackingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tagParam = searchParams.get("tag") ?? "";
  const { store, session, updateAsset, deleteAsset, pushToast } = useAppStore();

  const canViewAssets = canAccessAssets(session);
  const canCreateEdit = hasPermission(session, "assets.create_edit");
  const canAssign = hasPermission(session, "assets.assign");
  const canRetire = hasPermission(session, "assets.retire");
  const hasAnyRowAction = canCreateEdit || canAssign || canRetire;

  const [searchQuery, setSearchQuery] = useState(tagParam);
  const [lastSyncedTag, setLastSyncedTag] = useState(tagParam);
  if (tagParam !== lastSyncedTag) {
    setLastSyncedTag(tagParam);
    setSearchQuery(tagParam);
  }
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  // Register Asset Modal
  const [showAddModal, setShowAddModal] = useState(false);

  // Edit Asset Modal
  const [editingAsset, setEditingAsset] = useState<AssetItem | null>(null);
  const [editWarrantyMonths, setEditWarrantyMonths] = useState("");

  // Add an Update Modal (only 3 fields: Update Title, Location, Remark)
  const [updateModal, setUpdateModal] = useState<{
    asset: AssetItem;
    title: string;
    location: string;
    remark: string;
  } | null>(null);

  // Change Status Modal
  const [statusModal, setStatusModal] = useState<{
    asset: AssetItem;
    status: string;
    assignedUserId: string | null;
    remark: string;
  } | null>(null);

  // View History Popover (hover or click)
  const [historyPopup, setHistoryPopup] = useState<{
    asset: AssetItem;
    top: number;
    left: number;
    pinned: boolean;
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
      setHistoryPopup((prev) => (prev && !prev.pinned ? null : prev));
    }, 180);
  };

  const openHistoryPopup = (
    e: React.MouseEvent<HTMLElement>,
    asset: AssetItem,
    pinned: boolean
  ) => {
    cancelHoverClose();
    const rect = e.currentTarget.getBoundingClientRect();
    const top = Math.min(rect.bottom + 8, window.innerHeight - 380);
    const left = Math.max(16, Math.min(rect.left - 40, window.innerWidth - 380));
    setHistoryPopup((prev) => {
      if (pinned && prev?.pinned && prev.asset.id === asset.id) {
        return null;
      }
      return { asset, top, left, pinned };
    });
  };

  const userMap = useMemo(
    () => new Map(store.users.map((u) => [u.id, u])),
    [store.users]
  );

  const filteredAssets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return store.assets.filter((asset) => {
      const ownerName = asset.assignedUserId
        ? userMap.get(asset.assignedUserId)?.fullName.toLowerCase() ?? ""
        : "";
      const matchesQuery =
        !q ||
        asset.assetTag.toLowerCase().includes(q) ||
        asset.name.toLowerCase().includes(q) ||
        asset.serialNumber.toLowerCase().includes(q) ||
        asset.location.toLowerCase().includes(q) ||
        ownerName.includes(q);
      const matchesStatus =
        statusFilter === "all" || asset.status === statusFilter;
      const matchesCategory =
        categoryFilter === "all" || asset.category === categoryFilter;
      return matchesQuery && matchesStatus && matchesCategory;
    });
  }, [store.assets, userMap, searchQuery, statusFilter, categoryFilter]);

  const handleSaveAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAsset) return;
    const res = await updateAsset(editingAsset.id, {
      ...editingAsset,
      historyMeta: {
        eventType: "edited",
        title: "Asset Edited",
        remark: editingAsset.notes || "Updated asset details.",
      },
    });
    if (res.ok) {
      setEditingAsset(null);
    }
  };

  const handleSaveUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!updateModal) return;
    const { asset, title, location, remark } = updateModal;
    const res = await updateAsset(asset.id, {
      location,
      notes: remark.trim() || asset.notes,
      historyMeta: {
        eventType: "transition",
        title: title.trim() || "Asset Update",
        remark: remark.trim(),
      },
    });
    if (res.ok) {
      setUpdateModal(null);
    }
  };

  const handleSaveStatusChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusModal) return;
    const { asset, status, assignedUserId, remark } = statusModal;
    const res = await updateAsset(asset.id, {
      status,
      assignedUserId,
      historyMeta: {
        eventType: "status",
        title: "Status Changed",
        remark: remark.trim(),
      },
    });
    if (res.ok) {
      setStatusModal(null);
    }
  };

  const dotColorForEvent = (eventType: string) => {
    if (eventType === "created") return "bg-emerald-500";
    if (eventType === "transition") return "bg-sky-500";
    if (eventType === "status") return "bg-amber-500";
    return "bg-indigo-600";
  };

  const liveHistoryAsset = historyPopup
    ? store.assets.find((a) => a.id === historyPopup.asset.id) ??
      historyPopup.asset
    : null;

  if (!canViewAssets) {
    return (
      <AppShell
        title="Assets & Tracking"
        subtitle="Register hardware, assign custody to users, log updates, and inspect full asset history."
      >
        <AccessRestricted
          section="Assets & Tracking"
          roleName={session?.roleName}
        />
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Assets & Tracking"
      subtitle="Register hardware, assign custody to users, log updates, and inspect full asset history."
      actions={
        canCreateEdit ? (
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition cursor-pointer"
          >
            <PackagePlus className="h-4 w-4" />
            Register Asset
          </button>
        ) : undefined
      }
    >
      <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
        {/* Filters & Result Count */}
        {(() => {
          const hasActiveFilters = Boolean(
            searchQuery.trim() ||
              tagParam ||
              categoryFilter !== "all" ||
              statusFilter !== "all"
          );
          const resetFilters = () => {
            setSearchQuery("");
            setCategoryFilter("all");
            setStatusFilter("all");
            if (tagParam) router.replace("/dashboard/assets");
          };

          return (
            <div className="border-b border-slate-200/80 p-4 sm:p-5 bg-slate-50/50 space-y-3">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search Asset ID, name, UID, or assignee..."
                    className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
                  >
                    <option value="all">All Asset Types</option>
                    {store.masters.assetTypes.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
                  >
                    <option value="all">All Asset Statuses</option>
                    {store.masters.assetStatuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={resetFilters}
                    disabled={!hasActiveFilters}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-45 disabled:cursor-not-allowed transition cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset Filter
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <div className="inline-flex items-center gap-2">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-semibold ring-1 ring-inset tabular-nums ${
                      hasActiveFilters
                        ? "bg-indigo-50 text-indigo-700 ring-indigo-600/20"
                        : "bg-slate-100 text-slate-700 ring-slate-500/20"
                    }`}
                  >
                    {filteredAssets.length}{" "}
                    {filteredAssets.length === 1 ? "result" : "results"}
                  </span>
                  <span>
                    Showing{" "}
                    <span className="font-semibold text-slate-700">
                      {filteredAssets.length}
                    </span>{" "}
                    of{" "}
                    <span className="font-semibold text-slate-700">
                      {store.assets.length}
                    </span>{" "}
                    total {store.assets.length === 1 ? "asset" : "assets"}
                  </span>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 pl-5 pr-3">Asset &amp; ID</th>
                <th className="py-3.5 px-3">Asset Type &amp; UID</th>
                <th className="py-3.5 px-3">Asset Status</th>
                <th className="py-3.5 px-3">Assigned To</th>
                <th className="py-3.5 px-3">Warranty</th>
                <th className="py-3.5 px-3 text-right">Value (₹)</th>
                <th className="py-3.5 pl-3 pr-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredAssets.map((asset) => {
                const owner = asset.assignedUserId
                  ? userMap.get(asset.assignedUserId)
                  : null;
                const warranty = getWarrantyDisplay(asset.warrantyUntil);
                return (
                  <tr
                    key={asset.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-4 pl-5 pr-3">
                      <div className="flex items-center gap-3">
                        {asset.imageUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={asset.imageUrl}
                            alt={asset.name}
                            className="h-10 w-10 rounded-lg object-cover ring-1 ring-slate-200 shrink-0 bg-white"
                          />
                        ) : (
                          <div className="h-10 w-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                            <Package className="h-4 w-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 truncate">
                            {asset.name}
                          </p>
                          <p className="text-xs font-mono text-indigo-600 mt-0.5">
                            {asset.assetTag}
                          </p>
                          {asset.notes && (
                            <p className="text-[11px] text-slate-400 truncate max-w-[220px]">
                              {asset.notes}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-3">
                      <p className="text-slate-700">{asset.category}</p>
                      <p className="text-xs font-mono text-slate-400">
                        UID: {asset.serialNumber || "—"}
                      </p>
                    </td>

                    <td className="py-4 px-3">
                      <div className="flex flex-col items-start gap-1.5">
                        <AssetStatusBadge status={asset.status} />
                        <button
                          type="button"
                          onMouseEnter={(e) => openHistoryPopup(e, asset, false)}
                          onMouseLeave={scheduleHoverClose}
                          onClick={(e) => {
                            e.stopPropagation();
                            openHistoryPopup(e, asset, true);
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:text-indigo-800 cursor-pointer"
                        >
                          <History className="h-3 w-3" />
                          View History
                        </button>
                      </div>
                    </td>

                    <td className="py-4 px-3">
                      {owner ? (
                        <div className="inline-flex items-center gap-1.5 text-slate-800 font-medium">
                          <UserCheck className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                          <span>{owner.fullName}</span>
                        </div>
                      ) : null}
                    </td>

                    <td className="py-4 px-3 whitespace-nowrap">
                      {warranty.state === "active" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                          {warranty.label}
                        </span>
                      )}
                      {warranty.state === "expired" && (
                        <div className="flex flex-col items-start gap-0.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700 ring-1 ring-inset ring-rose-600/20">
                            <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                            Warranty Expired
                          </span>
                          <span className="text-[11px] text-slate-400">
                            Ended {warranty.formattedDate}
                          </span>
                        </div>
                      )}
                      {warranty.state === "none" && (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>

                    <td className="py-4 px-3 text-right font-mono font-medium text-slate-900 whitespace-nowrap">
                      ₹{asset.purchaseValue.toLocaleString("en-IN")}
                    </td>

                    <td className="py-4 pl-3 pr-5 text-right">
                      {hasAnyRowAction ? (
                        <div className="inline-flex flex-nowrap items-center justify-end gap-1.5">
                          {canCreateEdit && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingAsset({ ...asset });
                                  setEditWarrantyMonths("");
                                }}
                                title="Edit Asset"
                                aria-label={`Edit ${asset.assetTag}`}
                                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 transition cursor-pointer"
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setUpdateModal({
                                    asset,
                                    title: "",
                                    location: asset.location,
                                    remark: "",
                                  })
                                }
                                title="Add an Update"
                                aria-label={`Add an Update for ${asset.assetTag}`}
                                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 transition cursor-pointer"
                              >
                                <PlusCircle className="h-4 w-4" />
                              </button>
                            </>
                          )}
                          {canAssign && (
                            <button
                              type="button"
                              onClick={() =>
                                setStatusModal({
                                  asset,
                                  status: asset.status,
                                  assignedUserId: asset.assignedUserId,
                                  remark: "",
                                })
                              }
                              title="Change Status"
                              aria-label={`Change Status for ${asset.assetTag}`}
                              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800 transition cursor-pointer"
                            >
                              <RefreshCw className="h-4 w-4" />
                            </button>
                          )}
                          {canRetire && (
                            <button
                              type="button"
                              onClick={() => deleteAsset(asset.id)}
                              title="Delete Asset"
                              aria-label={`Delete ${asset.assetTag}`}
                              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-400 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">
                          Read only
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filteredAssets.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="py-12 text-center text-sm text-slate-500"
                  >
                    No assets match your current search or filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* VIEW HISTORY TIMELINE POPOVER */}
      {historyPopup?.pinned && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setHistoryPopup(null)}
        />
      )}
      {historyPopup && liveHistoryAsset && (
        <div
          onMouseEnter={cancelHoverClose}
          onMouseLeave={scheduleHoverClose}
          style={{ top: historyPopup.top, left: historyPopup.left }}
          className="fixed z-50 w-96 max-w-[calc(100vw-2rem)] rounded-2xl bg-white p-4 shadow-2xl ring-1 ring-slate-200"
        >
          <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3 mb-3">
            <div className="min-w-0">
              <h4 className="text-sm font-semibold text-slate-900 truncate">
                Asset History
              </h4>
              <p className="text-xs text-slate-500 truncate">
                {liveHistoryAsset.name}{" "}
                <span className="font-mono text-indigo-600">
                  ({liveHistoryAsset.assetTag})
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setHistoryPopup(null)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              aria-label="Close history"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="max-h-72 overflow-y-auto pr-2">
            {(liveHistoryAsset.history ?? []).length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-400">
                No history entries recorded yet.
              </p>
            ) : (
              <div className="relative ml-2 border-l-2 border-slate-200 pl-4 space-y-4 py-1">
                {(liveHistoryAsset.history ?? []).map((entry) => (
                  <div key={entry.id} className="relative">
                    <span
                      className={`absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full ring-2 ring-white ${dotColorForEvent(
                        entry.eventType
                      )}`}
                    />
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900">
                        {entry.title}
                      </span>
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {entry.createdAt}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                      {entry.statusLabel && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700">
                          {entry.statusLabel}
                        </span>
                      )}
                      {entry.assignedToName && (
                        <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-medium text-indigo-700">
                          → {entry.assignedToName}
                        </span>
                      )}
                      {entry.location && (
                        <span className="inline-flex items-center gap-0.5 text-slate-500">
                          <MapPin className="h-3 w-3" />
                          {entry.location}
                        </span>
                      )}
                    </div>
                    {entry.remark && (
                      <p className="mt-1 text-xs text-slate-600 leading-snug">
                        {entry.remark}
                      </p>
                    )}
                    <p className="mt-0.5 text-[10px] text-slate-400">
                      By {entry.actorName}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* REGISTER NEW ASSET MODAL */}
      {showAddModal && (
        <RegisterAssetModal onClose={() => setShowAddModal(false)} />
      )}

      {/* EDIT ASSET MODAL */}
      {editingAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  Edit Asset
                </h3>
                <p className="text-xs font-mono text-indigo-600">
                  Asset ID: {editingAsset.assetTag}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingAsset(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveAsset} className="p-6 space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Asset ID
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={editingAsset.assetTag}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-mono text-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Asset Type
                  </label>
                  <select
                    value={editingAsset.category}
                    onChange={(e) =>
                      setEditingAsset((p) =>
                        p ? { ...p, category: e.target.value } : p
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
                  >
                    {!store.masters.assetTypes.includes(editingAsset.category) &&
                      editingAsset.category && (
                        <option value={editingAsset.category}>
                          {editingAsset.category}
                        </option>
                      )}
                    {store.masters.assetTypes.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Asset Name / Model *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingAsset.name}
                    onChange={(e) =>
                      setEditingAsset((p) =>
                        p ? { ...p, name: e.target.value } : p
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Unique Identification Number
                  </label>
                  <input
                    type="text"
                    value={editingAsset.serialNumber}
                    onChange={(e) =>
                      setEditingAsset((p) =>
                        p ? { ...p, serialNumber: e.target.value } : p
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Asset Status / Assign to User
                  </label>
                  <AssetStatusAssignmentSelect
                    status={editingAsset.status}
                    assignedUserId={editingAsset.assignedUserId}
                    statuses={store.masters.assetStatuses}
                    users={store.users}
                    onChange={(nextStatus, nextUserId) =>
                      setEditingAsset((p) =>
                        p
                          ? {
                              ...p,
                              status: nextStatus,
                              assignedUserId: nextUserId,
                            }
                          : p
                      )
                    }
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Value (₹ Indian Rupees)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editingAsset.purchaseValue}
                    onChange={(e) =>
                      setEditingAsset((p) =>
                        p ? { ...p, purchaseValue: Number(e.target.value) } : p
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Location{" "}
                    <span className="font-normal text-slate-400">
                      (Optional)
                    </span>
                  </label>
                  <select
                    value={editingAsset.location}
                    onChange={(e) =>
                      setEditingAsset((p) =>
                        p ? { ...p, location: e.target.value } : p
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
                  >
                    <option value="">Not specified (Optional)</option>
                    {!store.masters.locations.includes(editingAsset.location) &&
                      editingAsset.location && (
                        <option value={editingAsset.location}>
                          {editingAsset.location}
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
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Warranty (Months){" "}
                    <span className="font-normal text-slate-400">
                      (Optional)
                    </span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    step={1}
                    value={editWarrantyMonths}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditWarrantyMonths(val);
                      setEditingAsset((p) =>
                        p
                          ? {
                              ...p,
                              warrantyUntil: calculateWarrantyUntil(
                                val,
                                p.purchaseDate
                              ),
                            }
                          : p
                      );
                    }}
                    placeholder="Set months (e.g. 12, 24)"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Warranty Upto{" "}
                      <span className="font-normal text-slate-400">
                        (Optional)
                      </span>
                    </label>
                    {editingAsset.warrantyUntil && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditWarrantyMonths("");
                          setEditingAsset((p) =>
                            p ? { ...p, warrantyUntil: "" } : p
                          );
                        }}
                        className="text-[11px] font-medium text-rose-600 hover:underline cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <input
                    type="date"
                    value={editingAsset.warrantyUntil}
                    onChange={(e) => {
                      setEditWarrantyMonths("");
                      setEditingAsset((p) =>
                        p ? { ...p, warrantyUntil: e.target.value } : p
                      );
                    }}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <AssetImagePicker
                    imageUrl={editingAsset.imageUrl}
                    onChange={(url) =>
                      setEditingAsset((p) =>
                        p ? { ...p, imageUrl: url } : p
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
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Remark{" "}
                    <span className="font-normal text-slate-400">
                      (Optional)
                    </span>
                  </label>
                  <textarea
                    rows={2}
                    value={editingAsset.notes}
                    onChange={(e) =>
                      setEditingAsset((p) =>
                        p ? { ...p, notes: e.target.value } : p
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingAsset(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD AN UPDATE MODAL (3 fields: Update Title, Location, Remark) */}
      {updateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Add an Update
                </h3>
                <p className="text-xs text-slate-500">
                  {updateModal.asset.name} ({updateModal.asset.assetTag})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUpdateModal(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveUpdate} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Update Title *
                </label>
                <input
                  type="text"
                  required
                  value={updateModal.title}
                  onChange={(e) =>
                    setUpdateModal((p) =>
                      p ? { ...p, title: e.target.value } : p
                    )
                  }
                  placeholder="e.g. Branch Handover, Inspection, Location Move"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Location{" "}
                  <span className="font-normal text-slate-400">(Optional)</span>
                </label>
                <select
                  value={updateModal.location}
                  onChange={(e) =>
                    setUpdateModal((p) =>
                      p ? { ...p, location: e.target.value } : p
                    )
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
                >
                  <option value="">Not specified (Optional)</option>
                  {!store.masters.locations.includes(updateModal.location) &&
                    updateModal.location && (
                      <option value={updateModal.location}>
                        {updateModal.location}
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Remark{" "}
                  <span className="font-normal text-slate-400">(Optional)</span>
                </label>
                <textarea
                  rows={2}
                  value={updateModal.remark}
                  onChange={(e) =>
                    setUpdateModal((p) =>
                      p ? { ...p, remark: e.target.value } : p
                    )
                  }
                  placeholder="Optional update notes..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setUpdateModal(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                >
                  Save Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CHANGE STATUS MODAL */}
      {statusModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Change Asset Status
                </h3>
                <p className="text-xs text-slate-500">
                  {statusModal.asset.name} ({statusModal.asset.assetTag})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStatusModal(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveStatusChange} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Asset Status / Assign to User
                </label>
                <AssetStatusAssignmentSelect
                  status={statusModal.status}
                  assignedUserId={statusModal.assignedUserId}
                  statuses={store.masters.assetStatuses}
                  users={store.users}
                  onChange={(nextStatus, nextUserId) =>
                    setStatusModal((p) =>
                      p
                        ? {
                            ...p,
                            status: nextStatus,
                            assignedUserId: nextUserId,
                          }
                        : p
                    )
                  }
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Remark{" "}
                  <span className="font-normal text-slate-400">(Optional)</span>
                </label>
                <textarea
                  rows={2}
                  value={statusModal.remark}
                  onChange={(e) =>
                    setStatusModal((p) =>
                      p ? { ...p, remark: e.target.value } : p
                    )
                  }
                  placeholder="Optional reason for status change..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setStatusModal(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                >
                  Update Status
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function AssetsTrackingPage() {
  return (
    <Suspense fallback={null}>
      <AssetsTrackingContent />
    </Suspense>
  );
}
