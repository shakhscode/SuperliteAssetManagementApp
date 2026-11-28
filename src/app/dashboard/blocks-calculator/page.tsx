"use client";

import React, { useMemo, useState } from "react";
import {
  Box,
  Boxes,
  Calculator,
  DoorOpen,
  IndianRupee,
  Info,
  Layers,
  Minus,
  Plus,
  RotateCcw,
  Ruler,
  Trash2,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";

type CalculationMode = "room" | "wall" | "floor";

interface DimensionRow {
  id: string;
  length: string;
  height: string;
  quantity: number;
}

interface ComputedDimensionRow extends DimensionRow {
  label: string;
  singleAreaSqFt: number;
  areaSqFt: number;
}

interface FormulaModalInfo {
  title: string;
  formula: string;
  details: string;
}

const SQFT_TO_SQM = 0.09290304;
// Standard AAC block face: 600mm (0.6m) x 200mm (0.2m) = 0.12 sq. m.
const AAC_BLOCK_FACE_AREA_SQM = 0.6 * 0.2;

const AAC_BLOCK_SIZES = [
  { inches: 3, label: "3 Inch", piecesPerCum: 111 },
  { inches: 4, label: "4 Inch", piecesPerCum: 83 },
  { inches: 5, label: "5 Inch", piecesPerCum: 66 },
  { inches: 6, label: "6 Inch", piecesPerCum: 55 },
  { inches: 7, label: "7 Inch", piecesPerCum: 47 },
  { inches: 8, label: "8 Inch", piecesPerCum: 41 },
  { inches: 9, label: "9 Inch", piecesPerCum: 37 },
  { inches: 10, label: "10 Inch", piecesPerCum: 33 },
] as const;

function createInitialRow(prefix: string): DimensionRow {
  return { id: `${prefix}-1`, length: "", height: "", quantity: 1 };
}

function toNonNegativeNumber(value: string): number {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? num : 0;
}

function formatNumber(value: number, decimals = 2): string {
  return value.toLocaleString("en-IN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function computeDimensionMetrics(rows: DimensionRow[], itemPrefix: string) {
  const details: ComputedDimensionRow[] = rows.map((row, index) => {
    const rowLen = toNonNegativeNumber(row.length);
    const rowHeight = toNonNegativeNumber(row.height);
    const singleAreaSqFt = rowLen * rowHeight;
    return {
      ...row,
      label: `${itemPrefix} ${index + 1}`,
      singleAreaSqFt,
      areaSqFt: singleAreaSqFt * row.quantity,
    };
  });

  return {
    details,
    totalCount: details.reduce((sum, r) => sum + r.quantity, 0),
    totalAreaSqFt: details.reduce((sum, r) => sum + r.areaSqFt, 0),
  };
}

function updateRowCollection(
  setter: React.Dispatch<React.SetStateAction<DimensionRow[]>>,
  prefix: string
) {
  return {
    add: () =>
      setter((prev) => [
        ...prev,
        {
          id: `${prefix}-${Date.now()}-${prev.length + 1}`,
          length: "",
          height: "",
          quantity: 1,
        },
      ]),
    updateField: (id: string, field: "length" | "height", value: string) =>
      setter((prev) =>
        prev.map((row) => (row.id === id ? { ...row, [field]: value } : row))
      ),
    adjustQuantity: (id: string, delta: number) =>
      setter((prev) =>
        prev.map((row) =>
          row.id === id
            ? { ...row, quantity: Math.max(1, row.quantity + delta) }
            : row
        )
      ),
    remove: (id: string) =>
      setter((prev) => {
        if (prev.length <= 1) {
          return [{ id: prev[0].id, length: "", height: "", quantity: 1 }];
        }
        return prev.filter((row) => row.id !== id);
      }),
  };
}

function FormulaInfoButton({
  onClick,
  label,
  tone = "light",
}: {
  onClick: () => void;
  label: string;
  tone?: "light" | "dark" | "emerald";
}) {
  const toneClasses =
    tone === "dark"
      ? "text-slate-300 hover:bg-white/15 hover:text-white"
      : tone === "emerald"
      ? "text-emerald-100 hover:bg-white/15 hover:text-white"
      : "text-slate-400 hover:bg-indigo-50 hover:text-indigo-700";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`inline-flex items-center justify-center rounded-full p-1 transition cursor-pointer shrink-0 ${toneClasses}`}
    >
      <Info className="h-3.5 w-3.5" />
    </button>
  );
}

interface DimensionSectionProps {
  title: string;
  itemPrefix: string;
  addLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  rows: ComputedDimensionRow[];
  onAdd: () => void;
  onUpdateField: (id: string, field: "length" | "height", value: string) => void;
  onAdjustQuantity: (id: string, delta: number) => void;
  onRemove: (id: string) => void;
  onOpenFormula: () => void;
  formulaLabel: string;
}

/**
 * Shared mobile-friendly card list for repeatable Length x Height x Count sections (Walls / Openings).
 */
function DimensionSection({
  title,
  itemPrefix,
  addLabel,
  icon: Icon,
  rows,
  onAdd,
  onUpdateField,
  onAdjustQuantity,
  onRemove,
  onOpenFormula,
  formulaLabel,
}: DimensionSectionProps) {
  return (
    <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs p-4 sm:p-6 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-1.5 min-w-0">
          <Icon className="h-4 w-4 text-indigo-600 shrink-0" />
          <h2 className="text-sm sm:text-base font-semibold text-slate-900">
            {title}
          </h2>
          <FormulaInfoButton onClick={onOpenFormula} label={formulaLabel} />
        </div>
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 active:scale-[0.98] transition cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          {addLabel}
        </button>
      </div>

      <div className="space-y-3">
        {rows.map((row, idx) => (
          <div
            key={row.id}
            className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 sm:p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="text-xs font-semibold text-slate-800">
                {itemPrefix} {idx + 1}
              </span>
              <div className="flex items-center gap-2">
                <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
                  <button
                    type="button"
                    onClick={() => onAdjustQuantity(row.id, -1)}
                    disabled={row.quantity <= 1}
                    aria-label={`Decrease quantity for ${itemPrefix} ${idx + 1}`}
                    title="Decrease count"
                    className="px-2.5 py-2 text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="px-3 py-1.5 text-xs font-mono font-semibold text-slate-800 border-x border-slate-200">
                    {row.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => onAdjustQuantity(row.id, 1)}
                    aria-label={`Increase quantity for ${itemPrefix} ${idx + 1}`}
                    title="Increase count for same dimensions"
                    className="px-2.5 py-2 text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <span className="text-xs font-mono font-medium text-slate-700 bg-white px-2.5 py-1.5 rounded-lg ring-1 ring-slate-200">
                  {formatNumber(row.areaSqFt)} sq. ft.
                </span>

                {(rows.length > 1 ||
                  row.length ||
                  row.height ||
                  row.quantity > 1) && (
                  <button
                    type="button"
                    onClick={() => onRemove(row.id)}
                    title={`Remove ${itemPrefix} ${idx + 1}`}
                    aria-label={`Remove ${itemPrefix} ${idx + 1}`}
                    className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              <div>
                <label
                  htmlFor={`${row.id}-length`}
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  Length (ft)
                </label>
                <input
                  id={`${row.id}-length`}
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="any"
                  value={row.length}
                  onChange={(e) =>
                    onUpdateField(row.id, "length", e.target.value)
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-base sm:text-sm font-mono focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor={`${row.id}-height`}
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  Height (ft)
                </label>
                <input
                  id={`${row.id}-height`}
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="any"
                  value={row.height}
                  onChange={(e) =>
                    onUpdateField(row.id, "height", e.target.value)
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-base sm:text-sm font-mono focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function BlocksCalculatorPage() {
  const [mode, setMode] = useState<CalculationMode>("room");
  const [length, setLength] = useState("");
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");
  const [floorLength, setFloorLength] = useState("");
  const [floorWidth, setFloorWidth] = useState("");
  const [walls, setWalls] = useState<DimensionRow[]>(() => [
    createInitialRow("wall"),
  ]);
  const [openings, setOpenings] = useState<DimensionRow[]>(() => [
    createInitialRow("opening"),
  ]);
  const [pricePerCum, setPricePerCum] = useState("");
  const [formulaModal, setFormulaModal] = useState<FormulaModalInfo | null>(
    null
  );

  const wallActions = updateRowCollection(setWalls, "wall");
  const openingActions = updateRowCollection(setOpenings, "opening");

  const handleReset = () => {
    setLength("");
    setWidth("");
    setHeight("");
    setFloorLength("");
    setFloorWidth("");
    setWalls([createInitialRow("wall")]);
    setOpenings([createInitialRow("opening")]);
    setPricePerCum("");
    setFormulaModal(null);
  };

  const metrics = useMemo(() => {
    const l = toNonNegativeNumber(length);
    const w = toNonNegativeNumber(width);
    const h = toNonNegativeNumber(height);
    const fl = toNonNegativeNumber(floorLength);
    const fw = toNonNegativeNumber(floorWidth);
    const unitPricePerCum = toNonNegativeNumber(pricePerCum);

    const totalRoomAreaSqFt = 2 * (l + w) * h;
    const floorAreaSqFt = fl * fw;
    const wallMetrics = computeDimensionMetrics(walls, "Wall");
    const openingMetrics = computeDimensionMetrics(openings, "Door / Window");

    const grossAreaLabel =
      mode === "wall"
        ? "Total Wall Area"
        : mode === "floor"
        ? "Floor Area"
        : "Total Room Area";
    const totalGrossAreaSqFt =
      mode === "wall"
        ? wallMetrics.totalAreaSqFt
        : mode === "floor"
        ? floorAreaSqFt
        : totalRoomAreaSqFt;

    const rawBuildAreaSqFt =
      mode === "floor"
        ? (2 * floorAreaSqFt) / 1.29
        : totalGrossAreaSqFt - openingMetrics.totalAreaSqFt;
    const exceedsGrossArea =
      mode !== "floor" &&
      totalGrossAreaSqFt > 0 &&
      openingMetrics.totalAreaSqFt > totalGrossAreaSqFt;
    const totalBuildAreaSqFt = Math.max(0, rawBuildAreaSqFt);
    const totalBuildAreaSqM = totalBuildAreaSqFt * SQFT_TO_SQM;

    const exactBlocksRequired = totalBuildAreaSqM / AAC_BLOCK_FACE_AREA_SQM;
    const blocksRequired =
      totalBuildAreaSqM > 0 ? Math.ceil(exactBlocksRequired) : 0;

    const sizeBreakdown = AAC_BLOCK_SIZES.map((size) => {
      const rawCum = blocksRequired / size.piecesPerCum;
      const cumRounded = Math.round(rawCum * 100) / 100;
      const totalPrice = cumRounded * unitPricePerCum;
      return {
        ...size,
        cum: cumRounded,
        totalPrice,
      };
    });

    return {
      l,
      w,
      h,
      fl,
      fw,
      floorAreaSqFt,
      unitPricePerCum,
      grossAreaLabel,
      totalGrossAreaSqFt,
      wallDetails: wallMetrics.details,
      totalWallsCount: wallMetrics.totalCount,
      openingDetails: openingMetrics.details,
      totalOpeningsCount: openingMetrics.totalCount,
      totalDoorWindowAreaSqFt: openingMetrics.totalAreaSqFt,
      totalBuildAreaSqFt,
      totalBuildAreaSqM,
      exactBlocksRequired,
      blocksRequired,
      sizeBreakdown,
      exceedsGrossArea,
    };
  }, [
    mode,
    length,
    width,
    height,
    floorLength,
    floorWidth,
    walls,
    openings,
    pricePerCum,
  ]);

  const grossAreaFormulaInfo: FormulaModalInfo =
    mode === "wall"
      ? {
          title: "Total Wall Area (sq. ft.)",
          formula: "Total Wall Area = Sum of (Length × Height × Count)",
          details: `Total across ${metrics.totalWallsCount} wall(s) = ${formatNumber(metrics.totalGrossAreaSqFt)} sq. ft.`,
        }
      : mode === "floor"
      ? {
          title: "Floor Area (sq. ft.)",
          formula: "Floor Area = Length × Width",
          details: `${metrics.fl} × ${metrics.fw} = ${formatNumber(metrics.floorAreaSqFt)} sq. ft.`,
        }
      : {
          title: "Total Room Area (sq. ft.)",
          formula: "Total Room Area = 2 × (Length + Width) × Height",
          details: `2 × (${metrics.l} + ${metrics.w}) × ${metrics.h} = ${formatNumber(metrics.totalGrossAreaSqFt)} sq. ft.`,
        };

  return (
    <AppShell
      title="Blocks Calculator"
      subtitle="Mobile-ready AAC block, CUM & cost estimator."
      actions={
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 active:scale-[0.98] transition cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Reset</span>
        </button>
      }
    >
      <div className="space-y-4 sm:space-y-6">
        {/* Calculation Method Selector */}
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs p-4 sm:p-5">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
            Calculation Method
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {[
              {
                id: "room" as const,
                title: "Calculate by Room Area",
                desc: "Room walls minus openings",
                icon: Box,
              },
              {
                id: "wall" as const,
                title: "Calculate by Wall Area",
                desc: "Multiple walls minus openings",
                icon: Layers,
              },
              {
                id: "floor" as const,
                title: "Calculate by Floor Area",
                desc: "Estimate from floor length & width",
                icon: Ruler,
              },
            ].map((option) => {
              const Icon = option.icon;
              const selected = mode === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setMode(option.id)}
                  className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 text-left active:scale-[0.99] transition cursor-pointer ${
                    selected
                      ? "border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600/20"
                      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60"
                  }`}
                >
                  <div
                    className={`rounded-lg p-2 shrink-0 ${
                      selected
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <span
                      className={`block text-sm font-semibold leading-tight ${
                        selected ? "text-indigo-950" : "text-slate-900"
                      }`}
                    >
                      {option.title}
                    </span>
                    <span className="mt-0.5 block text-xs text-slate-500 leading-snug">
                      {option.desc}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Calculator Sections (Room / Wall / Floor) */}
        <div className="grid lg:grid-cols-12 gap-4 sm:gap-6 items-start">
          {/* Inputs Column */}
          <div className="lg:col-span-7 space-y-4 sm:space-y-6">
            {mode === "room" && (
              <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs p-4 sm:p-6 space-y-3.5">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <h2 className="text-sm sm:text-base font-semibold text-slate-900">
                      Room Dimensions (in ft)
                    </h2>
                    <FormulaInfoButton
                      onClick={() => setFormulaModal(grossAreaFormulaInfo)}
                      label="Show room area formula"
                    />
                  </div>
                  <span className="rounded-lg bg-indigo-50 px-2 py-0.5 text-[11px] font-mono font-semibold text-indigo-700 shrink-0">
                    ft
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
                  <div>
                    <label
                      htmlFor="room-length"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Length (l) <span className="text-slate-400">ft</span>
                    </label>
                    <input
                      id="room-length"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="any"
                      value={length}
                      onChange={(e) => setLength(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-base sm:text-sm font-mono focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="room-width"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Width (w) <span className="text-slate-400">ft</span>
                    </label>
                    <input
                      id="room-width"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="any"
                      value={width}
                      onChange={(e) => setWidth(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-base sm:text-sm font-mono focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="room-height"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Height (h) <span className="text-slate-400">ft</span>
                    </label>
                    <input
                      id="room-height"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="any"
                      value={height}
                      onChange={(e) => setHeight(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-base sm:text-sm font-mono focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {mode === "wall" && (
              <DimensionSection
                title="Walls (in ft)"
                itemPrefix="Wall"
                addLabel="Add Wall"
                icon={Layers}
                rows={metrics.wallDetails}
                onAdd={wallActions.add}
                onUpdateField={wallActions.updateField}
                onAdjustQuantity={wallActions.adjustQuantity}
                onRemove={wallActions.remove}
                onOpenFormula={() =>
                  setFormulaModal({
                    title: "Wall Area Formula",
                    formula: "Wall Area = Length × Height × Count",
                    details:
                      "Each wall's area is summed to compute Total Wall Area. Use the + stepper for identical walls or Add Wall for different sizes.",
                  })
                }
                formulaLabel="Show wall area formula"
              />
            )}

            {mode === "floor" && (
              <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs p-4 sm:p-6 space-y-3.5">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Ruler className="h-4 w-4 text-indigo-600 shrink-0" />
                    <h2 className="text-sm sm:text-base font-semibold text-slate-900">
                      Floor Dimensions (in ft)
                    </h2>
                    <FormulaInfoButton
                      onClick={() =>
                        setFormulaModal({
                          title: "Floor Build Area Formula",
                          formula:
                            "Total Build Area (sq. ft.) = 2 × (Length × Width) ÷ 1.29",
                          details: `2 × (${metrics.fl} × ${metrics.fw}) ÷ 1.29 = ${formatNumber(metrics.totalBuildAreaSqFt)} sq. ft.`,
                        })
                      }
                      label="Show floor build area formula"
                    />
                  </div>
                  <span className="rounded-lg bg-indigo-50 px-2 py-0.5 text-[11px] font-mono font-semibold text-indigo-700 shrink-0">
                    ft
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  <div>
                    <label
                      htmlFor="floor-length"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Floor Length <span className="text-slate-400">ft</span>
                    </label>
                    <input
                      id="floor-length"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="any"
                      value={floorLength}
                      onChange={(e) => setFloorLength(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-base sm:text-sm font-mono focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="floor-width"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Floor Width <span className="text-slate-400">ft</span>
                    </label>
                    <input
                      id="floor-width"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="any"
                      value={floorWidth}
                      onChange={(e) => setFloorWidth(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-base sm:text-sm font-mono focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {mode !== "floor" && (
              <DimensionSection
                title="Door / Window (in ft)"
                itemPrefix="Door / Window"
                addLabel="Add Door / Window"
                icon={DoorOpen}
                rows={metrics.openingDetails}
                onAdd={openingActions.add}
                onUpdateField={openingActions.updateField}
                onAdjustQuantity={openingActions.adjustQuantity}
                onRemove={openingActions.remove}
                onOpenFormula={() =>
                  setFormulaModal({
                    title: "Door / Window Deduction Formula",
                    formula: "Opening Area = Length × Height × Count",
                    details: `Each door/window area is subtracted from ${metrics.grossAreaLabel}. Use the + stepper to count identical doors/windows.`,
                  })
                }
                formulaLabel="Show door or window area formula"
              />
            )}
          </div>

          {/* Output Summary Column */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs p-4 sm:p-6 space-y-3">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Calculator className="h-4 w-4 text-indigo-600" />
                <h2 className="text-sm sm:text-base font-semibold text-slate-900">
                  Area &amp; Blocks Summary
                </h2>
              </div>

              {/* Total Room / Wall / Floor Area */}
              <div className="rounded-xl bg-slate-50 px-3.5 py-3 flex items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1 min-w-0">
                    <p className="text-xs font-medium text-slate-600">
                      {metrics.grossAreaLabel} (sq. ft.)
                    </p>
                    <FormulaInfoButton
                      onClick={() => setFormulaModal(grossAreaFormulaInfo)}
                      label={`Show ${metrics.grossAreaLabel} formula`}
                    />
                  </div>
                  {mode === "wall" && (
                    <p className="text-[11px] text-slate-400">
                      {metrics.totalWallsCount} wall
                      {metrics.totalWallsCount === 1 ? "" : "s"}
                    </p>
                  )}
                </div>
                <p className="text-lg font-bold font-mono text-slate-900 shrink-0">
                  {formatNumber(metrics.totalGrossAreaSqFt)}
                </p>
              </div>

              {/* Door / Window Area */}
              {mode !== "floor" && (
                <div className="rounded-xl bg-amber-50/70 px-3.5 py-3 ring-1 ring-amber-200/70 flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1">
                      <p className="text-xs font-medium text-amber-900">
                        Door / Window Area (sq. ft.)
                      </p>
                      <FormulaInfoButton
                        onClick={() =>
                          setFormulaModal({
                            title: "Door / Window Area (sq. ft.)",
                            formula: "Sum of (Length × Height × Count)",
                            details: `Total across ${metrics.totalOpeningsCount} opening(s) = ${formatNumber(metrics.totalDoorWindowAreaSqFt)} sq. ft.`,
                          })
                        }
                        label="Show Door / Window Area formula"
                      />
                    </div>
                    <p className="text-[11px] text-amber-700/80">
                      {metrics.totalOpeningsCount} opening
                      {metrics.totalOpeningsCount === 1 ? "" : "s"}
                    </p>
                  </div>
                  <p className="text-lg font-bold font-mono text-amber-900 shrink-0">
                    {formatNumber(metrics.totalDoorWindowAreaSqFt)}
                  </p>
                </div>
              )}

              {/* Total Build Area (sq. ft.) */}
              <div className="rounded-xl bg-indigo-50 px-3.5 py-3.5 ring-1 ring-indigo-200 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 min-w-0">
                  <p className="text-xs font-semibold text-indigo-950">
                    Total Build Area (sq. ft.)
                  </p>
                  <FormulaInfoButton
                    onClick={() =>
                      setFormulaModal(
                        mode === "floor"
                          ? {
                              title: "Total Build Area (sq. ft.)",
                              formula: "2 × (Length × Width) ÷ 1.29",
                              details: `2 × (${metrics.fl} × ${metrics.fw}) ÷ 1.29 = ${formatNumber(metrics.totalBuildAreaSqFt)} sq. ft.`,
                            }
                          : {
                              title: "Total Build Area (sq. ft.)",
                              formula: `${metrics.grossAreaLabel} − Door / Window Area`,
                              details: `${formatNumber(metrics.totalGrossAreaSqFt)} − ${formatNumber(metrics.totalDoorWindowAreaSqFt)} = ${formatNumber(metrics.totalBuildAreaSqFt)} sq. ft.`,
                            }
                      )
                    }
                    label="Show Total Build Area in sq. ft. formula"
                  />
                </div>
                <p className="text-xl font-bold font-mono text-indigo-700 shrink-0">
                  {formatNumber(metrics.totalBuildAreaSqFt)}
                </p>
              </div>

              {/* Total Build Area (sq. m.) */}
              <div className="rounded-xl bg-emerald-600 px-3.5 py-3.5 text-white shadow-sm flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 min-w-0">
                  <p className="text-xs font-semibold text-emerald-50">
                    Total Build Area (sq. m.)
                  </p>
                  <FormulaInfoButton
                    onClick={() =>
                      setFormulaModal({
                        title: "Total Build Area (sq. m.)",
                        formula: "Total Build Area (sq. ft.) × 0.09290304",
                        details: `${formatNumber(metrics.totalBuildAreaSqFt)} sq. ft. × 0.09290304 = ${formatNumber(metrics.totalBuildAreaSqM)} sq. m.`,
                      })
                    }
                    label="Show Total Build Area in sq. m. formula"
                    tone="emerald"
                  />
                </div>
                <p className="text-xl sm:text-2xl font-bold font-mono shrink-0">
                  {formatNumber(metrics.totalBuildAreaSqM)}
                </p>
              </div>

              {/* AAC Blocks Required */}
              <div className="rounded-xl bg-slate-900 px-3.5 py-4 text-white shadow-sm flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Boxes className="h-4 w-4 text-indigo-400 shrink-0" />
                  <p className="text-xs font-semibold text-slate-100">
                    AAC Blocks Required (pcs)
                  </p>
                  <FormulaInfoButton
                    onClick={() =>
                      setFormulaModal({
                        title: "Number of AAC Blocks Required",
                        formula: "Total Build Area (sq. m.) ÷ (0.6m × 0.2m)",
                        details: `Standard AAC block face = 600mm × 200mm (0.12 sq. m.). ${formatNumber(metrics.totalBuildAreaSqM)} ÷ 0.12 = ${formatNumber(metrics.exactBlocksRequired)} blocks (rounded up to ${metrics.blocksRequired.toLocaleString("en-IN")}).`,
                      })
                    }
                    label="Show AAC blocks required formula"
                    tone="dark"
                  />
                </div>
                <p className="text-2xl font-bold font-mono text-white shrink-0">
                  {metrics.blocksRequired.toLocaleString("en-IN")}
                </p>
              </div>

              {metrics.exceedsGrossArea && (
                <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 ring-1 ring-rose-200">
                  Door / Window area exceeds {metrics.grossAreaLabel}, so Total
                  Build Area is clamped to 0.00.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* CUM Required by Width (3 Inch to 10 Inch) & Price Calculator */}
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3.5 border-b border-slate-200/80 bg-slate-50/60 p-4 sm:p-6">
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm sm:text-base font-semibold text-slate-900">
                  CUM Required &amp; Price (3 Inch to 10 Inch)
                </h2>
                <FormulaInfoButton
                  onClick={() =>
                    setFormulaModal({
                      title: "CUM & Total Price Formula",
                      formula:
                        "CUM = Blocks Required ÷ Pieces per 1 CUM • Total Price = CUM × Price per CUM",
                      details:
                        'Pieces per 1 CUM by width — 3": 111, 4": 83, 5": 66, 6": 55, 7": 47, 8": 41, 9": 37, 10": 33.',
                    })
                  }
                  label="Show CUM and price calculation formula"
                />
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Based on{" "}
                <span className="font-semibold text-slate-700">
                  {metrics.blocksRequired.toLocaleString("en-IN")} blocks
                </span>
              </p>
            </div>

            <div className="w-full sm:w-64">
              <label
                htmlFor="price-per-cum"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Price per CUM (₹)
              </label>
              <div className="relative">
                <IndianRupee className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  id="price-per-cum"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="any"
                  value={pricePerCum}
                  onChange={(e) => setPricePerCum(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3.5 py-2.5 text-base sm:text-sm font-mono focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Mobile Card List (zero horizontal scroll) */}
          <div className="sm:hidden divide-y divide-slate-100">
            {metrics.sizeBreakdown.map((row) => (
              <div
                key={row.inches}
                className="flex items-center justify-between gap-3 px-4 py-3.5"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {row.label}
                  </p>
                  <p className="text-xs font-mono text-slate-500">
                    {row.piecesPerCum} pcs / CUM
                  </p>
                </div>
                <div className="text-right">
                  <span className="inline-flex items-center rounded-lg bg-indigo-50 px-2.5 py-0.5 text-xs font-mono font-semibold text-indigo-700">
                    {formatNumber(row.cum)} CUM
                  </span>
                  <p className="mt-1 text-sm font-mono font-semibold text-emerald-700">
                    {metrics.unitPricePerCum > 0
                      ? `₹${formatNumber(row.totalPrice)}`
                      : "—"}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop / Tablet Table */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 pl-6 pr-3">Block Width</th>
                  <th className="py-3.5 px-3 text-right">Pieces in 1 CUM</th>
                  <th className="py-3.5 px-3 text-right">CUM Required</th>
                  <th className="py-3.5 pl-3 pr-6 text-right">
                    Total Price (₹)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {metrics.sizeBreakdown.map((row) => (
                  <tr
                    key={row.inches}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3.5 pl-6 pr-3 font-semibold text-slate-900">
                      {row.label}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-slate-600">
                      {row.piecesPerCum} pcs / CUM
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <span className="inline-flex items-center rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-mono font-semibold text-indigo-700">
                        {formatNumber(row.cum)} CUM
                      </span>
                    </td>
                    <td className="py-3.5 pl-3 pr-6 text-right font-mono font-semibold text-slate-900">
                      {metrics.unitPricePerCum > 0 ? (
                        <span className="text-emerald-700">
                          ₹{formatNumber(row.totalPrice)}
                        </span>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Formula Info Popup Modal */}
      {formulaModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
          onClick={() => setFormulaModal(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="formula-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200 overflow-hidden"
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
              <div className="flex items-center gap-2 min-w-0">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 shrink-0">
                  <Info className="h-4 w-4" />
                </div>
                <h3
                  id="formula-modal-title"
                  className="text-sm sm:text-base font-semibold text-slate-900 truncate"
                >
                  {formulaModal.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setFormulaModal(null)}
                aria-label="Close formula popup"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              <div className="rounded-xl bg-indigo-50/80 px-4 py-3 ring-1 ring-indigo-200/80">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 mb-1">
                  Formula
                </p>
                <p className="text-xs sm:text-sm font-mono font-semibold text-indigo-950 leading-relaxed">
                  {formulaModal.formula}
                </p>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {formulaModal.details}
              </p>
            </div>

            <div className="flex justify-end border-t border-slate-100 bg-slate-50/70 px-5 py-3">
              <button
                type="button"
                onClick={() => setFormulaModal(null)}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
