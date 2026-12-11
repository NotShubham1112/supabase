"use client"

import * as React from "react"
import Link from "next/link"
import { toast } from "sonner"
import { useAccountantStore } from "@/lib/accountant/store"
import { ACCOUNTANT_DEPARTMENTS, deptMatches, formatINR, feeStatus as calcStatus } from "@/lib/accountant/utils"
import { PageHeader } from "@/components/erp/page-header"
import { StatusBadge } from "@/components/erp/status-badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { Users, IndianRupee, Wallet, AlertCircle, UserCheck, UserMinus, UserX, UserRound, FileText, CreditCard } from "lucide-react"
import type { Payment } from "@/lib/mock-data"

const barConfig = { collected: { label: "Collected", color: "var(--chart-1)" }, demand: { label: "Demand", color: "var(--chart-3)" } } satisfies ChartConfig

export default function AccountantDashboardPage() {
  const { rows, payments, documents, students } = useAccountantStore()
  const [dept, setDept] = React.useState("all")
  const [payOpen, setPayOpen] = React.useState(false)
  const [payTarget, setPayTarget] = React.useState<string>("")

  const filtered = rows.filter((r) => deptMatches(r.department, dept))
  const totalDemand = filtered.reduce((s, r) => s + r.totalFee, 0)
  const totalCollected = filtered.reduce((s, r) => s + r.paid, 0)
  const totalPending = filtered.reduce((s, r) => s + Math.max(0, r.balance), 0)
  const fullyPaid = filtered.filter((r) => calcStatus(r.totalFee, r.paid) === "Paid").length
  const partial = filtered.filter((r) => calcStatus(r.totalFee, r.paid) === "Partial").length
  const unpaid = filtered.filter((r) => calcStatus(r.totalFee, r.paid) === "Unpaid").length
  const male = students.filter((s) => s.gender === "Male" && deptMatches(s.department === "AI Engineering" ? "AI and ML Engineering" : s.department, dept)).length
  const female = students.filter((s) => s.gender === "Female" && deptMatches(s.department === "AI Engineering" ? "AI and ML Engineering" : s.department, dept)).length

  const deptData = ACCOUNTANT_DEPARTMENTS.map((d) => ({
    dept: d.replace(" Engineering", "").replace("Computer Science and", "CSE").replace("Computer", "CE").replace("Mechanical", "ME").replace("Electrical", "EE").replace("AI and ML", "AI&ML"),
    students: students.filter((s) => deptMatches(s.department === "AI Engineering" ? "AI and ML Engineering" : s.department, d)).length,
  }))

  const recentPayments = [...payments].sort((a, b) => (b.paymentDate || "").localeCompare(a.paymentDate || "")).slice(0, 8)
  const pendingRows = filtered.filter((r) => r.balance > 0).sort((a, b) => b.balance - a.balance).slice(0, 8)
  const recentDocs = [...documents].sort((a, b) => (b.uploadedOn || "").localeCompare(a.uploadedOn || "")).slice(0, 6)

  return (
    <div className="space-y-6">
      <PageHeader title="Accountant Dashboard" description="Live fee, student, and document overview from ERP records.">
        <Select value={dept} onValueChange={(v) => setDept(v ?? "all")}>
          <SelectTrigger className="w-[260px]"><SelectValue placeholder="All departments" /></SelectTrigger>
          <SelectContent><SelectGroup>
            <SelectItem value="all">All Departments</SelectItem>
            {ACCOUNTANT_DEPARTMENTS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
          </SelectGroup></SelectContent>
        </Select>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Kpi icon={Users} label="Total Students" value={String(filtered.length)} note="Students in fee ledger" />
        <Kpi icon={IndianRupee} label="Total Fee Demand" value={formatINR(totalDemand)} note="Configured demand" />
        <Kpi icon={Wallet} label="Total Collected" value={formatINR(totalCollected)} note="Verified payments" />
        <Kpi icon={AlertCircle} label="Total Pending" value={formatINR(totalPending)} note="Outstanding balance" />
        <Kpi icon={UserCheck} label="Fully Paid" value={String(fullyPaid)} note="No outstanding balance" />
        <Kpi icon={UserMinus} label="Partially Paid" value={String(partial)} note="Balance remaining" />
        <Kpi icon={UserX} label="Unpaid" value={String(unpaid)} note="No payment received" />
        <Kpi icon={UserRound} label="Male Students" value={String(male)} note="From student records" />
        <Kpi icon={UserRound} label="Female Students" value={String(female)} note="From student records" />
      </div>

      <div className="grid gap-4 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader><CardTitle>Fee Collection Overview</CardTitle><CardDescription>Demand vs collected for selected department.</CardDescription></CardHeader>
          <CardContent>
            <ChartContainer config={barConfig} className="h-[280px] w-full">
              <BarChart data={[{ name: "Fees", demand: totalDemand, collected: totalCollected }]} margin={{ left: 12, right: 12 }}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} />
                <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                <Bar dataKey="collected" fill="var(--color-collected)" radius={4} />
                <Bar dataKey="demand" fill="var(--color-demand)" radius={4} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
        <Card className="lg:col-span-3">
          <CardHeader><CardTitle>Department-wise Students</CardTitle><CardDescription>Student count by department.</CardDescription></CardHeader>
          <CardContent>
            <ChartContainer config={{ students: { label: "Students", color: "var(--chart-2)" } }} className="h-[280px] w-full">
              <BarChart data={deptData} layout="vertical" margin={{ left: 0, right: 16 }}>
                <CartesianGrid horizontal={false} />
                <XAxis type="number" hide />
                <YAxis dataKey="dept" type="category" tickLine={false} axisLine={false} width={50} />
                <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                <Bar dataKey="students" fill="var(--color-students)" radius={4} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader className="flex flex-row items-start justify-between">
            <div><CardTitle>Recent Transactions</CardTitle><CardDescription>Latest recorded payments.</CardDescription></div>
            <Button variant="outline" size="sm" nativeButton={false} render={<Link href="/accountant-dashboard/fees/history" />}>View all</Button>
          </CardHeader>
          <CardContent>
            <div className="overflow-hidden rounded-lg border">
              <Table>
                <TableHeader className="bg-muted"><TableRow>
                  <TableHead>Receipt</TableHead><TableHead>Student</TableHead><TableHead>Amount</TableHead><TableHead>Mode</TableHead><TableHead>Date</TableHead><TableHead>Status</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {recentPayments.length === 0 ? <TableRow><TableCell colSpan={6} className="h-20 text-center text-muted-foreground">No transactions.</TableCell></TableRow> :
                    recentPayments.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="font-mono text-xs">{p.receiptNo}</TableCell>
                        <TableCell><div className="font-medium">{p.studentName}</div><div className="text-xs text-muted-foreground">{p.studentId}</div></TableCell>
                        <TableCell>{formatINR(p.amount)}</TableCell>
                        <TableCell>{p.method}</TableCell>
                        <TableCell>{p.paymentDate}</TableCell>
                        <TableCell><StatusBadge status={p.status === "Recorded" ? "Paid" : p.status} /></TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
        <Card className="lg:col-span-3">
          <CardHeader><CardTitle>Quick Actions</CardTitle><CardDescription>Common accountant tasks.</CardDescription></CardHeader>
          <CardContent className="grid gap-2">
            <Button variant="outline" className="justify-start" nativeButton={false} render={<Link href="/accountant-dashboard/students" />}><Users className="size-4" />Manage Students</Button>
            <Button variant="outline" className="justify-start" onClick={() => { setPayTarget(pendingRows[0]?.id ?? rows[0]?.id ?? ""); setPayOpen(true) }}><CreditCard className="size-4" />Record Payment</Button>
            <Button variant="outline" className="justify-start" nativeButton={false} render={<Link href="/accountant-dashboard/documents" />}><FileText className="size-4" />Upload/Verify Documents</Button>
            <Button variant="outline" className="justify-start" nativeButton={false} render={<Link href="/accountant-dashboard/fees/pending" />}><AlertCircle className="size-4" />View Pending Fees</Button>
            <Button variant="outline" className="justify-start" nativeButton={false} render={<Link href="/accountant-dashboard/reports/fee-reports" />}><BarChart3Icon /><span />View Reports</Button>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader className="flex flex-row items-start justify-between">
            <div><CardTitle>Students with Pending Fees</CardTitle><CardDescription>Highest outstanding balances.</CardDescription></div>
            <Button variant="outline" size="sm" nativeButton={false} render={<Link href="/accountant-dashboard/fees/pending" />}>Open pending fees</Button>
          </CardHeader>
          <CardContent>
            <div className="overflow-hidden rounded-lg border">
              <Table>
                <TableHeader className="bg-muted"><TableRow>
                  <TableHead>Student</TableHead><TableHead>PRN</TableHead><TableHead>Department</TableHead><TableHead>Pending</TableHead><TableHead className="text-right">Action</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {pendingRows.length === 0 ? <TableRow><TableCell colSpan={5} className="h-20 text-center text-muted-foreground">No pending balances.</TableCell></TableRow> :
                    pendingRows.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="font-medium">{r.studentName}</TableCell>
                        <TableCell className="font-mono text-xs">{r.prn}</TableCell>
                        <TableCell>{r.department}</TableCell>
                        <TableCell>{formatINR(r.balance)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button size="sm" variant="outline" nativeButton={false} render={<Link href={`/accountant-dashboard/students/${students.find(s=>s.studentId===r.studentId)?.id ?? ""}?tab=fees`} />}>View</Button>
                            <Button size="sm" onClick={() => { setPayTarget(r.id); setPayOpen(true) }}>Record Payment</Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
        <Card className="lg:col-span-3">
          <CardHeader><CardTitle>Recent Documents</CardTitle><CardDescription>Latest uploaded/modified documents.</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            {recentDocs.length === 0 ? <p className="text-sm text-muted-foreground">No documents.</p> : recentDocs.map((d) => (
              <div key={d.id} className="flex items-start justify-between gap-3 rounded-md border p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{d.name}</p>
                  <p className="text-xs text-muted-foreground">{d.owner} · {d.uploadedOn}</p>
                </div>
                <StatusBadge status={(d.status as string) || "Pending Verification"} />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <RecordPaymentDialog key={`${payOpen}-${payTarget}`} open={payOpen} onOpenChange={setPayOpen} defaultLedgerId={payTarget} />
    </div>
  )
}

function Kpi({ icon: Icon, label, value, note }: { icon: React.ElementType; label: string; value: string; note: string }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardDescription className="flex items-center gap-2"><Icon className="size-4" />{label}</CardDescription>
        <CardTitle className="text-2xl">{value}</CardTitle>
      </CardHeader>
      <CardContent><p className="text-xs text-muted-foreground">{note}</p></CardContent>
    </Card>
  )
}

function BarChart3Icon() { return <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></svg> }

export function RecordPaymentDialog({ open, onOpenChange, defaultLedgerId }: { open: boolean; onOpenChange: (v: boolean) => void; defaultLedgerId?: string }) {
  const { rows, recordPayment } = useAccountantStore()
  const [ledgerId, setLedgerId] = React.useState(defaultLedgerId || "")
  const [amount, setAmount] = React.useState("")
  const [paymentDate, setPaymentDate] = React.useState("")
  const [method, setMethod] = React.useState<Payment["method"]>("Cash")
  const [tx, setTx] = React.useState("")
  const [remarks, setRemarks] = React.useState("")
  const row = rows.find((r) => r.id === ledgerId)

  React.useEffect(() => {
    if (open) setPaymentDate(new Date().toISOString().slice(0, 10))
  }, [open])

  function submit() {
    const res = recordPayment({ ledgerId, amount: Number(amount), paymentDate, method, transactionId: tx, remarks, feeCategory: "Tuition Fee" })
    if (!res.ok) { toast.error(res.message); return }
    toast.success(`${res.message} Receipt ${res.payment.receiptNo}`)
    setAmount(""); setTx(""); setRemarks(""); onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader><DialogTitle>Record Payment</DialogTitle><DialogDescription>Create a new payment transaction and update balance.</DialogDescription></DialogHeader>
        <div className="grid gap-4 py-2 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label>Student</Label>
            <Select value={ledgerId || "__none__"} onValueChange={(v) => setLedgerId(v === "__none__" ? "" : (v ?? ""))}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Select student" /></SelectTrigger>
              <SelectContent><SelectGroup>
                <SelectItem value="__none__">Select student</SelectItem>
                {rows.map((r) => <SelectItem key={r.id} value={r.id}>{r.studentName} ({r.prn})  Pending {formatINR(r.balance)}</SelectItem>)}
              </SelectGroup></SelectContent>
            </Select>
          </div>
          <Info label="Department" value={row?.department} />
          <Info label="Total Demand" value={row ? formatINR(row.totalFee) : ""} />
          <Info label="Paid" value={row ? formatINR(row.paid) : ""} />
          <Info label="Pending" value={row ? formatINR(row.balance) : ""} />
          <div className="space-y-2"><Label>Payment Amount</Label><Input type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
          <div className="space-y-2"><Label>Payment Date</Label><Input type="date" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} /></div>
          <div className="space-y-2"><Label>Payment Mode</Label>
            <Select value={method} onValueChange={(v) => setMethod((v as Payment["method"]) ?? "Cash")}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent><SelectGroup>
                <SelectItem value="Cash">Cash</SelectItem><SelectItem value="UPI">UPI</SelectItem><SelectItem value="Bank Transfer">Bank Transfer</SelectItem><SelectItem value="Cheque">Cheque</SelectItem><SelectItem value="NEFT/RTGS">NEFT/RTGS</SelectItem>
              </SelectGroup></SelectContent>
            </Select>
          </div>
          <div className="space-y-2"><Label>Transaction / Reference No.</Label><Input value={tx} onChange={(e) => setTx(e.target.value)} /></div>
          <div className="space-y-2 sm:col-span-2"><Label>Remarks</Label><Input value={remarks} onChange={(e) => setRemarks(e.target.value)} /></div>
        </div>
        <DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button><Button onClick={submit}>Save Payment</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function Info({ label, value }: { label: string; value?: string }) {
  return <div className="space-y-1 rounded-md border bg-muted/20 p-3"><p className="text-xs text-muted-foreground">{label}</p><p className="text-sm font-medium">{value || ""}</p></div>
}
