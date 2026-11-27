"use client";

import React from "react";

interface AssetStatusAssignmentSelectProps {
  status: string;
  assignedUserId: string | null;
  statuses: string[];
  users: { id: string; fullName: string; department: string }[];
  onChange: (nextStatus: string, nextAssignedUserId: string | null) => void;
}

export function AssetStatusAssignmentSelect({
  status,
  assignedUserId,
  statuses,
  users,
  onChange,
}: AssetStatusAssignmentSelectProps) {
  const nonAssignedStatuses = statuses.filter(
    (s) => s.toLowerCase() !== "assigned"
  );
  const currentValue = assignedUserId
    ? `user:${assignedUserId}`
    : `status:${status}`;
  const isCustomOrMissingStatus =
    !assignedUserId && status && !nonAssignedStatuses.includes(status);

  return (
    <select
      value={currentValue}
      onChange={(e) => {
        const val = e.target.value;
        if (val.startsWith("user:")) {
          const assignedLabel =
            statuses.find((s) => s.toLowerCase() === "assigned") ?? "Assigned";
          onChange(assignedLabel, val.slice(5));
        } else if (val.startsWith("status:")) {
          onChange(val.slice(7), null);
        }
      }}
      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
    >
      <optgroup label="Assign to User">
        {users.map((u) => (
          <option key={u.id} value={`user:${u.id}`}>
            Assigned to {u.fullName} ({u.department})
          </option>
        ))}
      </optgroup>
      <optgroup label="Status (Master Data)">
        {isCustomOrMissingStatus && (
          <option value={`status:${status}`}>{status}</option>
        )}
        {nonAssignedStatuses.map((st) => (
          <option key={st} value={`status:${st}`}>
            {st}
          </option>
        ))}
      </optgroup>
    </select>
  );
}
