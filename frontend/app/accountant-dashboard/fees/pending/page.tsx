"use client"
import * as React from "react"
import Link from "next/link"
import { useAccountantStore } from "@/lib/accountant/store"
import { ACCOUNTANT_DEPARTMENTS, deptMatches, formatINR, feeStatus as calcStatus } from "@/lib/accountant/utils"
import { PageHeader, SearchInput } from "@/components/erp/page-header"
import { StatusBadge } from "@/components/erp/status-badge"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { RecordPaymentDialog } from "@/app/accountant-dashboard/page"

export default function PendingFeesPage() {
  const { rows, students } = useAccountantStore()
  const [q, setQ] = React.useState("")
  const [dept, setDept] = React.useState("all")
  const [target, setTarget] = React.useState("")
  const [open, setOpen] = React.useState(false)
  const list = rows.filter((r) => {
    const hay = `${r.studentName} ${r.prn} ${r.mobile}`.toLowerCase()
    return r.balance > 0 && (!q || hay.includes(q.toLowerCase())) && deptMatches(r.department, dept)
  }).sort((a,b)=>b.balance-a.balance)

  return (
    <div className="space-y-6">
      <PageHeader title="Pending Fees" description="Students with outstanding balances." />
      <Card><CardContent className="space-y-4 pt-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <SearchInput value={q} onChange={setQ} placeholder="Search name / PRN..." />
          <Select value={dept} onValueChange={(v)=>setDept(v??"all")}><SelectTrigger className="w-full md:w-[260px]"><SelectValue placeholder="Department" /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="all">All Departments</SelectItem>{ACCOUNTANT_DEPARTMENTS.map((d)=><SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectGroup></SelectContent></Select>
          <div className="md:ml-auto text-sm text-muted-foreground">{list.length} record(s) · {formatINR(list.reduce((s,r)=>s+r.balance,0))} pending</div>
        </div>
        <div className="overflow-hidden rounded-lg border"><Table><TableHeader className="bg-muted"><TableRow><TableHead>PRN</TableHead><TableHead>Student</TableHead><TableHead>Department</TableHead><TableHead className="hidden md:table-cell">Mobile</TableHead><TableHead>Total</TableHead><TableHead>Paid</TableHead><TableHead>Pending</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Action</TableHead></TableRow></TableHeader>
          <TableBody>{list.length===0 ? <TableRow><TableCell colSpan={9} className="h-24 text-center text-muted-foreground">No pending balances.</TableCell></TableRow> : list.map((r)=>{ const sid=students.find(s=>s.studentId===r.studentId)?.id??""; return (
            <TableRow key={r.id}>
              <TableCell className="font-mono text-xs">{r.prn}</TableCell><TableCell className="font-medium">{r.studentName}</TableCell><TableCell>{r.department}</TableCell><TableCell className="hidden md:table-cell">{r.mobile}</TableCell>
              <TableCell>{formatINR(r.totalFee)}</TableCell><TableCell>{formatINR(r.paid)}</TableCell><TableCell>{formatINR(r.balance)}</TableCell><TableCell><StatusBadge status={calcStatus(r.totalFee,r.paid)} /></TableCell>
              <TableCell className="text-right"><div className="flex justify-end gap-2"><Button size="sm" variant="outline" nativeButton={false} render={<Link href={`/accountant-dashboard/students/${sid}?tab=fees`} />}>View</Button><Button size="sm" onClick={()=>{setTarget(r.id); setOpen(true)}}>Record Payment</Button></div></TableCell>
            </TableRow>
          )})}</TableBody>
        </Table></div>
      </CardContent></Card>
      <RecordPaymentDialog open={open} onOpenChange={setOpen} defaultLedgerId={target} />
    </div>
  )
}
