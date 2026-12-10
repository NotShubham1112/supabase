"use client"
import * as React from "react"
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
import type { Payment } from "@/lib/mock-data"

export default function FeeCollectionPage() {
  const { rows, recordPayment } = useAccountantStore()
  const [ledgerId, setLedgerId] = React.useState("")
  const [amount, setAmount] = React.useState("")
  const [paymentDate, setPaymentDate] = React.useState("")
  React.useEffect(() => { setPaymentDate(new Date().toISOString().slice(0, 10)) }, [])
  const [method, setMethod] = React.useState<Payment["method"]>("Cash")
  const [tx, setTx] = React.useState("")
  const [remarks, setRemarks] = React.useState("")
  const [dept, setDept] = React.useState("all")
  const [receipt, setReceipt] = React.useState<Payment | null>(null)
  const row = rows.find((r) => r.id === ledgerId)
  const filtered = rows.filter((r) => deptMatches(r.department, dept))

  function submit() {
    const res = recordPayment({ ledgerId, amount: Number(amount), paymentDate, method, transactionId: tx, remarks, feeCategory: "Tuition Fee" })
    if (!res.ok) { toast.error(res.message); return }
    setReceipt(res.payment); toast.success(`Payment recorded. Receipt ${res.payment.receiptNo}`)
    setAmount(""); setTx(""); setRemarks("")
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Fee Collection" description="Record student fee payments as separate transactions.">
        <Select value={dept} onValueChange={(v)=>setDept(v??"all")}><SelectTrigger className="w-[260px]"><SelectValue placeholder="Department" /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="all">All Departments</SelectItem>{ACCOUNTANT_DEPARTMENTS.map((d)=><SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectGroup></SelectContent></Select>
      </PageHeader>
      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-2"><CardHeader><CardTitle>Record Payment</CardTitle><CardDescription>Creates a new transaction; never overwrites paid amount.</CardDescription></CardHeader><CardContent className="space-y-4">
          <div className="space-y-2"><Label>Student (PRN)</Label><Select value={ledgerId || "__none__"} onValueChange={(v)=>setLedgerId(v==="__none__"?"":(v??""))}><SelectTrigger className="w-full"><SelectValue placeholder="Select student" /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="__none__">Select student</SelectItem>{filtered.map((r)=><SelectItem key={r.id} value={r.id}>{r.studentName} ({r.prn})</SelectItem>)}</SelectGroup></SelectContent></Select></div>
          <Info label="Student Name" value={row?.studentName} /><Info label="Department" value={row?.department} /><Info label="Total Fee Demand" value={row?formatINR(row.totalFee):"—"} /><Info label="Previously Paid" value={row?formatINR(row.paid):"—"} /><Info label="Current Pending" value={row?formatINR(row.balance):"—"} />
          <div className="space-y-2"><Label>Payment Amount</Label><Input type="number" min={1} value={amount} onChange={(e)=>setAmount(e.target.value)} /></div>
          <div className="space-y-2"><Label>Payment Date</Label><Input type="date" value={paymentDate} onChange={(e)=>setPaymentDate(e.target.value)} /></div>
          <div className="space-y-2"><Label>Payment Mode</Label><Select value={method} onValueChange={(v)=>setMethod((v as Payment["method"])??"Cash")}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="Cash">Cash</SelectItem><SelectItem value="UPI">UPI</SelectItem><SelectItem value="Bank Transfer">Bank Transfer</SelectItem><SelectItem value="Cheque">Cheque</SelectItem><SelectItem value="NEFT/RTGS">NEFT/RTGS</SelectItem></SelectGroup></SelectContent></Select></div>
          <div className="space-y-2"><Label>Transaction / Reference Number</Label><Input value={tx} onChange={(e)=>setTx(e.target.value)} /></div>
          <div className="space-y-2"><Label>Remarks</Label><Input value={remarks} onChange={(e)=>setRemarks(e.target.value)} /></div>
          <Button className="w-full" onClick={submit}>Record Payment</Button>
        </CardContent></Card>
        <Card className="lg:col-span-3"><CardHeader><CardTitle>Student Fee Records</CardTitle><CardDescription>Select a student or review balances.</CardDescription></CardHeader><CardContent>
          <div className="overflow-hidden rounded-lg border"><Table><TableHeader className="bg-muted"><TableRow><TableHead>Student</TableHead><TableHead>PRN</TableHead><TableHead>Pending</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Action</TableHead></TableRow></TableHeader>
            <TableBody>{filtered.map((r)=>{ const st=calcStatus(r.totalFee,r.paid); return <TableRow key={r.id}><TableCell className="font-medium">{r.studentName}</TableCell><TableCell className="font-mono text-xs">{r.prn}</TableCell><TableCell>{formatINR(r.balance)}</TableCell><TableCell><StatusBadge status={st} /></TableCell><TableCell className="text-right"><Button size="sm" variant="outline" onClick={()=>setLedgerId(r.id)}>Select</Button></TableCell></TableRow> })}</TableBody>
          </Table></div>
        </CardContent></Card>
      </div>

      <Dialog open={!!receipt} onOpenChange={(o)=>{ if(!o) setReceipt(null) }}>
        <DialogContent className="max-w-lg"><DialogHeader><DialogTitle>Fee Receipt</DialogTitle><DialogDescription>Payment recorded successfully.</DialogDescription></DialogHeader>
          {receipt && <div className="space-y-2 text-sm">
            <ReceiptRow label="Receipt No" value={receipt.receiptNo} /><ReceiptRow label="Date" value={receipt.paymentDate} /><ReceiptRow label="Student" value={`${receipt.studentName} (${receipt.studentId})`} />
            <ReceiptRow label="Amount" value={formatINR(receipt.amount)} /><ReceiptRow label="Mode" value={receipt.method} /><ReceiptRow label="Reference" value={receipt.transactionId} /><ReceiptRow label="Remarks" value={receipt.remarks || "—"} />
            <div className="pt-3"><Button className="w-full" onClick={()=>window.print()}>Print Receipt</Button></div>
          </div>}
        </DialogContent>
      </Dialog>
    </div>
  )
}
function Info({label,value}:{label:string;value?:string}){ return <div className="rounded-md border bg-muted/20 p-3"><p className="text-xs text-muted-foreground">{label}</p><p className="text-sm font-medium">{value||"—"}</p></div> }
function ReceiptRow({label,value}:{label:string;value:string}){ return <div className="flex justify-between gap-4 border-b py-1"><span className="text-muted-foreground">{label}</span><span className="font-medium text-right">{value}</span></div> }
