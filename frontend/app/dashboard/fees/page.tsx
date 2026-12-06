"use client"

import * as React from "react"
import { useEffect } from "react"
import { toast } from "sonner"
import { useData } from "@/components/erp/data-context"
import { PageHeader } from "@/components/erp/page-header"
import { RoleGate } from "@/components/erp/role-gate"
import { StatusBadge } from "@/components/erp/status-badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { IndianRupee, Wallet, Users, AlertCircle, FileText, Printer } from "lucide-react"
import type { FeeStructure, Payment, StudentFeeLedger } from "@/lib/mock-data"

function formatINR(amount: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount)
}

export default function FeesPage() {
  return (
    <RoleGate allow={["Principal", "Administrator", "Accountant"]}>
      <Inner />
    </RoleGate>
  )
}

function Inner() {
  const { feeStructures, setFeeStructures, studentFeeLedger, setStudentFeeLedger, payments, setPayments, courses, academicYears, uid } = useData()
  const [feeForm, setFeeForm] = React.useState({ name: "", academicYearId: "", courseId: "", semester: "", tuitionFee: "", developmentFee: "", examFee: "", otherCharges: "", dueDate: "" })
  const [payForm, setPayForm] = React.useState({ studentFeeId: "", feeCategory: "Tuition Fee", amount: "", paymentDate: "", method: "Cash" as Payment["method"], transactionId: "", receiptNo: "", remarks: "" })
  const [receiptOpen, setReceiptOpen] = React.useState(false)
  const [receiptData, setReceiptData] = React.useState<Payment | null>(null)
  const [ledgerSearch, setLedgerSearch] = React.useState("")
  const [ledgerCourse, setLedgerCourse] = React.useState("all")
  const [ledgerStatus, setLedgerStatus] = React.useState("all")

  React.useEffect(() => {
    setPayForm((p) => (p.paymentDate ? p : { ...p, paymentDate: new Date().toISOString().slice(0, 10) }))
  }, [])

  const totalDemand = studentFeeLedger.reduce((s, r) => s + (r.totalFee || 0), 0)
  const totalCollected = studentFeeLedger.reduce((s, r) => s + (r.paid || 0), 0)
  const outstandingAmount = studentFeeLedger.reduce((s, r) => s + (r.balance || 0), 0)
  const paidStudentsCount = studentFeeLedger.filter((r) => r.status === "Paid").length
  const pendingAccountsCount = studentFeeLedger.filter((r) => r.status !== "Paid").length
  const feeTotalCalc = (Number(feeForm.tuitionFee) || 0) + (Number(feeForm.developmentFee) || 0) + (Number(feeForm.examFee) || 0) + (Number(feeForm.otherCharges) || 0)

  function handleAddFeeStructure() {
    if (!feeForm.name.trim() || !feeForm.courseId || !feeForm.academicYearId || !feeForm.dueDate) {
      toast.error("Name, course, academic year, and due date are required.")
      return
    }
    const course = courses.find((c) => c.id === feeForm.courseId)
    const ay = academicYears.find((a) => a.id === feeForm.academicYearId)
    const next: FeeStructure = {
      id: uid("fs"),
      name: feeForm.name.trim(),
      courseId: feeForm.courseId,
      course: course?.name ?? "",
      academicYearId: feeForm.academicYearId,
      academicYear: ay?.name ?? "",
      semester: feeForm.semester || undefined,
      tuitionFee: Number(feeForm.tuitionFee) || 0,
      developmentFee: Number(feeForm.developmentFee) || 0,
      examFee: Number(feeForm.examFee) || 0,
      otherCharges: Number(feeForm.otherCharges) || 0,
      totalAmount: feeTotalCalc,
      amount: feeTotalCalc,
      category: "Tuition Fee",
      dueDate: feeForm.dueDate,
    }
    setFeeStructures((p) => [next, ...p])
    toast.success("Fee structure added.")
    setFeeForm({ name: "", academicYearId: "", courseId: "", semester: "", tuitionFee: "", developmentFee: "", examFee: "", otherCharges: "", dueDate: "" })
  }

  function handleRecordPayment() {
    if (!payForm.studentFeeId) {
      toast.error("Select a student (ledger entry).")
      return
    }
    const amt = Number(payForm.amount)
    if (!amt || amt <= 0) {
      toast.error("Enter a valid amount.")
      return
    }
    if (!payForm.paymentDate) {
      toast.error("Payment date is required.")
      return
    }
    const ledger = studentFeeLedger.find((l) => l.id === payForm.studentFeeId)
    if (!ledger) {
      toast.error("Ledger entry not found.")
      return
    }
    const receiptNo = payForm.receiptNo.trim() || `RCPT-${new Date().getFullYear()}-${String(payments.length + 1).padStart(3, "0")}`
    const newPayment: Payment = {
      id: uid("p"),
      receiptNo,
      studentId: ledger.studentId,
      studentName: ledger.studentName,
      course: ledger.course,
      amount: amt,
      paymentDate: payForm.paymentDate,
      method: payForm.method,
      transactionId: payForm.transactionId.trim() || "-",
      status: "Paid",
      studentFeeId: ledger.id,
      feeCategory: payForm.feeCategory || "Tuition Fee",
      remarks: payForm.remarks.trim() || undefined,
      recordedBy: "Accountant",
    }
    setPayments((p) => [newPayment, ...p])
    setStudentFeeLedger((prev) =>
      prev.map((l) => {
        if (l.id !== ledger.id) return l
        const paid = Math.min(l.totalFee, l.paid + amt)
        const balance = Math.max(0, l.totalFee - paid)
        let status: StudentFeeLedger["status"] = "Partial"
        if (balance <= 0) status = "Paid"
        else if (paid <= 0) status = l.status === "Overdue" ? "Overdue" : "Pending"
        else status = "Partial"
        if (balance > 0 && l.status === "Overdue" && paid > 0) status = "Partial"
        return { ...l, paid, balance, status }
      })
    )
    toast.success("Payment recorded.")
    setPayForm({ studentFeeId: "", feeCategory: "Tuition Fee", amount: "", paymentDate: new Date().toISOString().slice(0, 10), method: "Cash", transactionId: "", receiptNo: "", remarks: "" })
  }

  const filteredLedger = studentFeeLedger.filter((l) => {
    const q = ledgerSearch.trim().toLowerCase()
    if (q && !l.studentName.toLowerCase().includes(q) && !l.studentId.toLowerCase().includes(q)) return false
    if (ledgerCourse !== "all" && l.course !== ledgerCourse) return false
    if (ledgerStatus !== "all" && l.status !== ledgerStatus) return false
    return true
  })

  const outstandingList = studentFeeLedger.filter((l) => l.balance > 0)

  function openReceipt(p: Payment) {
    setReceiptData(p)
    setReceiptOpen(true)
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Fees and Payments" description="Manage fee structures, student fee ledger, payments, and receipts (frontend mock data)." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Card><CardHeader className="pb-2"><CardDescription>Total Fee Demand</CardDescription><CardTitle className="text-xl flex items-center gap-2"><IndianRupee className="size-4 text-muted-foreground" />{formatINR(totalDemand)}</CardTitle></CardHeader></Card>
        <Card><CardHeader className="pb-2"><CardDescription>Total Collected</CardDescription><CardTitle className="text-xl flex items-center gap-2"><Wallet className="size-4 text-muted-foreground" />{formatINR(totalCollected)}</CardTitle></CardHeader></Card>
        <Card><CardHeader className="pb-2"><CardDescription>Outstanding Amount</CardDescription><CardTitle className="text-xl flex items-center gap-2"><AlertCircle className="size-4 text-muted-foreground" />{formatINR(outstandingAmount)}</CardTitle></CardHeader></Card>
        <Card><CardHeader className="pb-2"><CardDescription>Paid Students</CardDescription><CardTitle className="text-xl flex items-center gap-2"><Users className="size-4 text-muted-foreground" />{paidStudentsCount}</CardTitle></CardHeader></Card>
        <Card><CardHeader className="pb-2"><CardDescription>Pending Accounts</CardDescription><CardTitle className="text-xl flex items-center gap-2"><FileText className="size-4 text-muted-foreground" />{pendingAccountsCount}</CardTitle></CardHeader></Card>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="flex flex-wrap">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="structures">Fee Structures</TabsTrigger>
          <TabsTrigger value="ledger">Student Fees</TabsTrigger>
          <TabsTrigger value="payments">Payments</TabsTrigger>
          <TabsTrigger value="outstanding">Outstanding Fees</TabsTrigger>
          <TabsTrigger value="receipts">Receipts</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Overview</CardTitle><CardDescription>Summary of fee demand, collections, and ledger status.</CardDescription></CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <div className="rounded-lg border p-4 space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Total Fee Demand</span><span className="font-medium">{formatINR(totalDemand)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Total Collected</span><span className="font-medium">{formatINR(totalCollected)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Outstanding Amount</span><span className="font-medium">{formatINR(outstandingAmount)}</span></div>
              </div>
              <div className="rounded-lg border p-4 space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Paid Students</span><span className="font-medium">{paidStudentsCount}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Pending Accounts</span><span className="font-medium">{pendingAccountsCount}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Ledger Entries</span><span className="font-medium">{studentFeeLedger.length}</span></div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="structures" className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Fee Structure Form</CardTitle><CardDescription>Create a fee structure entry (saved in context).</CardDescription></CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5"><Label>Name</Label><Input value={feeForm.name} onChange={(e) => setFeeForm((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. B.Tech CE Sem 4 2024-25" /></div>
              <div className="space-y-1.5"><Label>Academic Year</Label>
                <Select value={feeForm.academicYearId || "__none__"} onValueChange={(v) => setFeeForm((p) => ({ ...p, academicYearId: v === "__none__" ? "" : (v ?? "") }))}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent><SelectGroup>
                    <SelectItem value="__none__">Select</SelectItem>
                    {academicYears.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
                  </SelectGroup></SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Course</Label>
                <Select value={feeForm.courseId || "__none__"} onValueChange={(v) => setFeeForm((p) => ({ ...p, courseId: v === "__none__" ? "" : (v ?? "") }))}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent><SelectGroup>
                    <SelectItem value="__none__">Select</SelectItem>
                    {courses.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectGroup></SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Semester / Applicable Year</Label><Input value={feeForm.semester} onChange={(e) => setFeeForm((p) => ({ ...p, semester: e.target.value }))} placeholder="e.g. 4 or Second Year" /></div>
              <div className="space-y-1.5"><Label>Tuition Fee (INR)</Label><Input type="number" value={feeForm.tuitionFee} onChange={(e) => setFeeForm((p) => ({ ...p, tuitionFee: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>Development Fee (INR)</Label><Input type="number" value={feeForm.developmentFee} onChange={(e) => setFeeForm((p) => ({ ...p, developmentFee: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>Exam Fee (INR)</Label><Input type="number" value={feeForm.examFee} onChange={(e) => setFeeForm((p) => ({ ...p, examFee: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>Other Charges (INR)</Label><Input type="number" value={feeForm.otherCharges} onChange={(e) => setFeeForm((p) => ({ ...p, otherCharges: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>Total (auto-calculated)</Label><Input value={formatINR(feeTotalCalc)} readOnly /></div>
              <div className="space-y-1.5"><Label>Due Date</Label><Input type="date" value={feeForm.dueDate} onChange={(e) => setFeeForm((p) => ({ ...p, dueDate: e.target.value }))} /></div>
              <div className="md:col-span-2"><Button onClick={handleAddFeeStructure}>Save Fee Structure</Button></div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Fee Structures</CardTitle><CardDescription>Configured fee structures.</CardDescription></CardHeader>
            <CardContent>
              <div className="overflow-hidden rounded-lg border">
                <Table>
                  <TableHeader className="bg-muted"><TableRow>
                    <TableHead>Name</TableHead><TableHead>Course</TableHead><TableHead>Academic Year</TableHead><TableHead>Semester</TableHead><TableHead>Total</TableHead><TableHead>Due Date</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {feeStructures.length === 0 ? (
                      <TableRow><TableCell colSpan={6} className="h-24 text-center text-muted-foreground">No fee structures.</TableCell></TableRow>
                    ) : feeStructures.map((fs) => (
                      <TableRow key={fs.id}>
                        <TableCell className="font-medium">{fs.name ?? "-"}</TableCell>
                        <TableCell>{fs.course}</TableCell>
                        <TableCell>{fs.academicYear}</TableCell>
                        <TableCell>{fs.semester ?? "-"}</TableCell>
                        <TableCell>{formatINR(fs.totalAmount ?? fs.amount ?? 0)}</TableCell>
                        <TableCell>{fs.dueDate}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ledger" className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Student Fee Ledger</CardTitle><CardDescription>Filter and review student fee balances.</CardDescription></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 md:grid-cols-3">
                <div className="space-y-1.5"><Label>Search (name or student ID)</Label><Input value={ledgerSearch} onChange={(e) => setLedgerSearch(e.target.value)} placeholder="Search..." /></div>
                <div className="space-y-1.5"><Label>Course</Label>
                  <Select value={ledgerCourse} onValueChange={(v) => setLedgerCourse(v ?? "all")}>
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectGroup>
                      <SelectItem value="all">All Courses</SelectItem>
                      {Array.from(new Set(studentFeeLedger.map((l) => l.course))).map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectGroup></SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label>Status</Label>
                  <Select value={ledgerStatus} onValueChange={(v) => setLedgerStatus(v ?? "all")}>
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectGroup>
                      <SelectItem value="all">All Statuses</SelectItem>
                      <SelectItem value="Paid">Paid</SelectItem>
                      <SelectItem value="Pending">Pending</SelectItem>
                      <SelectItem value="Partial">Partial</SelectItem>
                      <SelectItem value="Overdue">Overdue</SelectItem>
                    </SelectGroup></SelectContent>
                  </Select>
                </div>
              </div>
              <div className="overflow-hidden rounded-lg border">
                <Table>
                  <TableHeader className="bg-muted"><TableRow>
                    <TableHead>Student ID</TableHead><TableHead>Student</TableHead><TableHead>Course</TableHead><TableHead>Academic Year</TableHead><TableHead>Total Fee</TableHead><TableHead>Paid</TableHead><TableHead>Balance</TableHead><TableHead>Status</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {filteredLedger.length === 0 ? (
                      <TableRow><TableCell colSpan={8} className="h-24 text-center text-muted-foreground">No ledger entries.</TableCell></TableRow>
                    ) : filteredLedger.map((l) => (
                      <TableRow key={l.id}>
                        <TableCell className="font-mono text-xs">{l.studentId}</TableCell>
                        <TableCell className="font-medium">{l.studentName}</TableCell>
                        <TableCell>{l.course}</TableCell>
                        <TableCell>{l.academicYear}</TableCell>
                        <TableCell>{formatINR(l.totalFee)}</TableCell>
                        <TableCell>{formatINR(l.paid)}</TableCell>
                        <TableCell>{formatINR(l.balance)}</TableCell>
                        <TableCell><StatusBadge status={l.status} /></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payments" className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Payment Form</CardTitle><CardDescription>Record a payment and update ledger (Paid/Partial/Pending).</CardDescription></CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5"><Label>Student (from ledger)</Label>
                <Select value={payForm.studentFeeId || "__none__"} onValueChange={(v) => setPayForm((p) => ({ ...p, studentFeeId: v === "__none__" ? "" : (v ?? "") }))}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Select student" /></SelectTrigger>
                  <SelectContent><SelectGroup>
                    <SelectItem value="__none__">Select</SelectItem>
                    {studentFeeLedger.map((l) => <SelectItem key={l.id} value={l.id}>{l.studentName} ({l.studentId}) - Bal {formatINR(l.balance)}</SelectItem>)}
                  </SelectGroup></SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Fee Category</Label>
                <Select value={payForm.feeCategory} onValueChange={(v) => setPayForm((p) => ({ ...p, feeCategory: v ?? "Tuition Fee" }))}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectGroup>
                    <SelectItem value="Tuition Fee">Tuition Fee</SelectItem>
                    <SelectItem value="Development Fee">Development Fee</SelectItem>
                    <SelectItem value="Exam Fee">Exam Fee</SelectItem>
                    <SelectItem value="Other Charges">Other Charges</SelectItem>
                  </SelectGroup></SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Amount (INR)</Label><Input type="number" value={payForm.amount} onChange={(e) => setPayForm((p) => ({ ...p, amount: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>Date</Label><Input type="date" value={payForm.paymentDate} onChange={(e) => setPayForm((p) => ({ ...p, paymentDate: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>Method</Label>
                <Select value={payForm.method} onValueChange={(v) => setPayForm((p) => ({ ...p, method: (v as Payment["method"]) ?? "Cash" }))}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectGroup>
                    <SelectItem value="Cash">Cash</SelectItem>
                    <SelectItem value="UPI">UPI</SelectItem>
                    <SelectItem value="NEFT/RTGS">NEFT/RTGS</SelectItem>
                    <SelectItem value="Cheque">Cheque</SelectItem>
                    <SelectItem value="Demand Draft">Demand Draft</SelectItem>
                  </SelectGroup></SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Transaction / Reference No.</Label><Input value={payForm.transactionId} onChange={(e) => setPayForm((p) => ({ ...p, transactionId: e.target.value }))} placeholder="TXN / Cheque no." /></div>
              <div className="space-y-1.5"><Label>Receipt Number</Label><Input value={payForm.receiptNo} onChange={(e) => setPayForm((p) => ({ ...p, receiptNo: e.target.value }))} placeholder="Auto if blank" /></div>
              <div className="space-y-1.5 md:col-span-2"><Label>Remarks</Label><Textarea value={payForm.remarks} onChange={(e) => setPayForm((p) => ({ ...p, remarks: e.target.value }))} placeholder="Optional notes" /></div>
              <div className="md:col-span-2"><Button onClick={handleRecordPayment}>Record Payment</Button></div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Payment Records</CardTitle><CardDescription>All recorded payments.</CardDescription></CardHeader>
            <CardContent>
              <div className="overflow-hidden rounded-lg border">
                <Table>
                  <TableHeader className="bg-muted"><TableRow>
                    <TableHead>Receipt No</TableHead><TableHead>Student</TableHead><TableHead>Course</TableHead><TableHead>Amount</TableHead><TableHead>Date</TableHead><TableHead>Method</TableHead><TableHead>Status</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {payments.length === 0 ? (
                      <TableRow><TableCell colSpan={7} className="h-24 text-center text-muted-foreground">No payments.</TableCell></TableRow>
                    ) : payments.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="font-mono text-xs">{p.receiptNo}</TableCell>
                        <TableCell>{p.studentName}<div className="text-xs text-muted-foreground">{p.studentId}</div></TableCell>
                        <TableCell>{p.course}</TableCell>
                        <TableCell>{formatINR(p.amount)}</TableCell>
                        <TableCell>{p.paymentDate}</TableCell>
                        <TableCell>{p.method}</TableCell>
                        <TableCell><StatusBadge status={p.status === "Recorded" ? "Paid" : p.status} /></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="outstanding" className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Outstanding Fees</CardTitle><CardDescription>Ledger entries with balance greater than 0.</CardDescription></CardHeader>
            <CardContent>
              <div className="overflow-hidden rounded-lg border">
                <Table>
                  <TableHeader className="bg-muted"><TableRow>
                    <TableHead>Student ID</TableHead><TableHead>Student</TableHead><TableHead>Course</TableHead><TableHead>Total Fee</TableHead><TableHead>Paid</TableHead><TableHead>Balance</TableHead><TableHead>Status</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {outstandingList.length === 0 ? (
                      <TableRow><TableCell colSpan={7} className="h-24 text-center text-muted-foreground">No outstanding balances.</TableCell></TableRow>
                    ) : outstandingList.map((l) => (
                      <TableRow key={l.id}>
                        <TableCell className="font-mono text-xs">{l.studentId}</TableCell>
                        <TableCell className="font-medium">{l.studentName}</TableCell>
                        <TableCell>{l.course}</TableCell>
                        <TableCell>{formatINR(l.totalFee)}</TableCell>
                        <TableCell>{formatINR(l.paid)}</TableCell>
                        <TableCell>{formatINR(l.balance)}</TableCell>
                        <TableCell><StatusBadge status={l.status} /></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="receipts" className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Receipts</CardTitle><CardDescription>Payments with receipt numbers. Use View/Print.</CardDescription></CardHeader>
            <CardContent>
              <div className="overflow-hidden rounded-lg border">
                <Table>
                  <TableHeader className="bg-muted"><TableRow>
                    <TableHead>Receipt No</TableHead><TableHead>Student</TableHead><TableHead>Amount</TableHead><TableHead>Date</TableHead><TableHead>Action</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {payments.length === 0 ? (
                      <TableRow><TableCell colSpan={5} className="h-24 text-center text-muted-foreground">No receipts.</TableCell></TableRow>
                    ) : payments.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="font-mono text-xs">{p.receiptNo}</TableCell>
                        <TableCell>{p.studentName}<div className="text-xs text-muted-foreground">{p.studentId}</div></TableCell>
                        <TableCell>{formatINR(p.amount)}</TableCell>
                        <TableCell>{p.paymentDate}</TableCell>
                        <TableCell><Button size="sm" variant="outline" onClick={() => openReceipt(p)}><Printer className="mr-1 size-4" />View/Print</Button></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={receiptOpen} onOpenChange={setReceiptOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Payment Receipt</DialogTitle>
            <DialogDescription>Printable receipt (mock).</DialogDescription>
          </DialogHeader>
          {receiptData && (
            <div id="receipt-sheet" className="space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Receipt No</span><span className="font-medium">{receiptData.receiptNo}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Student</span><span className="font-medium">{receiptData.studentName} ({receiptData.studentId})</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Course</span><span className="font-medium">{receiptData.course}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Category</span><span className="font-medium">{receiptData.feeCategory ?? "Tuition Fee"}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Amount</span><span className="font-medium">{formatINR(receiptData.amount)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Date</span><span className="font-medium">{receiptData.paymentDate}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Method</span><span className="font-medium">{receiptData.method}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Transaction/Ref</span><span className="font-medium">{receiptData.transactionId}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Remarks</span><span className="font-medium">{receiptData.remarks ?? "-"}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Recorded By</span><span className="font-medium">{receiptData.recordedBy ?? "-"}</span></div>
              <div className="pt-2"><Button onClick={() => window.print()} className="w-full"><Printer className="mr-2 size-4" />Print</Button></div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
