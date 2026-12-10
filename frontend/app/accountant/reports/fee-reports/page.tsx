"use client"
import * as React from "react"
import { useAccountantStore } from "@/lib/accountant/store"
import { ACCOUNTANT_DEPARTMENTS, deptMatches, formatINR, feeStatus as calcStatus } from "@/lib/accountant/utils"
import { PageHeader } from "@/components/erp/page-header"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Download } from "lucide-react"

function downloadCsv(name: string, headers: string[], rows: (string|number)[][]) {
  const esc = (v:string|number)=>`"${String(v ?? "").replace(/"/g,'""')}"`
  const csv = [headers.map(esc).join(","), ...rows.map(r=>r.map(esc).join(",")).join("\n")].join("\n")
  const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8;"})); a.download=name; a.click(); URL.revokeObjectURL(a.href)
}

export default function FeeReportsPage() {
  const { rows } = useAccountantStore()
  const [dept, setDept] = React.useState("all")
  const list = rows.filter((r)=>deptMatches(r.department, dept))
  const totalDemand=list.reduce((s,r)=>s+r.totalFee,0); const collected=list.reduce((s,r)=>s+r.paid,0); const outstanding=list.reduce((s,r)=>s+Math.max(0,r.balance),0)
  const paid=list.filter(r=>calcStatus(r.totalFee,r.paid)==="Paid").length; const partial=list.filter(r=>calcStatus(r.totalFee,r.paid)==="Partial").length; const unpaid=list.filter(r=>calcStatus(r.totalFee,r.paid)==="Unpaid").length
  const byDept = ACCOUNTANT_DEPARTMENTS.map((d)=>{ const ds=rows.filter(r=>deptMatches(r.department,d)); return {dept:d, demand:ds.reduce((s,r)=>s+r.totalFee,0), collected:ds.reduce((s,r)=>s+r.paid,0), outstanding:ds.reduce((s,r)=>s+Math.max(0,r.balance),0), students:ds.length } })
  const byYearMap = new Map<string,{year:string;demand:number;collected:number;outstanding:number}>()
  for(const r of list){ const e=byYearMap.get(r.academicYear)||{year:r.academicYear,demand:0,collected:0,outstanding:0}; e.demand+=r.totalFee; e.collected+=r.paid; e.outstanding+=Math.max(0,r.balance); byYearMap.set(r.academicYear,e) }
  const byYear=[...byYearMap.values()]

  return (
    <div className="space-y-6">
      <PageHeader title="Fee Reports" description="Collection and outstanding fee reports.">
        <Select value={dept} onValueChange={(v)=>setDept(v??"all")}><SelectTrigger className="w-[260px]"><SelectValue placeholder="Department" /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="all">All Departments</SelectItem>{ACCOUNTANT_DEPARTMENTS.map((d)=><SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectGroup></SelectContent></Select>
        <Button variant="outline" onClick={()=>downloadCsv("fee-report.csv",["Department","Students","Demand","Collected","Outstanding"], byDept.map(d=>[d.dept,d.students,d.demand,d.collected,d.outstanding]))}><Download className="size-4" />Export CSV</Button>
      </PageHeader>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[["Total Demand",formatINR(totalDemand)],["Total Collection",formatINR(collected)],["Total Outstanding",formatINR(outstanding)],["Collection %", totalDemand?`${Math.round((collected/totalDemand)*100)}%`:"0%"]].map(([l,v])=> <Card key={l}><CardHeader className="pb-2"><CardDescription>{l}</CardDescription><CardTitle className="text-2xl">{v}</CardTitle></CardHeader></Card>)}
      </div>
      <Card><CardHeader><CardTitle>Collection Summary</CardTitle><CardDescription>Paid {paid} · Partial {partial} · Unpaid {unpaid}</CardDescription></CardHeader></Card>
      <Card><CardHeader><CardTitle>Department-wise Fee Report</CardTitle></CardHeader><CardContent><div className="overflow-hidden rounded-lg border"><Table><TableHeader className="bg-muted"><TableRow><TableHead>Department</TableHead><TableHead>Students</TableHead><TableHead>Demand</TableHead><TableHead>Collected</TableHead><TableHead>Outstanding</TableHead></TableRow></TableHeader><TableBody>{byDept.map((d)=>(<TableRow key={d.dept}><TableCell className="font-medium">{d.dept}</TableCell><TableCell>{d.students}</TableCell><TableCell>{formatINR(d.demand)}</TableCell><TableCell>{formatINR(d.collected)}</TableCell><TableCell>{formatINR(d.outstanding)}</TableCell></TableRow>))}</TableBody></Table></div></CardContent></Card>
      <Card><CardHeader><CardTitle>Academic Year Report</CardTitle></CardHeader><CardContent><div className="overflow-hidden rounded-lg border"><Table><TableHeader className="bg-muted"><TableRow><TableHead>Academic Year</TableHead><TableHead>Demand</TableHead><TableHead>Collected</TableHead><TableHead>Outstanding</TableHead></TableRow></TableHeader><TableBody>{byYear.length===0?<TableRow><TableCell colSpan={4} className="h-20 text-center text-muted-foreground">No data.</TableCell></TableRow>:byYear.map((y)=>(<TableRow key={y.year}><TableCell className="font-medium">{y.year}</TableCell><TableCell>{formatINR(y.demand)}</TableCell><TableCell>{formatINR(y.collected)}</TableCell><TableCell>{formatINR(y.outstanding)}</TableCell></TableRow>))}</TableBody></Table></div></CardContent></Card>
    </div>
  )
}
