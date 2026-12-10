export const ACCOUNTANT_DEPARTMENTS = [
  "Computer Science and Engineering",
  "Computer Engineering",
  "Mechanical Engineering",
  "Electrical Engineering",
  "AI and ML Engineering",
] as const

const ALIASES: Record<string, string> = {
  "AI Engineering": "AI and ML Engineering",
  "AI and ML Engineering": "AI Engineering",
}

export function deptLabel(name: string) {
  return name === "AI Engineering" ? "AI and ML Engineering" : name
}
export function deptMatches(recordDept: string, selected: string) {
  if (!selected || selected === "all") return true
  if (recordDept === selected) return true
  return ALIASES[recordDept] === selected || ALIASES[selected] === recordDept
}

export function formatINR(amount: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount || 0)
}

export function feeStatus(total: number, paid: number): "Paid" | "Partial" | "Unpaid" | "Overpaid" {
  const pending = total - paid
  if (paid <= 0 && total > 0) return "Unpaid"
  if (pending === 0 && total > 0) return "Paid"
  if (pending === 0 && total === 0) return "Paid"
  if (pending > 0) return "Partial"
  return "Overpaid"
}

export function mask(value?: string, visible = 4) {
  if (!value) return "—"
  const s = String(value)
  if (s.length <= visible) return s
  return `${"*".repeat(Math.max(0, s.length - visible))}${s.slice(-visible)}`
}

export function normalizeGender(g?: string) {
  const v = (g || "").trim().toLowerCase()
  if (v === "male") return "Male"
  if (v === "female") return "Female"
  if (!v) return "Not Specified"
  return "Other"
}
