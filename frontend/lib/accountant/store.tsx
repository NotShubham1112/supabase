"use client"
import * as React from "react"
import { useData } from "@/components/erp/data-context"
import type { Payment, StudentFeeLedger } from "@/lib/mock-data"
import { deptLabel, feeStatus, normalizeGender } from "./utils"

export type LedgerRow = StudentFeeLedger & { prn: string; department: string; mobile: string; gender: string; program: string }

function uid(prefix: string) { return `${prefix}-${Math.random().toString(36).slice(2, 9)}` }

export function useAccountantStore() {
  const data = useData()
  const rows: LedgerRow[] = React.useMemo(() => {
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

  function recordPayment(input: { ledgerId: string; amount: number; paymentDate: string; method: Payment["method"]; transactionId: string; remarks: string; feeCategory: string }) {
    const l = data.studentFeeLedger.find((x) => x.id === input.ledgerId)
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
    data.setStudentFeeLedger((prev) => prev.map((x) => {
      if (x.id !== l.id) return x
      const paid = x.paid + amount
      const balance = Math.max(0, x.totalFee - paid)
      const status = balance === 0 ? "Paid" : paid > 0 ? "Partial" : x.status
      return { ...x, paid, balance, status }
    }))
    return { ok: true as const, message: "Payment recorded.", payment }
  }

  return { ...data, rows, recordPayment, feeStatus }
}
