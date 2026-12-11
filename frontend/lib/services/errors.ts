type PgError = { code?: string; message?: string; details?: string; hint?: string }

function asPgError(err: unknown): PgError | null {
  if (!err || typeof err !== "object") return null
  const e = err as PgError
  if (typeof e.code === "string" || typeof e.message === "string") return e
  return null
}

export function friendlyError(err: unknown, fallback: string): string {
  const e = asPgError(err)
  const code = e?.code ?? ""
  const msg = (e?.message ?? (err instanceof Error ? err.message : "")).toLowerCase()

  if (code === "42501" || msg.includes("permission denied") || msg.includes("row-level security")) {
    return "You do not have permission to perform this action."
  }
  if (code === "23505") {
    const all = `${e?.message ?? ""} ${e?.details ?? ""} ${e?.hint ?? ""}`.toLowerCase()
    if (all.includes("students_prn_key") || all.includes("prn")) return "A student with this PRN already exists."
    if (all.includes("student_enrollments_section_id_roll_number_key") || all.includes("roll")) {
      return "Roll number already used in this section."
    }
    return "This record already exists."
  }
  if (code === "23503") {
    return "This action references a related record that does not exist or cannot be changed."
  }
  if (err instanceof Error && err.message) return err.message
  if (e?.message) return e.message
  return fallback
}
