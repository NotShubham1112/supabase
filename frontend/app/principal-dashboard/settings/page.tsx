"use client"

import * as React from "react"
import { toast } from "sonner"
import {
  Building2, CalendarRange, ClipboardCheck, GraduationCap, IndianRupee,
  Bell, UserCog, Palette, Save, RotateCcw, Shield, Moon, Sun, Monitor,
} from "lucide-react"
import { useTheme } from "@/components/theme-provider"
import { useData } from "@/components/erp/data-context"
import { useRole } from "@/components/erp/role-context"
import { RoleGate } from "@/components/erp/role-gate"
import { PageHeader } from "@/components/erp/page-header"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

const STORAGE_KEY = "ybit-erp-settings"

type GradeBand = { grade: string; min: number; max: number; point: string }

type SettingsState = {
  college: {
    name: string
    shortName: string
    logoText: string
    address: string
    phone: string
    email: string
    website: string
    accreditation: string
  }
  attendance: {
    minimumPercentage: number
    lateMarkGraceMinutes: number
    allowFacultyCorrection: boolean
    correctionWindowHours: number
    autoLockAfterDays: number
  }
  grading: {
    passingPercentage: number
    distinctionPercentage: number
    gradeBands: GradeBand[]
  }
  finance: {
    categories: string[]
    receiptPrefix: string
    nextReceiptNumber: number
    lateFeePerDay: number
    allowPartialPayment: boolean
  }
  notifications: {
    announcements: boolean
    attendanceAlerts: boolean
    feeReminders: boolean
    examUpdates: boolean
    emailDigest: boolean
  }
  preferences: {
    compactMode: boolean
    showHelpHints: boolean
    defaultLanding: string
    dateFormat: string
  }
}

const DEFAULT_SETTINGS: SettingsState = {
  college: {
    name: "Yashwantrao Bhonsale Institute of Technology",
    shortName: "YBIT",
    logoText: "YBIT",
    address: "Sawantwadi, Sindhudurg, Maharashtra, India",
    phone: "+91 2363 272000",
    email: "office@ybit.edu.in",
    website: "https://ybit.edu.in",
    accreditation: "Affiliated to University of Mumbai / AICTE (demo)",
  },
  attendance: {
    minimumPercentage: 75,
    lateMarkGraceMinutes: 10,
    allowFacultyCorrection: true,
    correctionWindowHours: 24,
    autoLockAfterDays: 7,
  },
  grading: {
    passingPercentage: 40,
    distinctionPercentage: 75,
    gradeBands: [
      { grade: "O", min: 90, max: 100, point: "10" },
      { grade: "A+", min: 80, max: 89, point: "9" },
      { grade: "A", min: 70, max: 79, point: "8" },
      { grade: "B+", min: 60, max: 69, point: "7" },
      { grade: "B", min: 50, max: 59, point: "6" },
      { grade: "C", min: 40, max: 49, point: "5" },
      { grade: "F", min: 0, max: 39, point: "0" },
    ],
  },
  finance: {
    categories: ["Tuition Fee", "Development Fee", "Exam Fee", "Library Fee", "Other Charges"],
    receiptPrefix: "YBIT",
    nextReceiptNumber: 1025,
    lateFeePerDay: 50,
    allowPartialPayment: true,
  },
  notifications: {
    announcements: true,
    attendanceAlerts: true,
    feeReminders: true,
    examUpdates: true,
    emailDigest: false,
  },
  preferences: {
    compactMode: false,
    showHelpHints: true,
    defaultLanding: "role-default",
    dateFormat: "DD-MM-YYYY",
  },
}

type SectionId =
  | "college"
  | "academic"
  | "attendance"
  | "grading"
  | "finance"
  | "notifications"
  | "preferences"
  | "appearance"

const SECTIONS: { id: SectionId; label: string; icon: React.ElementType; description: string }[] = [
  { id: "college", label: "College Profile", icon: Building2, description: "Institution identity and contact" },
  { id: "academic", label: "Academic Configuration", icon: CalendarRange, description: "Years, semesters, working days" },
  { id: "attendance", label: "Attendance", icon: ClipboardCheck, description: "Thresholds and correction rules" },
  { id: "grading", label: "Grading", icon: GraduationCap, description: "Grade ranges and pass criteria" },
  { id: "finance", label: "Finance", icon: IndianRupee, description: "Fee categories and receipts" },
  { id: "notifications", label: "Notifications", icon: Bell, description: "Internal notification preferences" },
  { id: "preferences", label: "User Preferences", icon: UserCog, description: "Account and display preferences" },
  { id: "appearance", label: "Appearance", icon: Palette, description: "Theme and visual mode" },
]

function loadSettings(): SettingsState {
  if (typeof window === "undefined") return DEFAULT_SETTINGS
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_SETTINGS
    const parsed = JSON.parse(raw) as Partial<SettingsState>
    return {
      college: { ...DEFAULT_SETTINGS.college, ...(parsed.college ?? {}) },
      attendance: { ...DEFAULT_SETTINGS.attendance, ...(parsed.attendance ?? {}) },
      grading: {
        ...DEFAULT_SETTINGS.grading,
        ...(parsed.grading ?? {}),
        gradeBands: Array.isArray(parsed.grading?.gradeBands) && parsed.grading?.gradeBands.length > 0
          ? parsed.grading.gradeBands
          : DEFAULT_SETTINGS.grading.gradeBands,
      },
      finance: {
        ...DEFAULT_SETTINGS.finance,
        ...(parsed.finance ?? {}),
        categories: Array.isArray(parsed.finance?.categories) && parsed.finance.categories.length > 0
          ? parsed.finance.categories
          : DEFAULT_SETTINGS.finance.categories,
      },
      notifications: { ...DEFAULT_SETTINGS.notifications, ...(parsed.notifications ?? {}) },
      preferences: { ...DEFAULT_SETTINGS.preferences, ...(parsed.preferences ?? {}) },
    }
  } catch {
    return DEFAULT_SETTINGS
  }
}

function clampNumber(value: string, min: number, max: number, fallback: number) {
  const n = Number(value)
  if (Number.isNaN(n)) return fallback
  return Math.min(max, Math.max(min, n))
}

function estimateWorkingDays(start?: string, end?: string) {
  if (!start || !end) return 0
  const s = new Date(start)
  const e = new Date(end)
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) return 0
  let days = 0
  const cur = new Date(s)
  while (cur <= e) {
    const d = cur.getDay()
    if (d !== 0 && d !== 6) days += 1
    cur.setDate(cur.getDate() + 1)
  }
  return days
}

export default function SettingsPage() {
  return (
    <RoleGate allow={["Principal", "Administrator", "Faculty", "Accountant"]}>
      <SettingsInner />
    </RoleGate>
  )
}

function SettingsInner() {
  const { role } = useRole()
  const { academicYears, courses, departments, subjects } = useData()
  const { theme, setTheme } = useTheme()
  const canManageInstitution = role === "Principal" || role === "Administrator"

  const [section, setSection] = React.useState<SectionId>("college")
  const [settings, setSettings] = React.useState<SettingsState>(() => (typeof window === "undefined" ? DEFAULT_SETTINGS : loadSettings()))
  const [newCategory, setNewCategory] = React.useState("")

  function persist(next: SettingsState) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }

  function handleSave() {
    persist(settings)
    toast.success("Settings saved locally.")
  }

  function handleReset() {
    setSettings(DEFAULT_SETTINGS)
    persist(DEFAULT_SETTINGS)
    toast.success("Settings reset to defaults.")
  }

  function updateCollege<K extends keyof SettingsState["college"]>(key: K, value: SettingsState["college"][K]) {
    setSettings((p) => ({ ...p, college: { ...p.college, [key]: value } }))
  }
  function updateAttendance<K extends keyof SettingsState["attendance"]>(key: K, value: SettingsState["attendance"][K]) {
    setSettings((p) => ({ ...p, attendance: { ...p.attendance, [key]: value } }))
  }
  function updateGrading<K extends keyof SettingsState["grading"]>(key: K, value: SettingsState["grading"][K]) {
    setSettings((p) => ({ ...p, grading: { ...p.grading, [key]: value } }))
  }
  function updateFinance<K extends keyof SettingsState["finance"]>(key: K, value: SettingsState["finance"][K]) {
    setSettings((p) => ({ ...p, finance: { ...p.finance, [key]: value } }))
  }
  function updateNotifications<K extends keyof SettingsState["notifications"]>(key: K, value: SettingsState["notifications"][K]) {
    setSettings((p) => ({ ...p, notifications: { ...p.notifications, [key]: value } }))
  }
  function updatePreferences<K extends keyof SettingsState["preferences"]>(key: K, value: SettingsState["preferences"][K]) {
    setSettings((p) => ({ ...p, preferences: { ...p.preferences, [key]: value } }))
  }

  function addCategory() {
    if (!canManageInstitution) return
    const v = newCategory.trim()
    if (!v) return
    if (settings.finance.categories.some((c) => c.toLowerCase() === v.toLowerCase())) {
      toast.error("Category already exists.")
      return
    }
    updateFinance("categories", [...settings.finance.categories, v])
    setNewCategory("")
  }

  function removeCategory(name: string) {
    if (!canManageInstitution) return
    updateFinance("categories", settings.finance.categories.filter((c) => c !== name))
  }

  const currentYear = academicYears.find((y) => y.isCurrent)
  const activeSection = SECTIONS.find((s) => s.id === section) ?? SECTIONS[0]

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader
        title="Settings"
        description="Manage institution configuration and personal preferences (frontend-only, stored locally)."
      >
        <Button variant="outline" onClick={handleReset}><RotateCcw className="size-4" />Reset</Button>
        <Button onClick={handleSave}><Save className="size-4" />Save settings</Button>
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <Card className="h-fit">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Configuration</CardTitle>
            <CardDescription>Select a section to manage.</CardDescription>
          </CardHeader>
          <CardContent className="p-2 pt-0">
            <nav className="flex flex-col gap-1">
              {SECTIONS.map((s) => {
                const Icon = s.icon
                const active = section === s.id
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSection(s.id)}
                    className={[
                      "flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-colors",
                      active ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                    ].join(" ")}
                  >
                    <Icon className="mt-0.5 size-4 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium leading-none">{s.label}</div>
                      <div className="mt-1 text-xs leading-snug text-muted-foreground">{s.description}</div>
                    </div>
                  </button>
                )
              })}
            </nav>
          </CardContent>
        </Card>

        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-semibold">{activeSection.label}</h3>
            {!canManageInstitution && ["college", "attendance", "grading", "finance"].includes(section) && (
              <Badge variant="outline" className="text-amber-600"><Shield className="mr-1 size-3" />Read-only for {role}</Badge>
            )}
            {canManageInstitution && ["college", "attendance", "grading", "finance"].includes(section) && (
              <Badge variant="outline" className="text-emerald-600">Institution setting</Badge>
            )}
          </div>

          {section === "college" && (
            <Card>
              <CardHeader>
                <CardTitle>College Profile</CardTitle>
                <CardDescription>Basic institution identity used across the ERP.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <div className="flex size-20 shrink-0 items-center justify-center rounded-xl border bg-muted text-xl font-bold text-muted-foreground">
                    {settings.college.logoText || "LOGO"}
                  </div>
                  <div className="space-y-2 flex-1">
                    <Label>Logo placeholder text</Label>
                    <Input
                      value={settings.college.logoText}
                      onChange={(e) => updateCollege("logoText", e.target.value)}
                      disabled={!canManageInstitution}
                      placeholder="e.g. YBIT"
                      className="max-w-xs"
                    />
                    <p className="text-xs text-muted-foreground">Logo upload is not wired (no backend). This placeholder is stored locally.</p>
                  </div>
                </div>
                <Separator />
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2 sm:col-span-2">
                    <Label>College name</Label>
                    <Input value={settings.college.name} onChange={(e) => updateCollege("name", e.target.value)} disabled={!canManageInstitution} />
                  </div>
                  <div className="space-y-2">
                    <Label>Short name</Label>
                    <Input value={settings.college.shortName} onChange={(e) => updateCollege("shortName", e.target.value)} disabled={!canManageInstitution} />
                  </div>
                  <div className="space-y-2">
                    <Label>Accreditation / affiliation</Label>
                    <Input value={settings.college.accreditation} onChange={(e) => updateCollege("accreditation", e.target.value)} disabled={!canManageInstitution} />
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label>Address</Label>
                    <Textarea value={settings.college.address} onChange={(e) => updateCollege("address", e.target.value)} disabled={!canManageInstitution} />
                  </div>
                  <div className="space-y-2">
                    <Label>Contact phone</Label>
                    <Input value={settings.college.phone} onChange={(e) => updateCollege("phone", e.target.value)} disabled={!canManageInstitution} />
                  </div>
                  <div className="space-y-2">
                    <Label>Contact email</Label>
                    <Input type="email" value={settings.college.email} onChange={(e) => updateCollege("email", e.target.value)} disabled={!canManageInstitution} />
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label>Website</Label>
                    <Input value={settings.college.website} onChange={(e) => updateCollege("website", e.target.value)} disabled={!canManageInstitution} />
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {section === "academic" && (
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Academic Configuration</CardTitle>
                  <CardDescription>Summary from live mock academic data. Manage records in Academic Years / Courses / Subjects modules.</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <SummaryStat label="Academic years" value={String(academicYears.length)} note={currentYear ? `Current: ${currentYear.name}` : "No current year set"} />
                  <SummaryStat label="Departments" value={String(departments.length)} note="Active structure" />
                  <SummaryStat label="Courses" value={String(courses.length)} note="Configured programs" />
                  <SummaryStat label="Subjects" value={String(subjects.length)} note="Across courses" />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Academic Years & Semesters</CardTitle>
                  <CardDescription>Real academic year records from the ERP data context.</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="overflow-hidden rounded-lg border">
                    <Table>
                      <TableHeader className="bg-muted">
                        <TableRow>
                          <TableHead>Year</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="hidden md:table-cell">Odd Semester</TableHead>
                          <TableHead className="hidden md:table-cell">Even Semester</TableHead>
                          <TableHead className="hidden lg:table-cell">Working days (est.)</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {academicYears.map((y) => {
                          const oddDays = estimateWorkingDays(y.semesterStartOdd, y.semesterEndOdd)
                          const evenDays = estimateWorkingDays(y.semesterStartEven, y.semesterEndEven)
                          const total = oddDays + evenDays
                          return (
                            <TableRow key={y.id}>
                              <TableCell className="font-medium">
                                {y.name} {y.isCurrent ? <Badge variant="outline" className="ml-2">Current</Badge> : null}
                              </TableCell>
                              <TableCell>{y.status}</TableCell>
                              <TableCell className="hidden md:table-cell text-muted-foreground">
                                {y.semesterStartOdd ?? "—"} to {y.semesterEndOdd ?? "—"}
                              </TableCell>
                              <TableCell className="hidden md:table-cell text-muted-foreground">
                                {y.semesterStartEven ?? "—"} to {y.semesterEndEven ?? "—"}
                              </TableCell>
                              <TableCell className="hidden lg:table-cell">{total > 0 ? `${total} days` : "—"}</TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">Working days are estimated as weekdays within configured semester windows (demo calculation).</p>
                </CardContent>
              </Card>
            </div>
          )}

          {section === "attendance" && (
            <Card>
              <CardHeader>
                <CardTitle>Attendance Settings</CardTitle>
                <CardDescription>Rules used as reference for attendance workflows (local settings).</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Minimum attendance (%)</Label>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      value={settings.attendance.minimumPercentage}
                      onChange={(e) => updateAttendance("minimumPercentage", clampNumber(e.target.value, 0, 100, settings.attendance.minimumPercentage))}
                      disabled={!canManageInstitution}
                    />
                    <p className="text-xs text-muted-foreground">Students below this threshold are flagged as defaulters.</p>
                  </div>
                  <div className="space-y-2">
                    <Label>Late mark grace (minutes)</Label>
                    <Input
                      type="number"
                      min={0}
                      max={120}
                      value={settings.attendance.lateMarkGraceMinutes}
                      onChange={(e) => updateAttendance("lateMarkGraceMinutes", clampNumber(e.target.value, 0, 120, settings.attendance.lateMarkGraceMinutes))}
                      disabled={!canManageInstitution}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Correction window (hours)</Label>
                    <Input
                      type="number"
                      min={0}
                      max={168}
                      value={settings.attendance.correctionWindowHours}
                      onChange={(e) => updateAttendance("correctionWindowHours", clampNumber(e.target.value, 0, 168, settings.attendance.correctionWindowHours))}
                      disabled={!canManageInstitution}
                    />
                    <p className="text-xs text-muted-foreground">How long faculty can correct a marked session.</p>
                  </div>
                  <div className="space-y-2">
                    <Label>Auto-lock after (days)</Label>
                    <Input
                      type="number"
                      min={0}
                      max={365}
                      value={settings.attendance.autoLockAfterDays}
                      onChange={(e) => updateAttendance("autoLockAfterDays", clampNumber(e.target.value, 0, 365, settings.attendance.autoLockAfterDays))}
                      disabled={!canManageInstitution}
                    />
                  </div>
                </div>
                <Separator />
                <SettingToggle
                  label="Allow faculty attendance correction"
                  description="Faculty can edit attendance within the correction window."
                  checked={settings.attendance.allowFacultyCorrection}
                  onCheckedChange={(v) => updateAttendance("allowFacultyCorrection", v)}
                  disabled={!canManageInstitution}
                />
              </CardContent>
            </Card>
          )}

          {section === "grading" && (
            <Card>
              <CardHeader>
                <CardTitle>Grading Settings</CardTitle>
                <CardDescription>Grade bands and pass criteria (local configuration for display/reference).</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Passing percentage (%)</Label>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      value={settings.grading.passingPercentage}
                      onChange={(e) => updateGrading("passingPercentage", clampNumber(e.target.value, 0, 100, settings.grading.passingPercentage))}
                      disabled={!canManageInstitution}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Distinction percentage (%)</Label>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      value={settings.grading.distinctionPercentage}
                      onChange={(e) => updateGrading("distinctionPercentage", clampNumber(e.target.value, 0, 100, settings.grading.distinctionPercentage))}
                      disabled={!canManageInstitution}
                    />
                  </div>
                </div>
                <Separator />
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label>Grade ranges</Label>
                    {!canManageInstitution && <span className="text-xs text-muted-foreground">Read-only</span>}
                  </div>
                  <div className="overflow-hidden rounded-lg border">
                    <Table>
                      <TableHeader className="bg-muted">
                        <TableRow>
                          <TableHead>Grade</TableHead>
                          <TableHead>Min %</TableHead>
                          <TableHead>Max %</TableHead>
                          <TableHead>Grade point</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {settings.grading.gradeBands.map((band, idx) => (
                          <TableRow key={`${band.grade}-${idx}`}>
                            <TableCell>
                              <Input
                                value={band.grade}
                                onChange={(e) => {
                                  const next = [...settings.grading.gradeBands]
                                  next[idx] = { ...next[idx], grade: e.target.value }
                                  updateGrading("gradeBands", next)
                                }}
                                disabled={!canManageInstitution}
                                className="h-8 w-20"
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                value={band.min}
                                onChange={(e) => {
                                  const next = [...settings.grading.gradeBands]
                                  next[idx] = { ...next[idx], min: clampNumber(e.target.value, 0, 100, next[idx].min) }
                                  updateGrading("gradeBands", next)
                                }}
                                disabled={!canManageInstitution}
                                className="h-8 w-24"
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                value={band.max}
                                onChange={(e) => {
                                  const next = [...settings.grading.gradeBands]
                                  next[idx] = { ...next[idx], max: clampNumber(e.target.value, 0, 100, next[idx].max) }
                                  updateGrading("gradeBands", next)
                                }}
                                disabled={!canManageInstitution}
                                className="h-8 w-24"
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                value={band.point}
                                onChange={(e) => {
                                  const next = [...settings.grading.gradeBands]
                                  next[idx] = { ...next[idx], point: e.target.value }
                                  updateGrading("gradeBands", next)
                                }}
                                disabled={!canManageInstitution}
                                className="h-8 w-24"
                              />
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {section === "finance" && (
            <Card>
              <CardHeader>
                <CardTitle>Finance Settings</CardTitle>
                <CardDescription>Fee categories and receipt numbering (local configuration).</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Receipt prefix</Label>
                    <Input
                      value={settings.finance.receiptPrefix}
                      onChange={(e) => updateFinance("receiptPrefix", e.target.value.toUpperCase())}
                      disabled={!canManageInstitution}
                      placeholder="YBIT"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Next receipt number</Label>
                    <Input
                      type="number"
                      min={1}
                      value={settings.finance.nextReceiptNumber}
                      onChange={(e) => updateFinance("nextReceiptNumber", clampNumber(e.target.value, 1, 9999999, settings.finance.nextReceiptNumber))}
                      disabled={!canManageInstitution}
                    />
                    <p className="text-xs text-muted-foreground">Preview: {settings.finance.receiptPrefix || "RCPT"}-{String(settings.finance.nextReceiptNumber).padStart(4, "0")}</p>
                  </div>
                  <div className="space-y-2">
                    <Label>Late fee per day (Rs)</Label>
                    <Input
                      type="number"
                      min={0}
                      value={settings.finance.lateFeePerDay}
                      onChange={(e) => updateFinance("lateFeePerDay", clampNumber(e.target.value, 0, 100000, settings.finance.lateFeePerDay))}
                      disabled={!canManageInstitution}
                    />
                  </div>
                  <div className="flex items-end">
                    <SettingToggle
                      label="Allow partial payments"
                      description="Permit recording part payments against a fee head."
                      checked={settings.finance.allowPartialPayment}
                      onCheckedChange={(v) => updateFinance("allowPartialPayment", v)}
                      disabled={!canManageInstitution}
                    />
                  </div>
                </div>
                <Separator />
                <div className="space-y-3">
                  <Label>Fee categories</Label>
                  <div className="flex flex-wrap gap-2">
                    {settings.finance.categories.map((cat) => (
                      <span key={cat} className="inline-flex items-center gap-1 rounded-full border bg-muted/40 px-3 py-1 text-sm">
                        {cat}
                        {canManageInstitution && (
                          <button
                            type="button"
                            onClick={() => removeCategory(cat)}
                            className="ml-1 rounded-full px-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                            aria-label={`Remove ${cat}`}
                          >
                            ×
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                  {canManageInstitution && (
                    <div className="flex max-w-md gap-2">
                      <Input
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value)}
                        placeholder="Add fee category"
                        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCategory() } }}
                      />
                      <Button type="button" variant="outline" onClick={addCategory}>Add</Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {section === "notifications" && (
            <Card>
              <CardHeader>
                <CardTitle>Notification Preferences</CardTitle>
                <CardDescription>Internal notification toggles (stored locally for this browser).</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <SettingToggle
                  label="Announcements"
                  description="Show in-app notifications for new announcements."
                  checked={settings.notifications.announcements}
                  onCheckedChange={(v) => updateNotifications("announcements", v)}
                />
                <Separator />
                <SettingToggle
                  label="Attendance alerts"
                  description="Notify when attendance falls below the configured threshold."
                  checked={settings.notifications.attendanceAlerts}
                  onCheckedChange={(v) => updateNotifications("attendanceAlerts", v)}
                />
                <Separator />
                <SettingToggle
                  label="Fee reminders"
                  description="Show reminders for pending or overdue fee records."
                  checked={settings.notifications.feeReminders}
                  onCheckedChange={(v) => updateNotifications("feeReminders", v)}
                />
                <Separator />
                <SettingToggle
                  label="Exam updates"
                  description="Notify about exam schedules and result publication."
                  checked={settings.notifications.examUpdates}
                  onCheckedChange={(v) => updateNotifications("examUpdates", v)}
                />
                <Separator />
                <SettingToggle
                  label="Daily email digest (mock)"
                  description="Preference only; no email service is connected."
                  checked={settings.notifications.emailDigest}
                  onCheckedChange={(v) => updateNotifications("emailDigest", v)}
                />
              </CardContent>
            </Card>
          )}

          {section === "preferences" && (
            <Card>
              <CardHeader>
                <CardTitle>User Preferences</CardTitle>
                <CardDescription>Personal account preferences for the current browser session/device.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Default landing</Label>
                    <Select value={settings.preferences.defaultLanding} onValueChange={(v) => { if (v) updatePreferences("defaultLanding", v) }}>
                      <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectItem value="role-default">Role default</SelectItem>
                          <SelectItem value="/principal-dashboard">Dashboard</SelectItem>
                          <SelectItem value="/principal-dashboard/students">Students</SelectItem>
                          <SelectItem value="/principal-dashboard/attendance">Attendance</SelectItem>
                          <SelectItem value="/principal-dashboard/fees">Fees & Payments</SelectItem>
                          <SelectItem value="/principal-dashboard/settings">Settings</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">Preference is saved locally (no auth/routing override applied).</p>
                  </div>
                  <div className="space-y-2">
                    <Label>Date format</Label>
                    <Select value={settings.preferences.dateFormat} onValueChange={(v) => { if (v) updatePreferences("dateFormat", v) }}>
                      <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectItem value="DD-MM-YYYY">DD-MM-YYYY</SelectItem>
                          <SelectItem value="MM-DD-YYYY">MM-DD-YYYY</SelectItem>
                          <SelectItem value="YYYY-MM-DD">YYYY-MM-DD</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <Separator />
                <SettingToggle
                  label="Compact mode"
                  description="Prefer denser spacing where supported (visual preference)."
                  checked={settings.preferences.compactMode}
                  onCheckedChange={(v) => updatePreferences("compactMode", v)}
                />
                <Separator />
                <SettingToggle
                  label="Show help hints"
                  description="Display contextual helper text in modules."
                  checked={settings.preferences.showHelpHints}
                  onCheckedChange={(v) => updatePreferences("showHelpHints", v)}
                />
              </CardContent>
            </Card>
          )}

          {section === "appearance" && (
            <Card>
              <CardHeader>
                <CardTitle>Appearance</CardTitle>
                <CardDescription>Choose how the ERP looks on this device. Theme is applied immediately.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <Label>Theme</Label>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <ThemeOption
                      active={theme === "light"}
                      icon={Sun}
                      label="Light"
                      description="Bright interface"
                      onClick={() => setTheme("light")}
                    />
                    <ThemeOption
                      active={theme === "dark"}
                      icon={Moon}
                      label="Dark"
                      description="Low-light interface"
                      onClick={() => setTheme("dark")}
                    />
                    <ThemeOption
                      active={theme === "system"}
                      icon={Monitor}
                      label="System"
                      description="Follow device setting"
                      onClick={() => setTheme("system")}
                    />
                  </div>
                </div>
                <Separator />
                <div className="rounded-lg border bg-muted/30 p-4 text-sm text-muted-foreground">
                  <p className="font-medium text-foreground">Current selection</p>
                  <p className="mt-1">Theme mode: <span className="font-medium text-foreground">{theme}</span>. Changes persist via the app theme provider.</p>
                </div>
              </CardContent>
            </Card>
          )}

          <p className="text-xs text-muted-foreground">
            Settings are loaded from local storage when available. Institution sections are editable by Principal/Administrator only.
          </p>
        </div>
      </div>
    </div>
  )
}

function SummaryStat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-lg border bg-muted/20 p-4">
      <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-2 text-2xl font-semibold tabular-nums">{value}</div>
      <div className="mt-1 text-xs text-muted-foreground">{note}</div>
    </div>
  )
}

function SettingToggle({
  label,
  description,
  checked,
  onCheckedChange,
  disabled,
}: {
  label: string
  description: string
  checked: boolean
  onCheckedChange: (v: boolean) => void
  disabled?: boolean
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="space-y-1">
        <Label className="text-sm leading-none">{label}</Label>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} disabled={disabled} />
    </div>
  )
}

function ThemeOption({
  active,
  icon: Icon,
  label,
  description,
  onClick,
}: {
  active: boolean
  icon: React.ElementType
  label: string
  description: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "flex items-start gap-3 rounded-lg border p-4 text-left transition-colors",
        active ? "border-primary bg-muted/50 ring-1 ring-primary/20" : "hover:bg-muted/40",
      ].join(" ")}
    >
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div>
        <div className="font-medium">{label}</div>
        <div className="text-xs text-muted-foreground">{description}</div>
      </div>
    </button>
  )
}
