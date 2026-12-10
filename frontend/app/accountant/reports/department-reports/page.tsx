"use client"
import * as React from "react"
import { useAccountantStore } from "@/lib/accountant/store"
import { ACCOUNTANT_DEPARTMENTS, deptMatches, formatINR } from "@/lib/accountant/utils"
import { PageHeader } from "@/components/erp/page-header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"

const cfg = { collected: { label: "Collected", color: "var(--chart-1)" }, outstanding: { label: "Outstanding", color: "var(--chart-3)" } } satisfies ChartConfig

export default function DepartmentReportsPage() {
  const { rows } = useAccountantStore()
  const data = ACCOUNTANT_DEPARTMENTS.map((d) => {
    const ds = rows.filter((r) => deptMatches(r.department, d))
    return { name: d.replace(" Engineering","").replace("Computer Science and","CSE").replace("Computer","CE").replace("Mechanical","ME").replace("Electrical","EE").replace("AI and ML","AI&ML"), full: d, students: ds.length, collected: ds.reduce((s,r)=>s+r.paid,0), outstanding: ds.reduce((s,r)=>s+Math.max(0,r.balance),0), demand: ds.reduce((s,r)=>s+r.totalFee,0) }
  })

  return (
    <div className="space-y-6">
      <PageHeader title="Department Reports" description="Department-wise student and fee distribution." />
      <Card><CardHeader><CardTitle>Collection by Department</CardTitle></CardHeader><CardContent>
        <ChartContainer config={cfg} className="h-[320px] w-full"><BarChart data={data} margin={{left:12,right:12}}><CartesianGrid vertical={false} /><XAxis dataKey="name" tickLine={false} axisLine={false} /><YAxis tickLine={false} axisLine={false} /><ChartTooltip cursor={false} content={<ChartTooltipContent />} /><Bar dataKey="collected" fill="var(--color-collected)" radius={4} /><Bar dataKey="outstanding" fill="var(--color-outstanding)" radius={4} /></BarChart></ChartContainer>
      </CardContent></Card>
      <Card><CardHeader><CardTitle>Department Summary</CardTitle></CardHeader><CardContent><div className="overflow-hidden rounded-lg border"><Table><TableHeader className="bg-muted"><TableRow><TableHead>Department</TableHead><TableHead>Students</TableHead><TableHead>Demand</TableHead><TableHead>Collected</TableHead><TableHead>Outstanding</TableHead></TableRow></TableHeader><TableBody>{data.map((d)=>(<TableRow key={d.full}><TableCell className="font-medium">{d.full}</TableCell><TableCell>{d.students}</TableCell><TableCell>{formatINR(d.demand)}</TableCell><TableCell>{formatINR(d.collected)}</TableCell><TableCell>{formatINR(d.outstanding)}</TableCell></TableRow>))}</TableBody></Table></div></CardContent></Card>
    </div>
  )
}
