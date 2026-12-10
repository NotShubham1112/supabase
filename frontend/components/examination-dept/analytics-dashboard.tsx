"use client"

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { Badge } from "@/components/ui/badge"
import { examDepartments, examStudents } from "./exam-data"

const byDept = examDepartments.map((d) => {
  const rows = examStudents.filter((s) => s.departmentSlug === d.slug)
  return { dept: d.short, active: rows.filter((s) => s.status === "Active").length, passout: rows.filter((s) => s.status === "Passout").length }
})

// Criteria/values to be wired to real exam results later.
const passData = [
  { dept: "CSE", pass: 92, fail: 8 },
  { dept: "ECE", pass: 88, fail: 12 },
  { dept: "ME", pass: 85, fail: 15 },
  { dept: "CE", pass: 90, fail: 10 },
  { dept: "EE", pass: 87, fail: 13 },
]

const barConfig = { active: { label: "Active", color: "var(--chart-1)" }, passout: { label: "Passout", color: "var(--chart-3)" } } satisfies ChartConfig
const passConfig = { pass: { label: "Pass %", color: "var(--chart-2)" }, fail: { label: "Fail %", color: "var(--chart-5)" } } satisfies ChartConfig

export function AnalyticsDashboard() {
  const total = examStudents.length
  const active = examStudents.filter((s) => s.status === "Active").length
  const passout = examStudents.filter((s) => s.status === "Passout").length
  const depts = examDepartments.length

  const kpis = [
    { label: "Total Students", value: String(total), note: "Across all departments" },
    { label: "Active Students", value: String(active), note: "Currently enrolled" },
    { label: "Passout Students", value: String(passout), note: "Archived records" },
    { label: "Departments", value: String(depts), note: "Under examination" },
    // Placeholder KPI cards — criteria will be provided later.
    { label: "Avg Pass Rate", value: "88.4%", note: "Placeholder metric" },
    { label: "Pending Results", value: "12", note: "Placeholder metric" },
  ]

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs dark:*:data-[slot=card]:bg-card">
        {kpis.map((k) => (
          <Card key={k.label} className="@container/card">
            <CardHeader className="pb-2">
              <CardDescription>{k.label}</CardDescription>
              <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">{k.value}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">{k.note}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Department-wise Students</CardTitle>
            <CardDescription>Active vs passout counts by department (from exam records).</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={barConfig} className="h-[280px] w-full">
              <BarChart data={byDept} margin={{ left: 12, right: 12 }}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="dept" tickLine={false} axisLine={false} tickMargin={8} />
                <YAxis tickLine={false} axisLine={false} />
                <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
                <Bar dataKey="active" fill="var(--color-active)" radius={4} />
                <Bar dataKey="passout" fill="var(--color-passout)" radius={4} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle>Pass / Fail Overview</CardTitle>
                <CardDescription>Department pass rate distribution.</CardDescription>
              </div>
              <Badge variant="outline">Placeholder</Badge>
            </div>
          </CardHeader>
          <CardContent>
            {/* Criteria for pass/fail calculation will be provided later. */}
            <ChartContainer config={passConfig} className="h-[280px] w-full">
              <BarChart data={passData} layout="vertical" margin={{ left: 0, right: 16 }}>
                <CartesianGrid horizontal={false} />
                <XAxis type="number" hide />
                <YAxis dataKey="dept" type="category" tickLine={false} axisLine={false} width={40} />
                <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                <Bar dataKey="pass" stackId="a" fill="var(--color-pass)" radius={[4, 0, 0, 4]} />
                <Bar dataKey="fail" stackId="a" fill="var(--color-fail)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
