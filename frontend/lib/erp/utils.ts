export type ActionResult = { ok: boolean; message: string; id?: string }

export function hasSupabaseEnv() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
}

export function asString(v: FormDataEntryValue | null) {
  return typeof v === "string" ? v.trim() : ""
}
export function asOptionalString(v: FormDataEntryValue | null) {
  const s = asString(v)
  return s === "" ? null : s
}
export function asNumber(v: FormDataEntryValue | null) {
  const s = asString(v)
  if (!s) return null
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}
export function asBool(v: FormDataEntryValue | null) {
  return v === "on" || v === "true" || v === "1"
}
