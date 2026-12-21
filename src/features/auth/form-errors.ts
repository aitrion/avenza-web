import type { FieldValues, Path, UseFormSetError } from "react-hook-form";

import { getFieldErrors } from "@/lib/api";

/**
 * Puts backend `validation_failed` field errors on the matching form fields.
 * Only the listed fields are touched; returns true when at least one was set.
 */
export function applyServerFieldErrors<T extends FieldValues>(
  setError: UseFormSetError<T>,
  error: unknown,
  fields: readonly Path<T>[],
): boolean {
  const fieldErrors = getFieldErrors(error);
  let applied = false;
  for (const field of fields) {
    const message = fieldErrors[field];
    if (message) {
      setError(field, { type: "server", message }, { shouldFocus: !applied });
      applied = true;
    }
  }
  return applied;
}
