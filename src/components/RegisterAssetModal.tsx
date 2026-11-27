"use client";

import React, { useState } from "react";
import { ShieldCheck, X } from "lucide-react";
import { AssetImagePicker } from "@/components/AssetImagePicker";
import { AssetStatusAssignmentSelect } from "@/components/AssetStatusAssignmentSelect";
import { useAppStore } from "@/context/AppStoreContext";
import { generateAssetId } from "@/lib/asset-id";
import {
  calculateWarrantyUntil,
  formatLocalIsoDate,
  formatWarrantyDate,
} from "@/lib/warranty";
import { AssetItem } from "@/types/management";

interface RegisterAssetModalProps {
  initialAssignedUserId?: string | null;
  onClose: () => void;
}

export function RegisterAssetModal({
  initialAssignedUserId = null,
  onClose,
}: RegisterAssetModalProps) {
  const { store, addAsset, pushToast } = useAppStore();

  const assignedStatus =
    store.masters.assetStatuses.find((s) => s.toLowerCase() === "assigned") ??
    "Assigned";
  const availableStatus =
    store.masters.assetStatuses.find((s) => s.toLowerCase() === "available") ??
    store.masters.assetStatuses[0] ??
    "Available";

  const [warrantyMonths, setWarrantyMonths] = useState("");
  const [newAsset, setNewAsset] = useState<Omit<AssetItem, "id" | "updatedAt">>(
    () => ({
      assetTag: generateAssetId(),
      name: "",
      category: store.masters.assetTypes[0] ?? "Laptops & Workstations",
      serialNumber: "",
      status: initialAssignedUserId ? assignedStatus : availableStatus,
      assignedUserId: initialAssignedUserId,
      location: "",
      purchaseDate: formatLocalIsoDate(new Date()),
      warrantyUntil: "",
      purchaseValue: 0,
      condition: "Excellent",
      imageUrl: undefined,
      notes: "",
    })
  );

  const computedWarrantyUntil = calculateWarrantyUntil(
    warrantyMonths,
    newAsset.purchaseDate
  );

  const handleCreateAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAsset.name.trim()) return;
    const todayStr = formatLocalIsoDate(new Date());
    const res = await addAsset({
      ...newAsset,
      assetTag: generateAssetId(),
      purchaseDate: todayStr,
      warrantyUntil: calculateWarrantyUntil(warrantyMonths, todayStr),
    });
    if (res.ok) {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <h3 className="text-lg font-semibold text-slate-900">
            Register New Asset
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleCreateAsset} className="p-6 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Asset ID
                </label>
                <span className="text-[10px] font-medium text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">
                  Auto-generated
                </span>
              </div>
              <input
                type="text"
                readOnly
                value={newAsset.assetTag}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-mono font-semibold text-indigo-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Asset Type *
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
                Unique Identification Number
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
                placeholder="Enter serial / UID"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-mono"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Asset Status / Assign to User
              </label>
              <AssetStatusAssignmentSelect
                status={newAsset.status}
                assignedUserId={newAsset.assignedUserId}
                statuses={store.masters.assetStatuses}
                users={store.users}
                onChange={(nextStatus, nextUserId) =>
                  setNewAsset((p) => ({
                    ...p,
                    status: nextStatus,
                    assignedUserId: nextUserId,
                  }))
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

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Location{" "}
                <span className="font-normal text-slate-400">(Optional)</span>
              </label>
              <select
                value={newAsset.location}
                onChange={(e) =>
                  setNewAsset((p) => ({ ...p, location: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
              >
                <option value="">Not specified (Optional)</option>
                {store.masters.locations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Warranty (Months){" "}
                  <span className="font-normal text-slate-400">(Optional)</span>
                </label>
                {computedWarrantyUntil && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-600/20">
                    <ShieldCheck className="h-3 w-3" />
                    Warranty Upto {formatWarrantyDate(computedWarrantyUntil)}
                  </span>
                )}
              </div>
              <input
                type="number"
                min={1}
                step={1}
                value={warrantyMonths}
                onChange={(e) => setWarrantyMonths(e.target.value)}
                placeholder="Warranty up to how many months? (e.g. 12, 24, 36)"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <AssetImagePicker
                imageUrl={newAsset.imageUrl}
                onChange={(url) =>
                  setNewAsset((p) => ({ ...p, imageUrl: url }))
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
                <span className="font-normal text-slate-400">(Optional)</span>
              </label>
              <textarea
                rows={2}
                value={newAsset.notes}
                onChange={(e) =>
                  setNewAsset((p) => ({ ...p, notes: e.target.value }))
                }
                placeholder="Optional notes, condition remarks, or warranty details..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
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
  );
}
