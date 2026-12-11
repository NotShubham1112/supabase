"use client"
import * as React from "react"
import Link from "next/link"
import { useAccountantStore } from "@/lib/accountant/store"
import { ACCOUNTANT_DEPARTMENTS, deptMatches, formatINR, feeStatus as calcStatus } from "@/lib/accountant/utils"
import { PageHeader } from "@/components/erp/page-header"
import { StatusBadge } from "@/components/erp/status-badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

export default function FeesOverviewPage() {
  const { rows } = useAccountantStore()
  const [dept, setDept] = React.useState("all")
  const list = rows.filter((r) => deptMatches(r.department, dept))
  const totalDemand = list.reduce((s, r) => s + r.totalFee, 0)
  const collected = list.reduce((s, r) => s + r.paid, 0)
  const pending = list.reduce((s, r) => s + Math.max(0, r.balance), 0)
  const paid = list.filter((r) => calcStatus(r.totalFee, r.paid) === "Paid").length
  const partial = list.filter((r) => calcStatus(r.totalFee, r.paid) === "Partial").length
  const unpaid = list.filter((r) => calcStatus(r.totalFee, r.paid) === "Unpaid").length

  return (
    <div className="space-y-6">
      <PageHeader title="Fee Overview" description="Fee demand, collections, and balances.">
        <Select value={dept} onValueChange={(v)=>setDept(v??"all")}><SelectTrigger className="w-[260px]"><SelectValue placeholder="Department" /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="all">All Departments</SelectItem>{ACCOUNTANT_DEPARTMENTS.map((d)=><SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectGroup></SelectContent></Select>
      </PageHeader>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
        {[ ["Total Fee Demand", formatINR(totalDemand)], ["Total Collected", formatINR(collected)], ["Total Pending", formatINR(pending)], ["Fully Paid Students", String(paid)], ["Partially Paid", String(partial)], ["Unpaid", String(unpaid)] ].map(([label,value])=> (
          <Card key={label}><CardHeader className="pb-2"><CardDescription>{label}</CardDescription><CardTitle className="text-xl">{value}</CardTitle></CardHeader></Card>
        ))}
      </div>
      <Card><CardHeader><CardTitle>Student Fee Records</CardTitle><CardDescription>Calculated from total fee demand and recorded payments.</CardDescription></CardHeader><CardContent>
        <div className="overflow-hidden rounded-lg border"><Table><TableHeader className="bg-muted"><TableRow><TableHead>Student</TableHead><TableHead>PRN</TableHead><TableHead>Department</TableHead><TableHead>Year</TableHead><TableHead>Total</TableHead><TableHead>Paid</TableHead><TableHead>Pending</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
          <TableBody>{list.map((r)=>{ const st=calcStatus(r.totalFee,r.paid); return <TableRow key={r.id}><TableCell className="font-medium">{r.studentName}</TableCell><TableCell className="font-mono text-xs">{r.prn}</TableCell><TableCell>{r.department}</TableCell><TableCell>{r.academicYear}</TableCell><TableCell>{formatINR(r.totalFee)}</TableCell><TableCell>{formatINR(r.paid)}</TableCell><TableCell>{formatINR(Math.max(0,r.balance))}</TableCell><TableCell><StatusBadge status={st} /></TableCell></TableRow> })}</TableBody>
        </Table></div>
        <div className="mt-4 flex gap-2"><Button variant="outline" nativeButton={false} render={<Link href="/accountant-dashboard/fees/collection" />}>Record Payment</Button><Button variant="outline" nativeButton={false} render={<Link href="/accountant-dashboard/fees/pending" />}>Pending Fees</Button></div>
      </CardContent></Card>
    </div>
  )
}
