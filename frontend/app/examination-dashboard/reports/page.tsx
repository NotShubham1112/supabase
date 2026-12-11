"use client"

import * as React from "react"
import { toast } from "sonner"
import { Download, FileSpreadsheet, FileText, Printer } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { examDepartments, examYears } from "@/components/examination-dashboard/exam-data"

type Report = { id: string; name: string; description: string; format: "PDF" | "Excel"; category: string }

const reports: Report[] = [
  { id: "r1", name: "Student Enrollment Report", description: "Department and year-wise student enrollment summary.", format: "PDF", category: "Students" },
  { id: "r2", name: "Exam Attendance Sheet", description: "Subject-wise attendance sheet for examination halls.", format: "PDF", category: "Examination" },
  { id: "r3", name: "Marks Statement", description: "Consolidated marks statement by department and year.", format: "Excel", category: "Results" },
  { id: "r4", name: "Seat Allotment Report", description: "Room-wise seat allocation for scheduled exams.", format: "PDF", category: "Examination" },
  { id: "r5", name: "Result Analysis Report", description: "Pass/fail analysis with grade distribution.", format: "Excel", category: "Results" },
  { id: "r6", name: "Hall Ticket List", description: "Eligible students list for hall ticket generation.", format: "PDF", category: "Examination" },
]

export default function ReportsPage() {
  const [dept, setDept] = React.useState("all")
  const [year, setYear] = React.useState("all")
  const [generated, setGenerated] = React.useState<Record<string, string>>({})

  function generate(r: Report) {
    const deptLabel = dept === "all" ? "All Departments" : examDepartments.find((d) => d.slug === dept)?.short
    const yearLabel = year === "all" ? "All Years" : examYears.find((y) => y.slug === year)?.label
    setGenerated((p) => ({ ...p, [r.id]: new Date().toLocaleString() }))
    toast.success(`${r.name} generated (${deptLabel}, ${yearLabel}).`)
  }

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Reports</h1>
        <p className="text-sm text-muted-foreground">Generate examination and student reports.</p>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <CardTitle>Report Filters</CardTitle>
            <CardDescription>Apply filters before generating a report.</CardDescription>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Select value={dept} onValueChange={(v) => v && setDept(v)}>
              <SelectTrigger className="w-full sm:w-[220px]"><SelectValue placeholder="Department" /></SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All departments</SelectItem>
                  {examDepartments.map((d) => <SelectItem key={d.slug} value={d.slug}>{d.name}</SelectItem>)}
                </SelectGroup>
              </SelectContent>
            </Select>
            <Select value={year} onValueChange={(v) => v && setYear(v)}>
              <SelectTrigger className="w-full sm:w-[160px]"><SelectValue placeholder="Year" /></SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All years</SelectItem>
                  {examYears.map((y) => <SelectItem key={y.slug} value={y.slug}>{y.label}</SelectItem>)}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader className="bg-muted">
                <TableRow>
                  <TableHead>Report</TableHead>
                  <TableHead className="hidden md:table-cell">Category</TableHead>
                  <TableHead>Format</TableHead>
                  <TableHead className="hidden sm:table-cell">Last Generated</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reports.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>
                      <div className="font-medium">{r.name}</div>
                      <div className="text-xs text-muted-foreground">{r.description}</div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell"><Badge variant="outline">{r.category}</Badge></TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                        {r.format === "Excel" ? <FileSpreadsheet className="size-4" /> : <FileText className="size-4" />}{r.format}
                      </span>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell text-muted-foreground">{generated[r.id] ?? "—"}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" onClick={() => generate(r)}>
                        {r.format === "PDF" ? <Printer className="size-4" /> : <Download className="size-4" />}Generate
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
