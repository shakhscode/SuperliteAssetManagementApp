"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Edit3,
  MapPin,
  PackagePlus,
  Search,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { AssetStatusBadge } from "@/components/RoleBadge";
import { useAppStore } from "@/context/AppStoreContext";
import { AssetItem, AssetStatus } from "@/types/management";

function AssetsTrackingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tagParam = searchParams.get("tag") ?? "";
  const { store, addAsset, updateAsset, deleteAsset } = useAppStore();

  const [searchQuery, setSearchQuery] = useState(tagParam);
  const [lastSyncedTag, setLastSyncedTag] = useState(tagParam);
  if (tagParam !== lastSyncedTag) {
    setLastSyncedTag(tagParam);
    setSearchQuery(tagParam);
  }
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const [showAddModal, setShowAddModal] = useState(false);
  const [newAsset, setNewAsset] = useState<Omit<AssetItem, "id" | "updatedAt">>(
    {
      assetTag: "",
      name: "",
      category: "Laptops & Workstations",
      serialNumber: "",
      status: "Available",
      assignedUserId: null,
      location: "San Francisco HQ",
      purchaseDate: new Date().toISOString().slice(0, 10),
      warrantyUntil: "2029-11-27",
      purchaseValue: 1800,
      condition: "Excellent",
      notes: "",
    }
  );

  const [editingAsset, setEditingAsset] = useState<AssetItem | null>(null);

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

  const openAddAssetModal = () => {
    const nextNum = 1000 + store.assets.length + 1;
    setNewAsset({
      assetTag: `SL-AST-${nextNum}`,
      name: "",
      category: store.masters.assetTypes[0] ?? "Laptops & Workstations",
      serialNumber: "",
      status: "Available",
      assignedUserId: null,
      location: store.masters.locations[0] ?? "San Francisco HQ",
      purchaseDate: new Date().toISOString().slice(0, 10),
      warrantyUntil: "2029-11-27",
      purchaseValue: 1999,
      condition: "Excellent",
      notes: "",
    });
    setShowAddModal(true);
  };

  const handleCreateAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAsset.name.trim() || !newAsset.assetTag.trim()) return;
    const res = await addAsset({
      ...newAsset,
      status: newAsset.assignedUserId ? "Assigned" : newAsset.status,
    });
    if (res.ok) {
      setShowAddModal(false);
    }
  };

  const handleSaveAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAsset) return;
    const res = await updateAsset(editingAsset.id, editingAsset);
    if (res.ok) {
      setEditingAsset(null);
    }
  };

  return (
    <AppShell
      title="Assets & Tracking"
      subtitle="Register hardware, assign custody to users, and track locations and maintenance lifecycles."
      actions={
        <button
          type="button"
          onClick={openAddAssetModal}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition cursor-pointer"
        >
          <PackagePlus className="h-4 w-4" />
          Register Asset
        </button>
      }
    >
      <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
        {/* Filters */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200/80 p-4 sm:p-5 bg-slate-50/50">
          <div className="relative flex-1 max-w-md flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tag, asset name, serial, location, or assignee..."
                className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            {(searchQuery || tagParam) && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  if (tagParam) router.replace("/dashboard/assets");
                }}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
              >
                Show all
              </button>
            )}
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
              <option value="all">All Statuses</option>
              <option value="Assigned">Assigned</option>
              <option value="Available">Available</option>
              <option value="In Maintenance">In Maintenance</option>
              <option value="Retired">Retired</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 pl-5 pr-3">Asset &amp; Tag</th>
                <th className="py-3.5 px-3">Category &amp; Serial</th>
                <th className="py-3.5 px-3">Custodian</th>
                <th className="py-3.5 px-3">Location</th>
                <th className="py-3.5 px-3">Status</th>
                <th className="py-3.5 px-3 text-right">Value</th>
                <th className="py-3.5 pl-3 pr-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredAssets.map((asset) => {
                const owner = asset.assignedUserId
                  ? userMap.get(asset.assignedUserId)
                  : null;
                return (
                  <tr
                    key={asset.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-4 pl-5 pr-3">
                      <p className="font-semibold text-slate-900">
                        {asset.name}
                      </p>
                      <p className="text-xs font-mono text-indigo-600 mt-0.5">
                        {asset.assetTag}
                      </p>
                    </td>
                    <td className="py-4 px-3">
                      <p className="text-slate-700">{asset.category}</p>
                      <p className="text-xs font-mono text-slate-400">
                        S/N: {asset.serialNumber}
                      </p>
                    </td>
                    <td className="py-4 px-3">
                      {owner ? (
                        <div className="inline-flex items-center gap-1.5 text-slate-800 font-medium">
                          <UserCheck className="h-3.5 w-3.5 text-indigo-600" />
                          {owner.fullName}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">
                          Unassigned
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-3">
                      <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {asset.location}
                      </span>
                    </td>
                    <td className="py-4 px-3">
                      <AssetStatusBadge status={asset.status} />
                    </td>
                    <td className="py-4 px-3 text-right font-mono font-medium text-slate-900">
                      ${asset.purchaseValue.toLocaleString()}
                    </td>
                    <td className="py-4 pl-3 pr-5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingAsset({ ...asset })}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 transition cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Track / Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteAsset(asset.id)}
                          aria-label={`Delete ${asset.assetTag}`}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Asset Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h3 className="text-lg font-semibold text-slate-900">
                Register New Asset
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateAsset} className="p-6 space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Asset Tag *
                  </label>
                  <input
                    type="text"
                    required
                    value={newAsset.assetTag}
                    onChange={(e) =>
                      setNewAsset((p) => ({ ...p, assetTag: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Asset Name / Model *
                  </label>
                  <input
                    type="text"
                    required
                    value={newAsset.name}
                    onChange={(e) =>
                      setNewAsset((p) => ({ ...p, name: e.target.value }))
                    }
                    placeholder='e.g. MacBook Pro 14" M4'
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Asset Type
                  </label>
                  <select
                    value={newAsset.category}
                    onChange={(e) =>
                      setNewAsset((p) => ({
                        ...p,
                        category: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
                  >
                    {store.masters.assetTypes.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Serial Number
                  </label>
                  <input
                    type="text"
                    value={newAsset.serialNumber}
                    onChange={(e) =>
                      setNewAsset((p) => ({
                        ...p,
                        serialNumber: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Assign to User
                  </label>
                  <select
                    value={newAsset.assignedUserId ?? ""}
                    onChange={(e) =>
                      setNewAsset((p) => ({
                        ...p,
                        assignedUserId: e.target.value || null,
                        status: e.target.value ? "Assigned" : "Available",
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
                  >
                    <option value="">Unassigned (In Stock)</option>
                    {store.users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.fullName} ({u.department})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Purchase Value ($)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={newAsset.purchaseValue}
                    onChange={(e) =>
                      setNewAsset((p) => ({
                        ...p,
                        purchaseValue: Number(e.target.value),
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Location
                  </label>
                  <select
                    value={newAsset.location}
                    onChange={(e) =>
                      setNewAsset((p) => ({ ...p, location: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
                  >
                    {store.masters.locations.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                >
                  Register Asset
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit / Track Asset Modal */}
      {editingAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  Update Asset Tracking
                </h3>
                <p className="text-xs font-mono text-indigo-600">
                  {editingAsset.assetTag}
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
                    Asset Name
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
                    Status
                  </label>
                  <select
                    value={editingAsset.status}
                    onChange={(e) =>
                      setEditingAsset((p) =>
                        p
                          ? {
                              ...p,
                              status: e.target.value as AssetStatus,
                              assignedUserId:
                                e.target.value === "Available" ||
                                e.target.value === "Retired"
                                  ? null
                                  : p.assignedUserId,
                            }
                          : p
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
                  >
                    <option value="Assigned">Assigned</option>
                    <option value="Available">Available</option>
                    <option value="In Maintenance">In Maintenance</option>
                    <option value="Retired">Retired</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Assigned Custodian
                  </label>
                  <select
                    value={editingAsset.assignedUserId ?? ""}
                    onChange={(e) =>
                      setEditingAsset((p) =>
                        p
                          ? {
                              ...p,
                              assignedUserId: e.target.value || null,
                              status: e.target.value ? "Assigned" : "Available",
                            }
                          : p
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
                  >
                    <option value="">Unassigned</option>
                    {store.users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.fullName}
                      </option>
                    ))}
                  </select>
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
                    Location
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
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Notes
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
                  Save Asset Changes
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
