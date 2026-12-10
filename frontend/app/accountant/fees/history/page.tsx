"use client"
import * as React from "react"
import { useAccountantStore } from "@/lib/accountant/store"
import { ACCOUNTANT_DEPARTMENTS, deptMatches, formatINR } from "@/lib/accountant/utils"
import { PageHeader, SearchInput } from "@/components/erp/page-header"
import { StatusBadge } from "@/components/erp/status-badge"
import { Card, CardContent } from "@/components/ui/card"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

export default function PaymentHistoryPage() {
  const { payments, rows } = useAccountantStore()
  const [q, setQ] = React.useState("")
  const [dept, setDept] = React.useState("all")
  const list = payments.filter((p) => {
    const row = rows.find((r) => r.studentId === p.studentId)
    const hay = `${p.receiptNo} ${p.studentName} ${p.studentId} ${p.transactionId}`.toLowerCase()
    return (!q || hay.includes(q.toLowerCase())) && (dept === "all" || (row ? deptMatches(row.department, dept) : false))
  }).sort((a,b)=>(b.paymentDate||"").localeCompare(a.paymentDate||""))

  return (
    <div className="space-y-6">
      <PageHeader title="Payment History" description="All recorded payment transactions." />
      <Card><CardContent className="space-y-4 pt-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <SearchInput value={q} onChange={setQ} placeholder="Search receipt / student / reference..." />
          <Select value={dept} onValueChange={(v)=>setDept(v??"all")}><SelectTrigger className="w-full md:w-[260px]"><SelectValue placeholder="Department" /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="all">All Departments</SelectItem>{ACCOUNTANT_DEPARTMENTS.map((d)=><SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectGroup></SelectContent></Select>
          <div className="md:ml-auto text-sm text-muted-foreground">{list.length} record(s) · {formatINR(list.reduce((s,p)=>s+p.amount,0))}</div>
        </div>
        <div className="overflow-hidden rounded-lg border"><Table><TableHeader className="bg-muted"><TableRow><TableHead>Receipt</TableHead><TableHead>Student</TableHead><TableHead>PRN/ID</TableHead><TableHead className="hidden md:table-cell">Department</TableHead><TableHead>Amount</TableHead><TableHead>Mode</TableHead><TableHead>Date</TableHead><TableHead className="hidden lg:table-cell">Recorded By</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
          <TableBody>{list.length===0 ? <TableRow><TableCell colSpan={9} className="h-24 text-center text-muted-foreground">No payments found.</TableCell></TableRow> : list.map((p)=>{ const row = rows.find((r)=>r.studentId===p.studentId); return (
            <TableRow key={p.id}>
              <TableCell className="font-mono text-xs">{p.receiptNo}</TableCell><TableCell className="font-medium">{p.studentName}</TableCell><TableCell className="font-mono text-xs">{p.studentId}</TableCell>
              <TableCell className="hidden md:table-cell">{row?.department ?? "—"}</TableCell><TableCell>{formatINR(p.amount)}</TableCell><TableCell>{p.method}</TableCell><TableCell>{p.paymentDate}</TableCell><TableCell className="hidden lg:table-cell">{p.recordedBy || "—"}</TableCell><TableCell><StatusBadge status={p.status==="Recorded"?"Paid":p.status} /></TableCell>
            </TableRow>
          )})}</TableBody>
        </Table></div>
      </CardContent></Card>
    </div>
  )
}
