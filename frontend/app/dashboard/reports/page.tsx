"use client"

import * as React from "react"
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
import { Badge } from "@/components/ui/badge"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { Bar, BarChart, CartesianGrid, Label as RechartsLabel, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, RadialBar, RadialBarChart, XAxis, YAxis } from "recharts"
import { Download, Printer, FileBarChart2, Users, GraduationCap, CalendarCheck2, IndianRupee, Building2, BookOpen, TrendingUp } from "lucide-react"

function formatINR(amount: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount)
}

function inDateRange(dateStr: string | undefined, from: string, to: string) {
  if (!dateStr) return true
  if (from && dateStr < from) return false
  if (to && dateStr > to) return false
  return true
}

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (v: string | number) => {
    const s = String(v ?? "")
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const csv = [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join("\n")
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
  toast.success("CSV exported.")
}

function printReport(title: string, headers: string[], rows: (string | number)[][], note: string) {
  const win = window.open("", "_blank", "width=1000,height=700")
  if (!win) { toast.error("Popup blocked. Allow popups to print."); return }
  const th = headers.map((h) => `<th style="border:1px solid #ccc;padding:6px;text-align:left;background:#f6f6f6">${h}</th>`).join("")
  const trs = rows.map((r) => `<tr>${r.map((c) => `<td style="border:1px solid #ccc;padding:6px">${String(c ?? "")}</td>`).join("")}</tr>`).join("")
  win.document.write(`<!doctype html><html><head><title>${title}</title></head><body style="font-family:Arial,sans-serif;padding:24px;color:#111">
    <h2 style="margin:0 0 4px 0">${title}</h2>
    <p style="margin:0 0 12px 0;color:#555;font-size:12px">${note}</p>
    <table style="border-collapse:collapse;width:100%;font-size:12px"><thead><tr>${th}</tr></thead><tbody>${trs || `<tr><td colspan="${headers.length}" style="padding:12px;border:1px solid #ccc;text-align:center;color:#666">No data</td></tr>`}</tbody></table>
    <p style="margin-top:16px;font-size:11px;color:#666">Generated from ERP mock data.</p>
  </body></html>`)
  win.document.close()
  win.focus()
  win.print()
}

function SummaryCard({ label, value, icon }: { label: string; value: string | number; icon: React.ReactNode }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-2xl flex items-center gap-2">{icon}{value}</CardTitle>
      </CardHeader>
    </Card>
  )
}

function ReportBlock({
  title, description, note, headers, rows, chartData, chartConfig, chartKey, chartLabel, chart,
}: {
  title: string
  description: string
  note: string
  headers: string[]
  rows: (string | number)[][]
  chartData?: Record<string, string | number>[]
  chartConfig?: ChartConfig
  chartKey?: string
  chartLabel?: string
  chart?: React.ReactNode
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
          <p className="mt-2 text-xs text-muted-foreground">{note}</p>
        </div>
        <div className="flex gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={() => downloadCsv(`${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`, headers, rows)}>
            <Download className="size-4 mr-1" />CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => printReport(title, headers, rows, note)}>
            <Printer className="size-4 mr-1" />Print
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {chart ? chart : chartData && chartData.length > 0 && chartConfig && chartKey ? (
          <div className="rounded-lg border p-3">
            <p className="text-sm font-medium mb-2">{chartLabel ?? "Summary chart"}</p>
            <ChartContainer config={chartConfig} className="h-[260px] w-full">
              <BarChart accessibilityLayer data={chartData} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} interval={0} angle={-20} textAnchor="end" height={60} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={40} />
                <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                <Bar dataKey={chartKey} fill={`var(--color-${chartKey})`} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ChartContainer>
          </div>
        ) : null}
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>{headers.map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow><TableCell colSpan={headers.length} className="h-24 text-center text-muted-foreground">No data for selected filters.</TableCell></TableRow>
              ) : rows.map((row, i) => (
                <TableRow key={i}>{row.map((cell, j) => <TableCell key={j}>{String(cell ?? "")}</TableCell>)}</TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}

export default function ReportsPage() {
  return (
    <RoleGate allow={["Principal", "Administrator", "Faculty", "Accountant"]}>
      <Inner />
    </RoleGate>
  )
}

function Inner() {
  const {
    students, faculty, departments, courses, subjects, academicYears,
    attendance, examinations, results, feeStructures, studentFeeLedger, payments,
  } = useData()

  const [fromDate, setFromDate] = React.useState("")
  const [toDate, setToDate] = React.useState("")
  const [academicYear, setAcademicYear] = React.useState("all")
  const [department, setDepartment] = React.useState("all")
  const [course, setCourse] = React.useState("all")
  const [search, setSearch] = React.useState("")

  const ayName = academicYears.find((a) => a.id === academicYear)?.name ?? academicYear
  const deptName = departments.find((d) => d.id === department)?.name ?? department
  const courseName = courses.find((c) => c.id === course)?.name ?? course
  const q = search.trim().toLowerCase()

  const courseOptions = courses.filter((c) => department === "all" || c.departmentId === department || c.department === deptName)
  const noteBase = `Data source: in-memory ERP mock context. Filters: date ${fromDate || "any"} to ${toDate || "any"}, AY ${academicYear === "all" ? "all" : ayName}, Dept ${department === "all" ? "all" : deptName}, Course ${course === "all" ? "all" : courseName}${q ? `, search "${search}"` : ""}.`

  // STUDENTS
  const filteredStudents = students.filter((s) => {
    if (academicYear !== "all" && s.academicYearId !== academicYear && s.academicYear !== ayName) return false
    if (department !== "all" && s.departmentId !== department && s.department !== deptName) return false
    if (course !== "all" && s.courseId !== course && s.course !== courseName) return false
    if (fromDate || toDate) {
      // use admissionDate when present
      if (!inDateRange(s.admissionDate, fromDate, toDate)) return false
    }
    if (q) {
      const hay = `${s.studentId} ${s.firstName} ${s.lastName} ${s.email} ${s.course} ${s.department} ${s.status}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })

  const studentByDept = departments.map((d) => ({
    name: d.code || d.name,
    fullName: d.name,
    count: filteredStudents.filter((s) => s.departmentId === d.id || s.department === d.name).length,
  })).filter((d) => d.count > 0 || department === "all")

  const studentByStatus = (["Active", "Inactive", "Graduated", "Withdrawn"] as const).map((st) => ({
    name: st,
    count: filteredStudents.filter((s) => s.status === st).length,
  }))

  const studentRows = filteredStudents.map((s) => [s.studentId, `${s.firstName} ${s.lastName}`.trim(), s.department, s.course, `Sem ${s.semester}`, s.division ?? "-", s.status, s.admissionDate])
  const studentHeaders = ["Student ID", "Name", "Department", "Course", "Semester", "Division", "Status", "Admission Date"]
  const totalStudentReports = filteredStudents.length + studentByDept.length + studentByStatus.length
  const studentReportShapeData = [{ name: "reports", reports: totalStudentReports, fill: "var(--color-reports)" }]

  // FACULTY
  const filteredFaculty = faculty.filter((f) => {
    if (department !== "all" && f.department !== deptName) return false
    if (fromDate || toDate) {
      if (!inDateRange(f.joiningDate, fromDate, toDate)) return false
    }
    if (q) {
      const hay = `${f.employeeId} ${f.name} ${f.email} ${f.department} ${f.designation} ${f.status}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
  const facultyByDept = departments.map((d) => ({
    name: d.code || d.name,
    count: filteredFaculty.filter((f) => f.department === d.name).length,
  }))
  const facultyRows = filteredFaculty.map((f) => {
    const subjectCount = subjects.filter((s) => s.facultyId === f.id || s.faculty === f.name).length
    const assignedCourseCount = f.assignedCourses?.length ?? 0
    return [f.employeeId, f.name, f.department, f.designation, f.employmentType, String(subjectCount), String(assignedCourseCount), f.status]
  })
  const facultyHeaders = ["Employee ID", "Name", "Department", "Designation", "Employment", "Subjects (count)", "Assigned Courses", "Status"]

  // ATTENDANCE
  const filteredAttendance = attendance.filter((a) => {
    if (academicYear !== "all" && a.academicYearId !== academicYear && a.academicYear !== ayName) return false
    if (department !== "all" && a.departmentId !== department && a.department !== deptName) return false
    if (course !== "all" && a.courseId !== course && a.course !== courseName) return false
    if (!inDateRange(a.sessionDate ?? a.date, fromDate, toDate)) return false
    if (q) {
      const hay = `${a.studentId} ${a.studentName} ${a.subject} ${a.course} ${a.department}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })

  const subjectAttendanceMap = new Map<string, { subject: string; course: string; present: number; total: number }>()
  for (const a of filteredAttendance) {
    const key = `${a.course}|${a.subject}`
    const e = subjectAttendanceMap.get(key) ?? { subject: a.subject, course: a.course, present: 0, total: 0 }
    e.total += 1
    if (a.status === "Present" || a.status === "Late") e.present += 1
    subjectAttendanceMap.set(key, e)
  }
  const subjectAttendance = Array.from(subjectAttendanceMap.values()).map((e) => ({
    name: e.subject.length > 18 ? e.subject.slice(0, 18) + "…" : e.subject,
    fullSubject: e.subject,
    course: e.course,
    pct: e.total > 0 ? Math.round((e.present / e.total) * 100) : 0,
    present: e.present,
    total: e.total,
  }))
  const subjectAttendanceRows = subjectAttendance.map((e) => [e.fullSubject, e.course, `${e.present}/${e.total}`, `${e.pct}%`])
  const subjectAttendanceHeaders = ["Subject", "Course", "Present/Total", "Attendance %"]

  const studentAttendanceMap = new Map<string, { studentId: string; studentName: string; course: string; present: number; total: number }>()
  for (const a of filteredAttendance) {
    const e = studentAttendanceMap.get(a.studentId) ?? { studentId: a.studentId, studentName: a.studentName, course: a.course, present: 0, total: 0 }
    e.total += 1
    if (a.status === "Present" || a.status === "Late") e.present += 1
    studentAttendanceMap.set(a.studentId, e)
  }
  const studentAttendance = Array.from(studentAttendanceMap.values()).map((e) => ({
    ...e,
    pct: e.total > 0 ? Math.round((e.present / e.total) * 100) : 0,
  })).sort((a, b) => a.pct - b.pct)
  const defaulters = studentAttendance.filter((s) => s.pct < 75)
  const defaulterRows = defaulters.map((s) => [s.studentId, s.studentName, s.course, `${s.present}/${s.total}`, `${s.pct}%`, s.pct < 75 ? "Defaulter (<75%)" : "OK"])
  const defaulterHeaders = ["Student ID", "Name", "Course", "Present/Total", "Attendance %", "Flag"]

  // ACADEMICS / RESULTS
  const filteredResults = results.filter((r) => {
    if (academicYear !== "all" && r.academicYear !== ayName) return false
    if (course !== "all" && r.course !== courseName) return false
    if (department !== "all") {
      // map via course/subject context best-effort
      const student = students.find((s) => s.studentId === r.studentId)
      if (student && student.departmentId !== department && student.department !== deptName) return false
      if (!student) {
        const c = courses.find((cc) => cc.name === r.course)
        if (c && c.departmentId !== department && c.department !== deptName) return false
      }
    }
    if (fromDate || toDate) {
      const ex = examinations.find((e) => e.id === r.examId)
      if (ex && !inDateRange(ex.examDate, fromDate, toDate)) return false
    }
    if (q) {
      const hay = `${r.studentId} ${r.studentName} ${r.course} ${r.subject} ${r.examName} ${r.status}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })

  const overallPass = filteredResults.filter((r) => r.status === "Pass").length
  const overallFail = filteredResults.filter((r) => r.status === "Fail").length
  const passPct = filteredResults.length > 0 ? Math.round((overallPass / filteredResults.length) * 100) : 0

  const subjectPerfMap = new Map<string, { subject: string; course: string; total: number; pass: number; sumPct: number; countPct: number }>()
  for (const r of filteredResults) {
    const key = `${r.course}|${r.subject}`
    const e = subjectPerfMap.get(key) ?? { subject: r.subject, course: r.course, total: 0, pass: 0, sumPct: 0, countPct: 0 }
    e.total += 1
    if (r.status === "Pass") e.pass += 1
    if (!r.absent && typeof r.percentage === "number") { e.sumPct += r.percentage; e.countPct += 1 }
    subjectPerfMap.set(key, e)
  }
  const subjectPerf = Array.from(subjectPerfMap.values()).map((e) => ({
    name: e.subject.length > 18 ? e.subject.slice(0, 18) + "…" : e.subject,
    fullSubject: e.subject,
    course: e.course,
    passPct: e.total > 0 ? Math.round((e.pass / e.total) * 100) : 0,
    avgPct: e.countPct > 0 ? Math.round((e.sumPct / e.countPct) * 10) / 10 : 0,
    pass: e.pass,
    total: e.total,
  }))
  const subjectPerfRows = subjectPerf.map((e) => [e.fullSubject, e.course, `${e.pass}/${e.total}`, `${e.passPct}%`, `${e.avgPct}%`])
  const subjectPerfHeaders = ["Subject", "Course", "Pass/Total", "Pass %", "Avg %"]

  // FINANCE
  const filteredLedger = studentFeeLedger.filter((l) => {
    if (academicYear !== "all" && l.academicYearId !== academicYear && l.academicYear !== ayName) return false
    if (course !== "all" && l.courseId !== course && l.course !== courseName) return false
    if (department !== "all") {
      const c = courses.find((cc) => cc.name === l.course || cc.id === l.courseId)
      if (c && c.departmentId !== department && c.department !== deptName) return false
    }
    if (q) {
      const hay = `${l.studentId} ${l.studentName} ${l.course} ${l.status}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
  const filteredPayments = payments.filter((p) => {
    if (course !== "all" && p.course !== courseName) return false
    if (department !== "all") {
      const c = courses.find((cc) => cc.name === p.course)
      if (c && c.departmentId !== department && c.department !== deptName) return false
    }
    if (!inDateRange(p.paymentDate, fromDate, toDate)) return false
    if (q) {
      const hay = `${p.receiptNo} ${p.studentId} ${p.studentName} ${p.course} ${p.method} ${p.status}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })

  const totalDemand = filteredLedger.reduce((s, l) => s + (l.totalFee || 0), 0)
  const totalCollected = filteredLedger.reduce((s, l) => s + (l.paid || 0), 0)
  const totalOutstanding = filteredLedger.reduce((s, l) => s + (l.balance || 0), 0)
  const collectionRate = totalDemand > 0 ? Math.round((totalCollected / totalDemand) * 100) : 0

  const feeByCourseMap = new Map<string, { name: string; collected: number; outstanding: number }>()
  for (const l of filteredLedger) {
    const e = feeByCourseMap.get(l.course) ?? { name: l.course, collected: 0, outstanding: 0 }
    e.collected += l.paid || 0
    e.outstanding += l.balance || 0
    feeByCourseMap.set(l.course, e)
  }
  const feeByCourse = Array.from(feeByCourseMap.values()).map((e) => ({ ...e, name: e.name.length > 18 ? e.name.replace("B.Tech ", "BTech ") : e.name }))

  const ledgerRows = filteredLedger.map((l) => [l.studentId, l.studentName, l.course, l.academicYear, formatINR(l.totalFee), formatINR(l.paid), formatINR(l.balance), l.status])
  const ledgerHeaders = ["Student ID", "Student", "Course", "Academic Year", "Total Fee", "Paid", "Balance", "Status"]
  const paymentRows = filteredPayments.map((p) => [p.receiptNo, p.studentId, p.studentName, p.course, formatINR(p.amount), p.paymentDate, p.method, p.status])
  const paymentHeaders = ["Receipt No", "Student ID", "Student", "Course", "Amount", "Date", "Method", "Status"]

  // DEPARTMENTS
  const deptStrength = departments.filter((d) => department === "all" || d.id === department || d.name === deptName).map((d) => {
    const studentCount = students.filter((s) => (s.departmentId === d.id || s.department === d.name) && (academicYear === "all" || s.academicYearId === academicYear || s.academicYear === ayName) && (course === "all" || s.courseId === course || s.course === courseName)).length
    const facultyCount = faculty.filter((f) => f.department === d.name).length
    const courseCount = courses.filter((c) => c.departmentId === d.id || c.department === d.name).length
    const deptSubjects = subjects.filter((sub) => {
      const c = courses.find((cc) => cc.id === sub.courseId || cc.name === sub.course)
      return c?.departmentId === d.id || c?.department === d.name
    }).length
    return { name: d.code || d.name, fullName: d.name, hod: d.hod, students: studentCount, faculty: facultyCount, courses: courseCount, subjects: deptSubjects, status: d.status }
  })
  const deptRows = deptStrength.map((d) => [d.fullName, d.hod, String(d.courses), String(d.subjects), String(d.faculty), String(d.students), d.status])
  const deptHeaders = ["Department", "HOD", "Courses", "Subjects", "Faculty", "Students", "Status"]

  const studentsRadarConfig = { count: { label: "Students", color: "var(--chart-1)" } } satisfies ChartConfig
  const reportsConfig = { reports: { label: "Reports", color: "var(--chart-2)" } } satisfies ChartConfig
  const facultyChartConfig = { count: { label: "Faculty", color: "var(--chart-2)" } } satisfies ChartConfig
  const attendanceChartConfig = { pct: { label: "Attendance %", color: "var(--chart-3)" } } satisfies ChartConfig
  const perfChartConfig = { passPct: { label: "Pass %", color: "var(--chart-4)" } } satisfies ChartConfig
  const feeChartConfig = { collected: { label: "Collected", color: "var(--chart-1)" } } satisfies ChartConfig
  const deptChartConfig = { students: { label: "Students", color: "var(--chart-5)" } } satisfies ChartConfig

  return (
    <div className="space-y-6">
      <PageHeader title="Reports" description="Reporting centre for students, faculty, attendance, academics, finance, and departments (mock data)." />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Common Filters</CardTitle>
          <CardDescription>Applied to report sections where relevant. Date range is used for attendance/payment/exam-date based filtering and admission-date filtering for students.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
          <div className="space-y-1.5"><RechartsLabel>From Date</RechartsLabel><Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} /></div>
          <div className="space-y-1.5"><RechartsLabel>To Date</RechartsLabel><Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} /></div>
          <div className="space-y-1.5"><RechartsLabel>Academic Year</RechartsLabel>
            <Select value={academicYear} onValueChange={(v) => setAcademicYear(v ?? "all")}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent><SelectGroup>
                <SelectItem value="all">All Academic Years</SelectItem>
                {academicYears.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
              </SelectGroup></SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5"><RechartsLabel>Department</RechartsLabel>
            <Select value={department} onValueChange={(v) => { setDepartment(v ?? "all"); setCourse("all") }}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent><SelectGroup>
                <SelectItem value="all">All Departments</SelectItem>
                {departments.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
              </SelectGroup></SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5"><RechartsLabel>Course</RechartsLabel>
            <Select value={course} onValueChange={(v) => setCourse(v ?? "all")}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent><SelectGroup>
                <SelectItem value="all">All Courses</SelectItem>
                {courseOptions.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectGroup></SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5"><RechartsLabel>Search</RechartsLabel><Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Student, faculty, subject..." /></div>
        </CardContent>
      </Card>

      <Tabs defaultValue="students" className="space-y-4">
        <TabsList className="flex flex-wrap h-auto">
          <TabsTrigger value="students">Students</TabsTrigger>
          <TabsTrigger value="faculty">Faculty</TabsTrigger>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
          <TabsTrigger value="academics">Academics</TabsTrigger>
          <TabsTrigger value="finance">Finance</TabsTrigger>
          <TabsTrigger value="departments">Departments</TabsTrigger>
        </TabsList>

        <TabsContent value="students" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <SummaryCard label="Total Students" value={filteredStudents.length} icon={<Users className="size-5 text-muted-foreground" />} />
            <SummaryCard label="Active" value={filteredStudents.filter((s) => s.status === "Active").length} icon={<GraduationCap className="size-5 text-muted-foreground" />} />
            <SummaryCard label="Graduated" value={filteredStudents.filter((s) => s.status === "Graduated").length} icon={<FileBarChart2 className="size-5 text-muted-foreground" />} />
            <SummaryCard label="Departments Covered" value={new Set(filteredStudents.map((s) => s.department)).size} icon={<Building2 className="size-5 text-muted-foreground" />} />
          </div>
          <ReportBlock
            title="Student Enrollment by Department / Status"
            description="Enrollment list with department, course, semester, and status."
            note={noteBase + " Source entities: students."}
            headers={studentHeaders}
            rows={studentRows}
            chart={(
              <div className="grid gap-4 lg:grid-cols-2">
                <div className="rounded-lg border p-3">
                  <p className="mb-2 text-sm font-medium">Students by Department (Radar)</p>
                  <ChartContainer config={studentsRadarConfig} className="mx-auto aspect-square max-h-[280px]">
                    <RadarChart data={studentByDept}>
                      <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                      <PolarAngleAxis dataKey="name" />
                      <PolarGrid />
                      <Radar dataKey="count" fill="var(--color-count)" fillOpacity={0.6} name="Students" />
                    </RadarChart>
                  </ChartContainer>
                </div>
                <div className="rounded-lg border p-3">
                  <p className="mb-2 text-sm font-medium">Total Student Reports</p>
                  <ChartContainer config={reportsConfig} className="mx-auto aspect-square max-h-[280px]">
                    <RadialBarChart data={studentReportShapeData} endAngle={100} innerRadius={65} outerRadius={95}>
                      <PolarGrid gridType="circle" radialLines={false} stroke="none" className="first:fill-muted last:fill-background" polarRadius={[86, 74]} />
                      <RadialBar dataKey="reports" background />
                      <PolarRadiusAxis tick={false} tickLine={false} axisLine={false}>
                        <RechartsLabel
                          content={({ viewBox }) => {
                            if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                              return (
                                <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                                  <tspan x={viewBox.cx} y={viewBox.cy} className="fill-foreground text-4xl font-bold">
                                    {totalStudentReports.toLocaleString()}
                                  </tspan>
                                  <tspan x={viewBox.cx} y={(viewBox.cy || 0) + 24} className="fill-muted-foreground">
                                    Reports
                                  </tspan>
                                </text>
                              )
                            }
                          }}
                        />
                      </PolarRadiusAxis>
                    </RadialBarChart>
                  </ChartContainer>
                  <div className="mt-2 text-center text-xs text-muted-foreground">
                    {studentByDept.length} departments · {studentByStatus.filter((s) => s.count > 0).length} status groups
                  </div>
                </div>
              </div>
            )}
          />
          <Card>
            <CardHeader><CardTitle className="text-base">Status Breakdown</CardTitle><CardDescription>Quick status distribution for current filters.</CardDescription></CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {studentByStatus.map((s) => <Badge key={s.name} variant="secondary">{s.name}: {s.count}</Badge>)}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="faculty" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <SummaryCard label="Faculty Members" value={filteredFaculty.length} icon={<Users className="size-5 text-muted-foreground" />} />
            <SummaryCard label="Active" value={filteredFaculty.filter((f) => f.status === "Active").length} icon={<GraduationCap className="size-5 text-muted-foreground" />} />
            <SummaryCard label="On Leave" value={filteredFaculty.filter((f) => f.status === "On Leave").length} icon={<CalendarCheck2 className="size-5 text-muted-foreground" />} />
            <SummaryCard label="Total Subjects Mapped" value={subjects.filter((s) => filteredFaculty.some((f) => f.id === s.facultyId || f.name === s.faculty)).length} icon={<BookOpen className="size-5 text-muted-foreground" />} />
          </div>
          <ReportBlock
            title="Faculty by Department / Workload"
            description="Faculty roster with subject count and assigned course count."
            note={noteBase + " Source entities: faculty, subjects."}
            headers={facultyHeaders}
            rows={facultyRows}
            chartData={facultyByDept}
            chartConfig={facultyChartConfig}
            chartKey="count"
            chartLabel="Faculty by Department"
          />
        </TabsContent>

        <TabsContent value="attendance" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <SummaryCard label="Attendance Records" value={filteredAttendance.length} icon={<CalendarCheck2 className="size-5 text-muted-foreground" />} />
            <SummaryCard label="Present/Late Marks" value={filteredAttendance.filter((a) => a.status === "Present" || a.status === "Late").length} icon={<Users className="size-5 text-muted-foreground" />} />
            <SummaryCard label="Absent Marks" value={filteredAttendance.filter((a) => a.status === "Absent").length} icon={<FileBarChart2 className="size-5 text-muted-foreground" />} />
            <SummaryCard label="Defaulters (<75%)" value={defaulters.length} icon={<Building2 className="size-5 text-muted-foreground" />} />
          </div>
          <ReportBlock
            title="Subject-wise Attendance"
            description="Attendance percentage per subject (Present + Late counted as attended)."
            note={noteBase + " Source entities: attendance."}
            headers={subjectAttendanceHeaders}
            rows={subjectAttendanceRows}
            chartData={subjectAttendance.map((s) => ({ name: s.name, pct: s.pct }))}
            chartConfig={attendanceChartConfig}
            chartKey="pct"
            chartLabel="Attendance % by Subject"
          />
          <ReportBlock
            title="Defaulters / Student-wise Attendance"
            description="Students below 75% attendance shown first; full filtered student attendance included."
            note={noteBase + " Source entities: attendance."}
            headers={defaulterHeaders}
            rows={studentAttendance.map((s) => [s.studentId, s.studentName, s.course, `${s.present}/${s.total}`, `${s.pct}%`, s.pct < 75 ? "Defaulter (<75%)" : "OK"])}
          />
        </TabsContent>

        <TabsContent value="academics" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <SummaryCard label="Result Records" value={filteredResults.length} icon={<FileBarChart2 className="size-5 text-muted-foreground" />} />
            <SummaryCard label="Pass" value={overallPass} icon={<GraduationCap className="size-5 text-muted-foreground" />} />
            <SummaryCard label="Fail" value={overallFail} icon={<Users className="size-5 text-muted-foreground" />} />
            <SummaryCard label="Pass %" value={`${passPct}%`} icon={<BookOpen className="size-5 text-muted-foreground" />} />
          </div>
          <ReportBlock
            title="Subject Performance / Pass %"
            description="Per subject pass count, pass percentage, and average percentage."
            note={noteBase + " Source entities: results, examinations."}
            headers={subjectPerfHeaders}
            rows={subjectPerfRows}
            chartData={subjectPerf.map((s) => ({ name: s.name, passPct: s.passPct }))}
            chartConfig={perfChartConfig}
            chartKey="passPct"
            chartLabel="Pass % by Subject"
          />
          <ReportBlock
            title="Exam Result Records"
            description="Underlying result records used for academic report calculations."
            note={noteBase + " Source entities: results."}
            headers={["Exam", "Student", "Course", "Subject", "Marks", "Percentage", "Grade", "Status"]}
            rows={filteredResults.map((r) => [r.examName, `${r.studentName} (${r.studentId})`, r.course, r.subject, r.absent ? "AB" : `${r.marksObtained}/${r.maxMarks}`, r.absent ? "0%" : `${r.percentage ?? 0}%`, r.grade, r.status])}
          />
        </TabsContent>

        <TabsContent value="finance" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <SummaryCard label="Total Demand" value={formatINR(totalDemand)} icon={<IndianRupee className="size-5 text-muted-foreground" />} />
            <SummaryCard label="Collected" value={formatINR(totalCollected)} icon={<WalletIcon />} />
            <SummaryCard label="Outstanding" value={formatINR(totalOutstanding)} icon={<FileBarChart2 className="size-5 text-muted-foreground" />} />
            <SummaryCard label="Collection Rate" value={`${collectionRate}%`} icon={<CalendarCheck2 className="size-5 text-muted-foreground" />} />
          </div>
          <ReportBlock
            title="Fee Collection / Outstanding by Course"
            description="Course-wise collected and outstanding amounts from student fee ledger."
            note={noteBase + " Source entities: studentFeeLedger, payments."}
            headers={["Course", "Collected", "Outstanding"]}
            rows={feeByCourseMap.size === 0 ? [] : Array.from(feeByCourseMap.values()).map((e) => [e.name, formatINR(e.collected), formatINR(e.outstanding)])}
            chartData={feeByCourse}
            chartConfig={feeChartConfig}
            chartKey="collected"
            chartLabel="Collected Amount by Course"
          />
          <ReportBlock
            title="Student Fee Ledger"
            description="Ledger entries with demand, paid, balance, and status."
            note={noteBase + " Source entities: studentFeeLedger."}
            headers={ledgerHeaders}
            rows={ledgerRows}
          />
          <ReportBlock
            title="Payment History"
            description="Recorded payment transactions."
            note={noteBase + " Source entities: payments."}
            headers={paymentHeaders}
            rows={paymentRows}
          />
        </TabsContent>

        <TabsContent value="departments" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <SummaryCard label="Departments" value={deptStrength.length} icon={<Building2 className="size-5 text-muted-foreground" />} />
            <SummaryCard label="Total Courses" value={deptStrength.reduce((s, d) => s + d.courses, 0)} icon={<BookOpen className="size-5 text-muted-foreground" />} />
            <SummaryCard label="Total Faculty" value={deptStrength.reduce((s, d) => s + d.faculty, 0)} icon={<Users className="size-5 text-muted-foreground" />} />
            <SummaryCard label="Total Students" value={deptStrength.reduce((s, d) => s + d.students, 0)} icon={<GraduationCap className="size-5 text-muted-foreground" />} />
          </div>
          <ReportBlock
            title="Department-wise Strength"
            description="Courses, subjects, faculty, and student counts per department."
            note={noteBase + " Source entities: departments, courses, subjects, faculty, students."}
            headers={deptHeaders}
            rows={deptRows}
            chartData={deptStrength.map((d) => ({ name: d.name, students: d.students }))}
            chartConfig={deptChartConfig}
            chartKey="students"
            chartLabel="Students by Department"
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}

function WalletIcon() {
  return <IndianRupee className="size-5 text-muted-foreground" />
}
