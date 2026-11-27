"use client";

import React, { useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Plus } from "lucide-react";

interface JobDesignationComboboxProps {
  value: string;
  options: string[];
  onChange: (value: string) => void;
  placeholder?: string;
}

export function JobDesignationCombobox({
  value,
  options,
  onChange,
  placeholder = "Select or type job designation",
}: JobDesignationComboboxProps) {
  const [open, setOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const blurTimeoutRef = useRef<number | null>(null);

  const normalized = value.trim().toLowerCase();

  const exactMatch = useMemo(
    () => options.some((opt) => opt.toLowerCase() === normalized),
    [options, normalized]
  );

  const filteredOptions = useMemo(() => {
    if (showAll || !normalized) return options;
    return options.filter((opt) => opt.toLowerCase().includes(normalized));
  }, [options, normalized, showAll]);

  const handleFocus = () => {
    if (blurTimeoutRef.current) window.clearTimeout(blurTimeoutRef.current);
    setShowAll(true);
    setOpen(true);
  };

  const handleBlur = () => {
    blurTimeoutRef.current = window.setTimeout(() => {
      setOpen(false);
      setShowAll(false);
    }, 150);
  };

  const handleSelect = (option: string) => {
    if (blurTimeoutRef.current) window.clearTimeout(blurTimeoutRef.current);
    onChange(option);
    setOpen(false);
    setShowAll(false);
  };

  return (
    <div className="relative">
      <div className="relative">
        <input
          type="text"
          value={value}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onChange={(e) => {
            onChange(e.target.value);
            setShowAll(false);
            setOpen(true);
          }}
          placeholder={placeholder}
          className="w-full rounded-xl border border-slate-200 bg-white pl-3.5 pr-9 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
        />
        <button
          type="button"
          tabIndex={-1}
          onMouseDown={(e) => {
            e.preventDefault();
            if (open) {
              setOpen(false);
            } else {
              setShowAll(true);
              setOpen(true);
            }
          }}
          aria-label="Toggle job designation options"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
        >
          <ChevronDown className="h-4 w-4" />
        </button>
      </div>

      {value.trim() && !exactMatch && (
        <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-indigo-600">
          <Plus className="h-3 w-3" />
          &quot;{value.trim()}&quot; will be added to Job Designations master
        </p>
      )}

      {open && (filteredOptions.length > 0 || (value.trim() && !exactMatch)) && (
        <div className="absolute z-30 mt-1.5 w-full max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
          {filteredOptions.map((option) => {
            const isSelected = option.toLowerCase() === normalized;
            return (
              <button
                key={option}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelect(option);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2 text-left text-sm transition cursor-pointer ${
                  isSelected
                    ? "bg-indigo-50 font-medium text-indigo-700"
                    : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                <span className="truncate">{option}</span>
                {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
              </button>
            );
          })}

          {value.trim() && !exactMatch && (
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleSelect(value.trim());
              }}
              className="w-full flex items-center gap-2 border-t border-slate-100 px-3.5 py-2 text-left text-xs font-semibold text-indigo-600 hover:bg-indigo-50 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              Use &quot;{value.trim()}&quot; (adds to Master Data)
            </button>
          )}
        </div>
      )}
    </div>
  );
}
