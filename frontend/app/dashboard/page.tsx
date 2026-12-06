"use client"

import * as React from "react"
import Link from "next/link"
import {
  GraduationCap, Users, Building2, IndianRupee, ClipboardCheck,
  TrendingUp, TrendingDown, AlertTriangle, CalendarDays, Bell, CheckCircle2,
  Clock, ArrowRight, UserPlus, FileCheck, Megaphone, BarChart3, BookOpen, CircleAlert,
} from "lucide-react"
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { Bar, BarChart, CartesianGrid, Label, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, RadialBar, RadialBarChart, XAxis, YAxis } from "recharts"
import DashboardRoleGuard from "@/components/erp/dashboard-guard"
import { useData } from "@/components/erp/data-context"

const enrollmentRadarConfig = {
  students: { label: "Students", color: "var(--chart-1)" },
} satisfies ChartConfig

const trendConfig = {
  views: { label: "Attendance" },
  present: { label: "Present/Late", color: "var(--chart-1)" },
  absent: { label: "Absent", color: "var(--chart-3)" },
} satisfies ChartConfig

const feeConfig = {
  collected: { label: "Collected", color: "var(--chart-1)" },
  outstanding: { label: "Outstanding", color: "var(--chart-3)" },
} satisfies ChartConfig

const deptPerfConfig = {
  students: { label: "Students", color: "var(--chart-1)" },
  faculty: { label: "Faculty", color: "var(--chart-3)" },
} satisfies ChartConfig

function pct(n: number, d: number) {
  return d === 0 ? 0 : Math.round((n / d) * 100)
}

function formatINR(amount: number) {
  if (amount >= 100000) return `Rs ${(amount / 100000).toFixed(2)}L`
  if (amount >= 1000) return `Rs ${(amount / 1000).toFixed(1)}K`
  return `Rs ${amount.toFixed(0)}`
}

function Kpi({ label, value, note, icon: Icon, trend, trendUp }: { label: string; value: string; note: string; icon: React.ElementType; trend: string; trendUp: boolean }) {
  return (
    <Card className="@container/card">
      <CardHeader>
        <CardDescription className="flex items-center gap-2"><Icon className="size-4" />{label}</CardDescription>
        <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">{value}</CardTitle>
        <CardAction>
          <Badge variant="outline" className={trendUp ? "text-emerald-600" : "text-amber-600"}>
            {trendUp ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}{trend}
          </Badge>
        </CardAction>
      </CardHeader>
      <CardFooter className="flex-col items-start gap-1.5 text-sm">
        <div className="text-muted-foreground">{note}</div>
      </CardFooter>
    </Card>
  )
}

const demoApprovals = [
  { id: "ap1", item: "Leave application - Prof. A. Desai", dept: "Computer Engineering", age: "2 days", priority: "Normal" },
  { id: "ap2", item: "Budget request - Lab equipment (MECH)", dept: "Mechanical Engineering", age: "1 day", priority: "High" },
  { id: "ap3", item: "New course proposal - AI & DS", dept: "Computer Engineering", age: "5 days", priority: "Normal" },
  { id: "ap4", item: "Scholarship approval - 8 students", dept: "Accounts", age: "3 days", priority: "High" },
] as const

export default function Page() {
  return (
    <DashboardRoleGuard>
      <PrincipalDashboard />
    </DashboardRoleGuard>
  )
}

function PrincipalDashboard() {
  const { students, faculty, departments, courses, attendance, payments, feeStructures, examinations, announcements, results, academicYears, documents } = useData()
  const [term, setTerm] = React.useState("current")

  const currentYear = academicYears.find((y) => y.isCurrent)?.name ?? "2024-25"
  const activeStudents = students.filter((s) => s.status === "Active")
  const activeFaculty = faculty.filter((f) => f.status === "Active")
  const activeDepartments = departments.filter((d) => d.status === "Active")
  const activeCourses = courses.filter((c) => c.status === "Active")

  const latestAttendanceDate = attendance
    .map((a) => a.date)
    .sort()
    .at(-1)
  const latestAttendance = latestAttendanceDate ? attendance.filter((a) => a.date === latestAttendanceDate) : []
  const latestPresent = latestAttendance.filter((a) => a.status === "Present" || a.status === "Late").length
  const latestAttendancePct = pct(latestPresent, latestAttendance.length)

  const attendanceByDate = Array.from(
    attendance.reduce((map, rec) => {
      const row = map.get(rec.date) ?? { date: rec.date, present: 0, absent: 0, total: 0 }
      row.total += 1
      if (rec.status === "Present" || rec.status === "Late") row.present += 1
      else row.absent += 1
      map.set(rec.date, row)
      return map
    }, new Map<string, { date: string; present: number; absent: number; total: number }>())
  )
    .map(([, v]) => ({ date: v.date, label: v.date.slice(5), rate: pct(v.present, v.total), present: v.present, absent: v.absent }))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-6)

  const lowAttendanceSubjects = Array.from(
    attendance.reduce((map, rec) => {
      const key = `${rec.department}||${rec.subject}`
      const row = map.get(key) ?? { department: rec.department, subject: rec.subject, present: 0, total: 0 }
      row.total += 1
      if (rec.status === "Present" || rec.status === "Late") row.present += 1
      map.set(key, row)
      return map
    }, new Map<string, { department: string; subject: string; present: number; total: number }>())
  )
    .map(([, v]) => ({ ...v, rate: pct(v.present, v.total) }))
    .filter((v) => v.total > 0)
    .sort((a, b) => a.rate - b.rate)
    .slice(0, 4)

  const totalDemand = feeStructures.reduce((sum, f) => sum + (f.amount ?? 0), 0)
  const collected = payments.filter((p) => p.status === "Paid").reduce((sum, p) => sum + (p.amount ?? 0), 0)
  const outstanding = Math.max(0, totalDemand - collected)
  const collectionPct = pct(collected, totalDemand)
  const feeData = [{ name: "fees", collected, outstanding }]
  const pendingPayments = payments.filter((p) => p.status === "Pending" || p.status === "Failed")

  const enrollmentByDept = departments.map((d) => ({
    dept: d.code,
    deptFull: d.name,
    students: students.filter((s) => s.department === d.name).length,
  }))
  const enrollmentByProgram = courses.map((c) => ({
    program: c.code,
    name: c.name,
    students: students.filter((s) => s.course === c.name).length,
    department: c.department,
  }))

  const resultsTotal = results.length
  const resultsPass = results.filter((r) => r.status === "Pass").length
  const passPct = pct(resultsPass, resultsTotal)
  const avgScorePct = resultsTotal === 0 ? 0 : Math.round(results.reduce((sum, r) => sum + (r.marksObtained / r.maxMarks) * 100, 0) / resultsTotal)

  const deptPerformance = departments.map((d) => {
    const deptStudents = students.filter((s) => s.department === d.name).length
    const deptFaculty = faculty.filter((f) => f.department === d.name).length
    const deptAttendance = attendance.filter((a) => a.department === d.name)
    const deptPresent = deptAttendance.filter((a) => a.status === "Present" || a.status === "Late").length
    return {
      department: d.name,
      code: d.code,
      students: deptStudents,
      faculty: deptFaculty,
      attendance: pct(deptPresent, deptAttendance.length),
    }
  })

  const upcomingExams = [...examinations]
    .sort((a, b) => a.examDate.localeCompare(b.examDate))
    .slice(0, 5)

  const recentActivity = [
    ...payments.map((p) => ({
      icon: IndianRupee,
      text: `Payment ${p.status.toLowerCase()}: ${p.studentName} - ${formatINR(p.amount)} (${p.method})`,
      date: p.paymentDate,
    })),
    ...announcements.map((a) => ({
      icon: Megaphone,
      text: `Announcement ${a.status.toLowerCase()}: ${a.title}`,
      date: a.publishDate,
    })),
    ...results.map((r) => ({
      icon: FileCheck,
      text: `Result recorded: ${r.studentName} - ${r.subject} (${r.grade})`,
      date: "2026-11-15",
    })),
    ...students.map((s) => ({
      icon: UserPlus,
      text: `Student record: ${s.firstName} ${s.lastName} (${s.department}, Sem ${s.semester})`,
      date: s.admissionDate,
    })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6)

  const alerts: { id: string; text: string; level: "warning" | "info" | "ok" }[] = []
  lowAttendanceSubjects.forEach((s, i) => {
    if (s.rate < 75) alerts.push({ id: `att-${i}`, text: `${s.department}: ${s.subject} attendance at ${s.rate}% (below 75%)`, level: "warning" })
  })
  if (collectionPct < 80) alerts.push({ id: "fee", text: `Fee collection at ${collectionPct}% of configured demand (${formatINR(outstanding)} outstanding)`, level: "warning" })
  const scheduledExams = examinations.filter((e) => e.status === "Scheduled").length
  if (scheduledExams > 0) alerts.push({ id: "exam", text: `${scheduledExams} examination(s) scheduled; verify papers and seating plans`, level: "info" })
  if (pendingPayments.length > 0) alerts.push({ id: "pending-pay", text: `${pendingPayments.length} payment record(s) pending/failed and need follow-up`, level: "warning" })
  if (alerts.length === 0) alerts.push({ id: "ok", text: "No critical alerts from current mock records", level: "ok" })

  const latestPublishedAnnouncement = [...announcements]
    .filter((a) => a.status === "Published")
    .sort((a, b) => b.publishDate.localeCompare(a.publishDate))[0]

  const totalReports = announcements.length + documents.length + results.length + payments.length + examinations.length + attendance.length
  const reportBreakdown = [
    { name: "Attendance", value: attendance.length },
    { name: "Results", value: results.length },
    { name: "Payments", value: payments.length },
    { name: "Announcements", value: announcements.length },
    { name: "Documents", value: documents.length },
    { name: "Exams", value: examinations.length },
  ]
  const reportsConfig = {
    reports: { label: "Reports", color: "var(--chart-2)" },
  } satisfies ChartConfig
  const reportShapeData = [{ name: "reports", reports: totalReports, fill: "var(--color-reports)" }]

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight">Principal Dashboard</h2>
          <p className="text-sm text-muted-foreground">Institutional overview for decision-making (YBIT). Metrics are computed from current frontend mock records.</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={term} onValueChange={(v) => { if (v) setTerm(v) }}>
            <SelectTrigger className="h-9 w-[190px]"><SelectValue placeholder="Term" /></SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="current">{currentYear} (Current)</SelectItem>
                {academicYears.filter((y) => !y.isCurrent).map((y) => (
                  <SelectItem key={y.id} value={y.id}>{y.name}</SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <Button variant="outline" nativeButton={false} render={<Link href="/dashboard/reports" />}><BarChart3 className="size-4" />Reports</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs @xl/main:grid-cols-2 @5xl/main:grid-cols-3">
        <Kpi label="Total Students" value={String(activeStudents.length)} note={`Active/enrolled students in mock records (${students.length} total records)`} icon={GraduationCap} trend={`${students.length} total`} trendUp />
        <Kpi label="Total Faculty" value={String(activeFaculty.length)} note={`Active teaching/staff profiles (${faculty.length} total records)`} icon={Users} trend={`${faculty.length} total`} trendUp />
        <Kpi label="Departments" value={String(activeDepartments.length)} note={`Active departments (${departments.length} total)`} icon={Building2} trend={`${activeDepartments.length} active`} trendUp />
        <Kpi label="Programs" value={String(activeCourses.length)} note={`Running/active programs (${courses.length} total)`} icon={BookOpen} trend={`${activeCourses.length} active`} trendUp />
        <Kpi label="Today's Attendance" value={latestAttendance.length ? `${latestAttendancePct}%` : "N/A"} note={latestAttendanceDate ? `Present/Late out of marked for latest date ${latestAttendanceDate} (${latestPresent}/${latestAttendance.length})` : "No attendance records in mock data"} icon={ClipboardCheck} trend={latestAttendancePct >= 75 ? "On track" : "Low"} trendUp={latestAttendancePct >= 75} />
        <Kpi label="Fee Collection" value={formatINR(collected)} note={`Collected vs demand ${formatINR(totalDemand)} (${collectionPct}% collected, ${formatINR(outstanding)} outstanding)`} icon={IndianRupee} trend={`${collectionPct}%`} trendUp={collectionPct >= 70} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader className="items-center pb-4">
            <CardTitle>Student Enrollment by Department</CardTitle>
            <CardDescription>Student distribution by department (from current mock student records)</CardDescription>
          </CardHeader>
          <CardContent className="pb-0">
            <ChartContainer config={enrollmentRadarConfig} className="mx-auto aspect-square max-h-[280px]">
              <RadarChart data={enrollmentByDept}>
                <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                <PolarAngleAxis dataKey="dept" />
                <PolarGrid />
                <Radar dataKey="students" fill="var(--color-students)" fillOpacity={0.6} />
              </RadarChart>
            </ChartContainer>
          </CardContent>
          <CardFooter className="flex-col gap-2 text-sm">
            <div className="flex items-center gap-2 leading-none font-medium">
              {activeStudents.length} active students across {activeDepartments.length} departments <TrendingUp className="h-4 w-4" />
            </div>
            <div className="text-muted-foreground leading-none">Based on current student records</div>
          </CardFooter>
        </Card>

        <Card className="flex flex-col lg:col-span-3">
          <CardHeader className="items-center pb-0">
            <CardTitle>Total Reports</CardTitle>
            <CardDescription>Generated records across modules</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 pb-0">
            <ChartContainer config={reportsConfig} className="mx-auto aspect-square max-h-[250px]">
              <RadialBarChart data={reportShapeData} endAngle={100} innerRadius={65} outerRadius={95}>
                <PolarGrid gridType="circle" radialLines={false} stroke="none" className="first:fill-muted last:fill-background" polarRadius={[86, 74]} />
                <RadialBar dataKey="reports" background />
                <PolarRadiusAxis tick={false} tickLine={false} axisLine={false}>
                  <Label
                    content={({ viewBox }) => {
                      if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                        return (
                          <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                            <tspan x={viewBox.cx} y={viewBox.cy} className="fill-foreground text-4xl font-bold">
                              {totalReports.toLocaleString()}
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
          </CardContent>
          <CardFooter className="flex-col gap-2 text-sm">
            <div className="flex items-center gap-2 leading-none font-medium">
              {reportBreakdown.filter((r) => r.value > 0).length} modules contributing <TrendingUp className="h-4 w-4" />
            </div>
            <div className="text-muted-foreground leading-none">Attendance, results, payments, announcements, documents, exams</div>
          </CardFooter>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-7">
        <Card className="flex flex-col lg:col-span-3">
          <CardHeader className="items-center pb-0">
            <CardTitle>Financial Overview</CardTitle>
            <CardDescription>Demand vs collected (mock structures/payments)</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-1 items-center pb-0">
            <ChartContainer config={feeConfig} className="mx-auto aspect-square w-full max-w-[250px]">
              <RadialBarChart data={feeData} endAngle={180} innerRadius={80} outerRadius={130}>
                <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
                <PolarRadiusAxis tick={false} tickLine={false} axisLine={false}>
                  <Label
                    content={({ viewBox }) => {
                      if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                        return (
                          <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle">
                            <tspan x={viewBox.cx} y={(viewBox.cy || 0) - 16} className="fill-foreground text-2xl font-bold">
                              {formatINR(collected)}
                            </tspan>
                            <tspan x={viewBox.cx} y={(viewBox.cy || 0) + 4} className="fill-muted-foreground">
                              Collected
                            </tspan>
                          </text>
                        )
                      }
                    }}
                  />
                </PolarRadiusAxis>
                <RadialBar dataKey="collected" stackId="a" cornerRadius={5} fill="var(--color-collected)" className="stroke-transparent stroke-2" />
                <RadialBar dataKey="outstanding" fill="var(--color-outstanding)" stackId="a" cornerRadius={5} className="stroke-transparent stroke-2" />
              </RadialBarChart>
            </ChartContainer>
          </CardContent>
          <CardFooter className="flex-col gap-2 text-sm">
            <div className="flex items-center gap-2 leading-none font-medium">{collectionPct}% collected of configured demand <TrendingUp className="h-4 w-4" /></div>
            <div className="text-muted-foreground leading-none">Showing total fee demand vs collected</div>
          </CardFooter>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Attendance Analytics</CardTitle>
            <CardDescription>Attendance rate by recorded date (Present + Late / marked). Based on available mock attendance records.</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={trendConfig} className="mx-auto aspect-auto h-[240px] w-full">
              <BarChart accessibilityLayer data={attendanceByDate} margin={{ left: 12, right: 12 }}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="label" tickLine={false} tickMargin={10} axisLine={false} />
                <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
                <Bar dataKey="present" fill="var(--color-present)" radius={4} />
                <Bar dataKey="absent" fill="var(--color-absent)" radius={4} />
              </BarChart>
            </ChartContainer>
          </CardContent>
          <CardFooter className="flex-col items-start gap-2 text-sm">
            <div className="text-muted-foreground leading-none">Low-attention subjects/departments:</div>
            <div className="flex flex-wrap gap-2">
              {lowAttendanceSubjects.length === 0 ? <Badge variant="secondary">No subject data</Badge> : lowAttendanceSubjects.map((s) => (
                <Badge key={`${s.department}-${s.subject}`} variant={s.rate < 75 ? "destructive" : "secondary"}>
                  {s.subject} ({s.rate}%)
                </Badge>
              ))}
            </div>
          </CardFooter>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-7">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Academic Performance</CardTitle>
            <CardDescription>From recorded exam results (mock)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-md border p-3">
                <div className="text-xs text-muted-foreground">Pass rate</div>
                <div className="text-2xl font-semibold">{passPct}%</div>
                <div className="text-xs text-muted-foreground">{resultsPass}/{resultsTotal} passed</div>
              </div>
              <div className="rounded-md border p-3">
                <div className="text-xs text-muted-foreground">Average score</div>
                <div className="text-2xl font-semibold">{avgScorePct}%</div>
                <div className="text-xs text-muted-foreground">Across recorded results</div>
              </div>
            </div>
            <div className="space-y-2">
              {results.slice(0, 4).map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-3 rounded-md border p-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{r.studentName}</p>
                    <p className="truncate text-xs text-muted-foreground">{r.subject} · {r.examName}</p>
                  </div>
                  <Badge variant={r.status === "Pass" ? "secondary" : "destructive"}>{r.grade} ({r.marksObtained}/{r.maxMarks})</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Department Performance</CardTitle>
            <CardDescription>Students, faculty, and attendance rate by department (computed from mock records).</CardDescription>
          </CardHeader>
          <CardContent className="px-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Department</TableHead>
                  <TableHead>Students</TableHead>
                  <TableHead>Faculty</TableHead>
                  <TableHead className="pr-6">Attendance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {deptPerformance.map((d) => (
                  <TableRow key={d.code}>
                    <TableCell className="pl-6 font-medium">{d.department}</TableCell>
                    <TableCell>{d.students}</TableCell>
                    <TableCell>{d.faculty}</TableCell>
                    <TableCell className="pr-6">
                      <Badge variant={d.attendance < 75 ? "destructive" : "secondary"}>{d.attendance}%</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
          <CardFooter className="border-t text-sm text-muted-foreground">
            Attendance = Present/Late out of marked attendance records for the department.
          </CardFooter>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Institutional Alerts</CardTitle>
            <CardDescription>Generated from current mock data</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {alerts.map((a) => (
              <div key={a.id} className="flex items-start gap-3 rounded-md border p-3">
                {a.level === "warning" ? <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-500" /> : a.level === "ok" ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" /> : <Bell className="mt-0.5 size-4 shrink-0 text-blue-500" />}
                <p className="text-sm leading-snug">{a.text}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader className="flex flex-row items-start justify-between">
            <div className="space-y-1">
              <CardTitle>Pending Approvals</CardTitle>
              <CardDescription>Demo/placeholder workflow items (no approval backend in Stage 1).</CardDescription>
            </div>
            <Badge variant="outline">{demoApprovals.length} demo</Badge>
          </CardHeader>
          <CardContent className="px-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Request</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Age</TableHead>
                  <TableHead className="pr-6">Priority</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {demoApprovals.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="pl-6 font-medium">{a.item}</TableCell>
                    <TableCell className="text-muted-foreground">{a.dept}</TableCell>
                    <TableCell className="text-muted-foreground">{a.age}</TableCell>
                    <TableCell className="pr-6"><Badge variant={a.priority === "High" ? "destructive" : "secondary"}>{a.priority}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
          <CardFooter className="border-t text-xs text-muted-foreground">
            <CircleAlert className="mr-2 size-3.5" /> Placeholder list for UI demonstration only; not persisted.
          </CardFooter>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Derived from recent mock records</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {recentActivity.map((item, i) => {
              const Icon = item.icon
              return (
                <div key={`${item.date}-${i}`} className="flex gap-3">
                  <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border bg-muted/40">
                    <Icon className="size-4 text-muted-foreground" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-sm leading-snug">{item.text}</p>
                    <p className="text-xs text-muted-foreground">{item.date}</p>
                  </div>
                </div>
              )
            })}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Upcoming Examinations &amp; Events</CardTitle>
            <CardDescription>Near-term schedule from examinations and announcement deadlines.</CardDescription>
          </CardHeader>
          <CardContent className="px-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Item</TableHead>
                  <TableHead>Course / Audience</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="pr-6">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {upcomingExams.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="pl-6">
                      <div className="font-medium">{e.name}</div>
                      <div className="text-xs text-muted-foreground">{e.subject}</div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{e.course}</TableCell>
                    <TableCell className="text-muted-foreground">{e.examDate}</TableCell>
                    <TableCell className="pr-6"><Badge variant={e.status === "Scheduled" ? "secondary" : "outline"}>{e.status}</Badge></TableCell>
                  </TableRow>
                ))}
                {announcements
                  .filter((a) => a.expiryDate)
                  .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))
                  .slice(0, 2)
                  .map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="pl-6">
                        <div className="font-medium">{a.title}</div>
                        <div className="text-xs text-muted-foreground">Announcement deadline</div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{a.audience}</TableCell>
                      <TableCell className="text-muted-foreground">{a.expiryDate}</TableCell>
                      <TableCell className="pr-6"><Badge variant="outline">{a.status}</Badge></TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </CardContent>
          <CardFooter className="border-t">
            <Button variant="ghost" size="sm" className="ml-auto" nativeButton={false} render={<Link href="/dashboard/examinations" />}>View all examinations <ArrowRight className="size-4" /></Button>
          </CardFooter>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Common administrative tasks</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2">
            <Button variant="outline" className="justify-start" nativeButton={false} render={<Link href="/dashboard/students" />}><UserPlus className="size-4" />Add student</Button>
            <Button variant="outline" className="justify-start" nativeButton={false} render={<Link href="/dashboard/faculty" />}><Users className="size-4" />Add faculty</Button>
            <Button variant="outline" className="justify-start" nativeButton={false} render={<Link href="/dashboard/attendance" />}><ClipboardCheck className="size-4" />Record attendance</Button>
            <Button variant="outline" className="justify-start" nativeButton={false} render={<Link href="/dashboard/announcements" />}><Megaphone className="size-4" />Create announcement</Button>
            <Button variant="outline" className="justify-start" nativeButton={false} render={<Link href="/dashboard/fees" />}><IndianRupee className="size-4" />Record payment</Button>
          </CardContent>
          <CardHeader className="border-t pt-4">
            <CardTitle className="text-base">Latest Announcement</CardTitle>
          </CardHeader>
          <CardContent>
            {latestPublishedAnnouncement ? (
              <div className="space-y-1">
                <p className="text-sm font-medium leading-snug">{latestPublishedAnnouncement.title}</p>
                <p className="line-clamp-2 text-xs text-muted-foreground">{latestPublishedAnnouncement.body}</p>
                <p className="flex items-center gap-1 pt-1 text-xs text-muted-foreground"><Clock className="size-3" />{latestPublishedAnnouncement.publishDate} · {latestPublishedAnnouncement.audience}</p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No published announcements.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Enrollment by Program / Semester / Academic Year</CardTitle>
          <CardDescription>Program distribution from student records (mock). Semester and academic-year values reflect stored student records.</CardDescription>
        </CardHeader>
        <CardContent className="px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-6">Program</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Students (records)</TableHead>
                <TableHead>Semesters represented</TableHead>
                <TableHead className="pr-6">Academic years represented</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {enrollmentByProgram.map((p) => {
                const programStudents = students.filter((s) => s.course === p.name)
                const semesters = Array.from(new Set(programStudents.map((s) => s.semester))).sort((a, b) => a - b)
                const years = Array.from(new Set(programStudents.map((s) => s.academicYear))).sort()
                return (
                  <TableRow key={p.program}>
                    <TableCell className="pl-6 font-medium">{p.name}</TableCell>
                    <TableCell className="text-muted-foreground">{p.department}</TableCell>
                    <TableCell>{p.students}</TableCell>
                    <TableCell className="text-muted-foreground">{semesters.length ? semesters.map((s) => `Sem ${s}`).join(", ") : "—"}</TableCell>
                    <TableCell className="pr-6 text-muted-foreground">{years.length ? years.join(", ") : "—"}</TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
        <CardFooter className="border-t text-xs text-muted-foreground">
          Note: counts are based on current mock student records (small sample), not full institutional totals.
        </CardFooter>
      </Card>
    </div>
  )
}
