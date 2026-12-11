"use client"
import * as React from "react"
import { useData } from "@/components/erp/data-context"
import { createClient } from "@/lib/supabase/client"
import { hasSupabaseEnv } from "@/lib/erp/utils"
import type { Payment, StudentFeeLedger } from "@/lib/mock-data"
import { deptLabel, feeStatus, normalizeGender } from "./utils"

export type LedgerRow = StudentFeeLedger & { prn: string; department: string; mobile: string; gender: string; program: string }

function uid(prefix: string) { return `${prefix}-${Math.random().toString(36).slice(2, 9)}` }

export function useAccountantStore() {
  const data = useData()
  const [dbRows, setDbRows] = React.useState<LedgerRow[] | null>(null)

  React.useEffect(() => {
    if (!hasSupabaseEnv()) return
    const supabase = createClient()
    ;(async () => {
      const [balRes, stuRes] = await Promise.all([
        supabase
          .from("v_student_fee_balances")
          .select("student_fee_id,student_id,academic_year_id,semester_id,fee_structure_name,base_amount,concession_amount,final_amount,due_date,paid_amount,balance_amount,payment_status")
          .limit(5000),
        supabase
          .from("v_students_current")
          .select("student_id,prn,first_name,middle_name,last_name,phone,department_name,course_name,semester_number,current_status")
          .limit(5000),
      ])
      if (balRes.error || !balRes.data) return
      const studentsById = new Map<string, any>()
      for (const s of (stuRes.data ?? []) as any[]) studentsById.set(s.student_id, s)
      const mapped: LedgerRow[] = (balRes.data as any[]).map((r) => {
        const s = studentsById.get(r.student_id)
        const name = s ? [s.first_name, s.middle_name, s.last_name].filter(Boolean).join(" ") : "Student"
        return {
          id: String(r.student_fee_id),
          studentId: String(r.student_id),
          studentName: name,
          course: s?.course_name ?? "—",
          academicYear: String(r.academic_year_id ?? ""),
          totalFee: Number(r.final_amount ?? r.base_amount ?? 0),
          paid: Number(r.paid_amount ?? 0),
          balance: Number(r.balance_amount ?? 0),
          status: r.payment_status === "paid" ? "Paid" : r.payment_status === "partially_paid" ? "Partial" : "Pending",
          prn: s?.prn ?? String(r.student_id).slice(0, 8),
          department: deptLabel(s?.department_name ?? "—"),
          mobile: s?.phone ?? "—",
          gender: "—",
          program: s?.course_name ?? "—",
        }
      })
      setDbRows(mapped)
    })().catch(() => {})
  }, [])

  const mockRows: LedgerRow[] = React.useMemo(() => {
    return data.studentFeeLedger.map((l) => {
      const s = data.students.find((st) => st.studentId === l.studentId || st.id === l.studentId)
      return {
        ...l,
        prn: s?.prn ?? l.studentId,
        department: deptLabel(s?.department ?? l.course ?? "—"),
        mobile: s?.phone ?? "—",
        gender: normalizeGender(s?.gender),
        program: s?.course ?? l.course,
      }
    })
  }, [data.studentFeeLedger, data.students])

  const rows = dbRows ?? mockRows

  function recordPayment(input: { ledgerId: string; amount: number; paymentDate: string; method: Payment["method"]; transactionId: string; remarks: string; feeCategory: string }) {
    const l = rows.find((x) => x.id === input.ledgerId)
    if (!l) return { ok: false as const, message: "Student fee record not found." }
    const amount = Number(input.amount)
    if (!Number.isFinite(amount) || amount <= 0) return { ok: false as const, message: "Enter a valid payment amount." }
    if (amount > Math.max(0, l.balance)) return { ok: false as const, message: "Amount exceeds pending balance." }
    const tx = (input.transactionId || "").trim()
    if (tx && data.payments.some((p) => p.transactionId.toLowerCase() === tx.toLowerCase() && p.status !== "Failed")) {
      return { ok: false as const, message: "Duplicate transaction/reference number." }
    }
    const receiptNo = `RCPT-${new Date().getFullYear()}-${String(data.payments.length + 1).padStart(4, "0")}`
    const payment: Payment = {
      id: uid("pay"), receiptNo, studentId: l.studentId, studentName: l.studentName, course: l.course,
      amount, paymentDate: input.paymentDate, method: input.method, transactionId: tx || `CASH-${Date.now().toString().slice(-6)}`,
      status: "Paid", studentFeeId: l.id, feeCategory: input.feeCategory || "Tuition Fee", remarks: input.remarks || undefined, recordedBy: "Accountant",
    }
    data.setPayments((p) => [payment, ...p])
    if (dbRows) {
      setDbRows((prev) => (prev ?? []).map((x) => {
        if (x.id !== l.id) return x
        const paid = x.paid + amount
        const balance = Math.max(0, x.totalFee - paid)
        const status = balance === 0 ? "Paid" : paid > 0 ? "Partial" : x.status
        return { ...x, paid, balance, status }
      }))
    } else {
      data.setStudentFeeLedger((prev) => prev.map((x) => {
        if (x.id !== l.id) return x
        const paid = x.paid + amount
        const balance = Math.max(0, x.totalFee - paid)
        const status = balance === 0 ? "Paid" : paid > 0 ? "Partial" : x.status
        return { ...x, paid, balance, status }
      }))
    }
    return { ok: true as const, message: "Payment recorded.", payment }
  }

  return { ...data, rows, recordPayment, feeStatus }
}
