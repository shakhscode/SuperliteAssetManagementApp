"use client";

import React, { useRef } from "react";
import { Camera, ImageIcon, Trash2 } from "lucide-react";
import { resizeImageToDataUrl } from "@/lib/image-utils";

interface AssetImagePickerProps {
  imageUrl?: string;
  onChange: (url: string | undefined) => void;
  onError?: (message: string) => void;
}

export function AssetImagePicker({
  imageUrl,
  onChange,
  onError,
}: AssetImagePickerProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      onError?.("Please select a valid image file (PNG, JPG, WebP, or GIF).");
      e.target.value = "";
      return;
    }
    try {
      const dataUrl = await resizeImageToDataUrl(file, 480);
      onChange(dataUrl);
    } catch {
      onError?.("Unable to process the selected asset image.");
    } finally {
      e.target.value = "";
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        {imageUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={imageUrl}
            alt="Asset preview"
            className="h-12 w-12 rounded-xl object-cover ring-1 ring-slate-200 bg-white shrink-0"
          />
        ) : (
          <div className="h-12 w-12 rounded-xl bg-white ring-1 ring-slate-200 flex items-center justify-center text-slate-400 shrink-0">
            <ImageIcon className="h-5 w-5" />
          </div>
        )}
        <div>
          <span className="block text-xs font-semibold text-slate-700">
            Asset Image{" "}
            <span className="font-normal text-slate-400">(Optional)</span>
          </span>
          <span className="block text-[11px] text-slate-500">
            Upload a photo of the asset or invoice label.
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 transition cursor-pointer"
        >
          <Camera className="h-3.5 w-3.5" />
          {imageUrl ? "Change Image" : "Upload Image"}
        </button>
        {imageUrl && (
          <button
            type="button"
            onClick={() => onChange(undefined)}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 transition cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remove
          </button>
        )}
      </div>
    </div>
  );
}
