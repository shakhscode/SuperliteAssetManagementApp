"use client";

import React, { useRef } from "react";
import { Camera, Trash2 } from "lucide-react";
import { InitialsAvatar } from "@/components/RoleBadge";
import { resizeImageToDataUrl } from "@/lib/image-utils";

export const BADGE_COLORS = [
  "#4F46E5",
  "#0284C7",
  "#059669",
  "#D97706",
  "#7C3AED",
  "#DB2777",
  "#2563EB",
  "#0F172A",
];

interface AvatarPickerProps {
  name: string;
  avatarColor: string;
  avatarUrl?: string;
  onChangeColor: (color: string) => void;
  onChangeAvatarUrl: (url: string | undefined) => void;
  onError?: (message: string) => void;
}

export function AvatarPicker({
  name,
  avatarColor,
  avatarUrl,
  onChangeColor,
  onChangeAvatarUrl,
  onError,
}: AvatarPickerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      onError?.("Please select a valid image file (PNG, JPG, WebP, or GIF).");
      e.target.value = "";
      return;
    }
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      onChangeAvatarUrl(dataUrl);
    } catch {
      onError?.("Unable to process the selected profile picture.");
    } finally {
      e.target.value = "";
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="block text-xs font-semibold text-slate-700">
            Profile Picture or Badge Color *
          </span>
          <span className="block text-[11px] text-slate-500">
            Upload a photo or select a base badge color.
          </span>
        </div>
        <InitialsAvatar
          name={name || "User"}
          color={avatarColor || "#4F46E5"}
          avatarUrl={avatarUrl}
          size="md"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 transition cursor-pointer"
        >
          <Camera className="h-3.5 w-3.5" />
          {avatarUrl ? "Change Picture" : "Choose Profile Picture"}
        </button>

        {avatarUrl && (
          <button
            type="button"
            onClick={() => onChangeAvatarUrl(undefined)}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 transition cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remove Picture
          </button>
        )}
      </div>

      <div className="pt-1">
        <span className="block text-[11px] font-medium text-slate-500 mb-1.5">
          Badge Color
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {BADGE_COLORS.map((color) => {
            const selected = avatarColor === color;
            return (
              <button
                key={color}
                type="button"
                onClick={() => onChangeColor(selected ? "" : color)}
                className={`h-7 w-7 rounded-full transition cursor-pointer ${
                  selected
                    ? "ring-2 ring-offset-2 ring-indigo-600 scale-110"
                    : "opacity-80 hover:opacity-100"
                }`}
                style={{ backgroundColor: color }}
                aria-label={`Select badge color ${color}`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
