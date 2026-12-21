"use client";

import { SwitchField } from "@/components/forms/switch-field";

import type { PermissionToggles } from "../permissions";
import type { PermissionOption } from "../schemas";

interface PermissionTogglesProps {
  idPrefix: string;
  options: readonly PermissionOption[];
  value: PermissionToggles;
  onChange: (next: PermissionToggles) => void;
  disabled?: boolean;
}

/**
 * The permissions an owner may switch per employee (GET …/permission-options).
 * Each row says whether it differs from the default, in text.
 */
export function PermissionTogglesList({
  idPrefix,
  options,
  value,
  onChange,
  disabled = false,
}: PermissionTogglesProps) {
  return (
    <div className="flex flex-col gap-2.5">
      {options.map((option) => {
        const checked = value[option.key] ?? option.defaultOn;
        const changed = checked !== option.defaultOn;
        return (
          <SwitchField
            key={option.key}
            id={`${idPrefix}-${option.key.replace(/\W+/g, "-")}`}
            label={option.label}
            description={
              <>
                {option.description}
                <span className="mt-0.5 block text-xs">
                  {changed
                    ? `Changed from the default (${option.defaultOn ? "on" : "off"})`
                    : `Default: ${option.defaultOn ? "on" : "off"}`}
                </span>
              </>
            }
            checked={checked}
            onCheckedChange={(next) => onChange({ ...value, [option.key]: next })}
            disabled={disabled}
          />
        );
      })}
    </div>
  );
}
