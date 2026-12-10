"use client"

import * as React from "react"
import { toast } from "sonner"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Download, Loader2, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import type { Department, StudentWithMeta } from "../../../_types/database"
import {
  batchForAdmissionYear,
  makeRollNo,
  semesterForYear,
  studentCsvRowSchema,
  studentFormSchema,
  type StudentFormValues,
} from "../../../_lib/validators"
import { bulkInsertStudents, checkPrnUnique } from "../../../_lib/db/students"
import { parseCsv, studentCsvTemplate } from "../../../_lib/csv"

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-xs text-destructive">{message}</p>
}

function toDefaultValues(dept: Department, year: 1 | 2 | 3 | 4, semester: number): StudentFormValues {
  const admissionYear = new Date().getFullYear() - (year - 1)
  return {
    prn: "", name: "", email: "", dept_id: dept.id, dept_code: dept.code,
    admission_year: admissionYear, year, semester, batch: batchForAdmissionYear(admissionYear),
    status: "active", gender: "Male", contact: "", address: "", photo_url: "",
  }
}

type AddProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  dept: Department
  year: 1 | 2 | 3 | 4
  semester: number
  isPending: boolean
  onSubmit: (values: any) => Promise<void>
}

export function AddStudentDialog({ open, onOpenChange, dept, year, semester, isPending, onSubmit }: AddProps) {
  const form = useForm<StudentFormValues>({ resolver: zodResolver(studentFormSchema) as any, defaultValues: toDefaultValues(dept, year, semester), mode: "onBlur" })
  React.useEffect(() => { if (open) form.reset(toDefaultValues(dept, year, semester)) }, [open, dept, year, semester, form])
  const values = form.watch()
  const rollPreview = React.useMemo(() => {
    try { return makeRollNo(values.dept_code || dept.code, Number(values.year) || year, Number(values.semester) || semester, 1).replace(/-01$/, "-##") } catch { return "—" }
  }, [values.dept_code, values.year, values.semester, dept.code, year, semester])

  const submit = form.handleSubmit(async (raw) => {
    const parsed = studentFormSchema.parse({ ...raw, year: Number(raw.year), semester: Number(raw.semester), admission_year: Number(raw.admission_year) })
    const unique = await checkPrnUnique(parsed.prn)
    if (!unique) { form.setError("prn", { message: "PRN already exists. PRN must be unique." }); return }
    await onSubmit(parsed)
  })

  const onYearChange = (v: string) => {
    const y = Number(v) as 1 | 2 | 3 | 4
    form.setValue("year", y, { shouldValidate: true, shouldDirty: true })
    const sems = semesterForYear(y)
    form.setValue("semester", sems[0], { shouldValidate: true, shouldDirty: true })
    const ay = new Date().getFullYear() - (y - 1)
    form.setValue("admission_year", ay, { shouldValidate: true, shouldDirty: true })
    form.setValue("batch", batchForAdmissionYear(ay), { shouldValidate: true, shouldDirty: true })
  }
  const onAdmissionYearChange = (v: string) => {
    const ay = Number(v)
    form.setValue("admission_year", ay, { shouldValidate: true, shouldDirty: true })
    form.setValue("batch", batchForAdmissionYear(ay), { shouldValidate: true, shouldDirty: true })
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!isPending) onOpenChange(o) }}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add Student</DialogTitle>
          <DialogDescription>Create a student record. PRN is immutable after creation; roll number is auto-derived.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4 py-2 sm:grid-cols-2">
          <div className="space-y-2"><Label htmlFor="add-prn">PRN <span className="text-destructive">*</span></Label><Input id="add-prn" {...form.register("prn")} placeholder="e.g. PRN20260001" aria-invalid={!!form.formState.errors.prn} /><FieldError message={form.formState.errors.prn?.message} /></div>
          <div className="space-y-2"><Label htmlFor="add-name">Full name <span className="text-destructive">*</span></Label><Input id="add-name" {...form.register("name")} placeholder="Student full name" aria-invalid={!!form.formState.errors.name} /><FieldError message={form.formState.errors.name?.message} /></div>
          <div className="space-y-2"><Label htmlFor="add-email">Email <span className="text-destructive">*</span></Label><Input id="add-email" type="email" {...form.register("email")} placeholder="name@ybit.edu" aria-invalid={!!form.formState.errors.email} /><FieldError message={form.formState.errors.email?.message} /></div>
          <div className="space-y-2"><Label htmlFor="add-contact">Contact <span className="text-destructive">*</span></Label><Input id="add-contact" {...form.register("contact")} placeholder="10-digit mobile" aria-invalid={!!form.formState.errors.contact} /><FieldError message={form.formState.errors.contact?.message} /></div>
          <div className="space-y-2"><Label>Department</Label><Input value={`${dept.name} (${dept.code})`} disabled /><input type="hidden" {...form.register("dept_id")} /><input type="hidden" {...form.register("dept_code")} /></div>
          <div className="space-y-2"><Label>Gender <span className="text-destructive">*</span></Label>
            <Select value={form.watch("gender")} onValueChange={(v) => v && form.setValue("gender", v as any, { shouldValidate: true, shouldDirty: true })}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent><SelectGroup><SelectItem value="Male">Male</SelectItem><SelectItem value="Female">Female</SelectItem><SelectItem value="Other">Other</SelectItem></SelectGroup></SelectContent>
            </Select><FieldError message={form.formState.errors.gender?.message} /></div>
          <div className="space-y-2"><Label>Admission year <span className="text-destructive">*</span></Label><Input type="number" min={2000} max={new Date().getFullYear() + 1} value={form.watch("admission_year")} onChange={(e) => onAdmissionYearChange(e.target.value)} /><FieldError message={form.formState.errors.admission_year?.message as string | undefined} /></div>
          <div className="space-y-2"><Label>Batch (auto)</Label><Input {...form.register("batch")} readOnly className="bg-muted/40" /><FieldError message={form.formState.errors.batch?.message} /></div>
          <div className="space-y-2"><Label>Year <span className="text-destructive">*</span></Label>
            <Select value={String(form.watch("year"))} onValueChange={(v) => v && onYearChange(v)}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent><SelectGroup><SelectItem value="1">1st Year</SelectItem><SelectItem value="2">2nd Year</SelectItem><SelectItem value="3">3rd Year</SelectItem><SelectItem value="4">4th Year</SelectItem></SelectGroup></SelectContent>
            </Select><FieldError message={form.formState.errors.year?.message as string | undefined} /></div>
          <div className="space-y-2"><Label>Semester <span className="text-destructive">*</span></Label>
            <Select value={String(form.watch("semester"))} onValueChange={(v) => v && form.setValue("semester", Number(v), { shouldValidate: true, shouldDirty: true })}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent><SelectGroup>{semesterForYear(Number(form.watch("year"))).map((s) => <SelectItem key={s} value={String(s)}>Semester {s}</SelectItem>)}</SelectGroup></SelectContent>
            </Select><FieldError message={form.formState.errors.semester?.message as string | undefined} /></div>
          <div className="space-y-2"><Label>Status</Label>
            <Select value={form.watch("status")} onValueChange={(v) => v && form.setValue("status", v as any, { shouldValidate: true, shouldDirty: true })}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent><SelectGroup><SelectItem value="active">Active</SelectItem><SelectItem value="inactive">Inactive</SelectItem><SelectItem value="left">Left</SelectItem></SelectGroup></SelectContent>
            </Select></div>
          <div className="space-y-2"><Label>Roll No (auto-derived)</Label><Input value={rollPreview} disabled className="tabular-nums" /><p className="text-xs text-muted-foreground">Final sequence assigned on save (unique per dept/year/semester).</p></div>
          <div className="space-y-2 sm:col-span-2"><Label htmlFor="add-address">Address</Label><Textarea id="add-address" {...form.register("address")} placeholder="Address (optional)" rows={2} /></div>
          <DialogFooter className="sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>Cancel</Button>
            <Button type="submit" disabled={isPending}>{isPending ? <><Loader2 className="size-4 animate-spin" />Saving...</> : "Add student"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

type EditProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  student: StudentWithMeta
  dept: Department
  isPending: boolean
  onSubmit: (values: any) => Promise<void>
}

export function EditStudentDialog({ open, onOpenChange, student, dept, isPending, onSubmit }: EditProps) {
  const form = useForm<StudentFormValues>({
    resolver: zodResolver(studentFormSchema) as any,
    defaultValues: {
      prn: student.prn, name: student.name, email: student.email, dept_id: student.dept_id, dept_code: dept.code,
      admission_year: student.admission_year, year: student.year, semester: student.semester, batch: student.batch,
      status: student.status, gender: student.gender, contact: student.contact, address: student.address ?? "", photo_url: student.photo_url ?? "",
    },
    mode: "onBlur",
  })

  const submit = form.handleSubmit(async (raw) => {
    const parsed = studentFormSchema.parse({ ...raw, year: Number(raw.year), semester: Number(raw.semester), admission_year: Number(raw.admission_year), prn: student.prn, dept_id: student.dept_id, dept_code: dept.code })
    await onSubmit(parsed)
  })

  return (
    <Dialog open={open} onOpenChange={(o) => { if (isPending) return; if (!o && form.formState.isDirty && !confirm("Discard unsaved changes?")) return; onOpenChange(o) }}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit Student</DialogTitle>
          <DialogDescription>Update student details. PRN and department are locked (immutable identity).</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4 py-2 sm:grid-cols-2">
          <div className="space-y-2"><Label>PRN (locked)</Label><Input value={student.prn} disabled className="tabular-nums" /></div>
          <div className="space-y-2"><Label>Roll No</Label><Input value={student.roll_no} disabled className="tabular-nums" /></div>
          <div className="space-y-2"><Label htmlFor="edit-name">Full name <span className="text-destructive">*</span></Label><Input id="edit-name" {...form.register("name")} /><FieldError message={form.formState.errors.name?.message} /></div>
          <div className="space-y-2"><Label htmlFor="edit-email">Email <span className="text-destructive">*</span></Label><Input id="edit-email" type="email" {...form.register("email")} /><FieldError message={form.formState.errors.email?.message} /></div>
          <div className="space-y-2"><Label htmlFor="edit-contact">Contact <span className="text-destructive">*</span></Label><Input id="edit-contact" {...form.register("contact")} /><FieldError message={form.formState.errors.contact?.message} /></div>
          <div className="space-y-2"><Label>Gender</Label>
            <Select value={form.watch("gender")} onValueChange={(v) => v && form.setValue("gender", v as any, { shouldValidate: true, shouldDirty: true })}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent><SelectGroup><SelectItem value="Male">Male</SelectItem><SelectItem value="Female">Female</SelectItem><SelectItem value="Other">Other</SelectItem></SelectGroup></SelectContent>
            </Select></div>
          <div className="space-y-2"><Label>Department (locked)</Label><Input value={`${dept.name} (${dept.code})`} disabled /></div>
          <div className="space-y-2"><Label>Status</Label>
            <Select value={form.watch("status")} onValueChange={(v) => v && form.setValue("status", v as any, { shouldValidate: true, shouldDirty: true })}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent><SelectGroup><SelectItem value="active">Active</SelectItem><SelectItem value="inactive">Inactive</SelectItem><SelectItem value="left">Left</SelectItem></SelectGroup></SelectContent>
            </Select></div>
          <div className="space-y-2"><Label>Year</Label>
            <Select value={String(form.watch("year"))} onValueChange={(v) => { if (!v) return; const y = Number(v) as 1|2|3|4; form.setValue("year", y, { shouldValidate: true, shouldDirty: true }); const sems = semesterForYear(y); if (!sems.includes(Number(form.getValues("semester")))) form.setValue("semester", sems[0], { shouldValidate: true, shouldDirty: true }); }}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent><SelectGroup><SelectItem value="1">1st Year</SelectItem><SelectItem value="2">2nd Year</SelectItem><SelectItem value="3">3rd Year</SelectItem><SelectItem value="4">4th Year</SelectItem></SelectGroup></SelectContent>
            </Select></div>
          <div className="space-y-2"><Label>Semester</Label>
            <Select value={String(form.watch("semester"))} onValueChange={(v) => v && form.setValue("semester", Number(v), { shouldValidate: true, shouldDirty: true })}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent><SelectGroup>{semesterForYear(Number(form.watch("year"))).map((s) => <SelectItem key={s} value={String(s)}>Semester {s}</SelectItem>)}</SelectGroup></SelectContent>
            </Select><FieldError message={form.formState.errors.semester?.message as string | undefined} /></div>
          <div className="space-y-2"><Label>Admission year</Label><Input type="number" value={form.watch("admission_year")} onChange={(e) => { const ay = Number(e.target.value); form.setValue("admission_year", ay, { shouldValidate: true, shouldDirty: true }); form.setValue("batch", batchForAdmissionYear(ay), { shouldValidate: true, shouldDirty: true }); }} /></div>
          <div className="space-y-2"><Label>Batch</Label><Input {...form.register("batch")} readOnly className="bg-muted/40" /></div>
          <div className="space-y-2 sm:col-span-2"><Label htmlFor="edit-address">Address</Label><Textarea id="edit-address" {...form.register("address")} rows={2} /></div>
          <DialogFooter className="sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>Cancel</Button>
            <Button type="submit" disabled={isPending || !form.formState.isDirty}>{isPending ? <><Loader2 className="size-4 animate-spin" />Saving...</> : "Save changes"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

type BulkProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  dept: Department
  year: 1 | 2 | 3 | 4
  semester: number
  onImported: () => Promise<void>
}

export function BulkImportDialog({ open, onOpenChange, dept, year, semester, onImported }: BulkProps) {
  const [rows, setRows] = React.useState<Array<{ row: number; data: Record<string, string>; errors: string[]; parsed?: any }>>([])
  const [isPending, setIsPending] = React.useState(false)
  const [fileName, setFileName] = React.useState<string>("")

  React.useEffect(() => { if (open) { setRows([]); setFileName("") } }, [open])

  const downloadTemplate = () => {
    const blob = new Blob([studentCsvTemplate()], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "students-import-template.csv"
    a.click()
    URL.revokeObjectURL(url)
  }

  const onFile = async (file: File | null) => {
    if (!file) return
    setFileName(file.name)
    const text = await file.text()
    const parsedRows = parseCsv(text)
    const next = parsedRows.map((data, idx) => {
      const merged = {
        ...data,
        dept_code: data.dept_code || dept.code,
        year: data.year || String(year),
        semester: data.semester || String(semester),
        status: data.status || "active",
        gender: data.gender || "Male",
        batch: data.batch || batchForAdmissionYear(Number(data.admission_year || new Date().getFullYear() - (year - 1))),
        address: data.address || "",
      }
      const result = studentCsvRowSchema.safeParse(merged)
      if (!result.success) {
        return { row: idx + 2, data: merged, errors: result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`) }
      }
      // enforce department match
      if (result.data.dept_code !== dept.code) {
        return { row: idx + 2, data: merged, errors: [`dept_code: must be ${dept.code} for this page`] }
      }
      // expand to full form parsed with ids
      const full = studentFormSchema.safeParse({
        ...result.data,
        dept_id: dept.id,
        dept_code: dept.code,
        admission_year: Number(result.data.admission_year),
        year: Number(result.data.year),
        semester: Number(result.data.semester),
        address: result.data.address ?? "",
        photo_url: "",
      })
      if (!full.success) return { row: idx + 2, data: merged, errors: full.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`) }
      return { row: idx + 2, data: merged, errors: [], parsed: full.data }
    })
    setRows(next)
  }

  const valid = rows.filter((r) => r.parsed && r.errors.length === 0)

  const doImport = async () => {
    if (valid.length === 0) { toast.error("No valid rows to import."); return }
    setIsPending(true)
    try {
      const res = await bulkInsertStudents(valid.map((r) => r.parsed))
      toast.success(`Imported ${res.inserted} student(s). ${res.skipped} skipped.`)
      if (res.errors.length > 0) console.warn("Bulk import issues:", res.errors)
      await onImported()
      onOpenChange(false)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Import failed.")
    } finally {
      setIsPending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!isPending) onOpenChange(o) }}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Bulk Import Students</DialogTitle>
          <DialogDescription>Upload a CSV, review validation, then insert valid rows. Duplicates (by PRN) are skipped.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button type="button" variant="outline" onClick={downloadTemplate}><Download className="size-4" />Download template</Button>
            <div className="flex items-center gap-2">
              <Input type="file" accept=".csv,text/csv" onChange={(e) => void onFile(e.target.files?.[0] ?? null)} className="max-w-xs" />
              {fileName && <span className="text-xs text-muted-foreground truncate">{fileName}</span>}
            </div>
          </div>

          {rows.length > 0 && (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2 text-sm">
                <Badge variant="secondary">{valid.length} valid</Badge>
                <Badge variant={rows.length - valid.length > 0 ? "destructive" : "outline"}>{rows.length - valid.length} invalid</Badge>
                <span className="text-muted-foreground">Total rows: {rows.length}</span>
              </div>
              <div className="max-h-72 overflow-auto rounded-lg border">
                <Table>
                  <TableHeader className="bg-muted/50">
                    <TableRow>
                      <TableHead className="w-16">Row</TableHead>
                      <TableHead>PRN</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Issues</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((r) => (
                      <TableRow key={r.row}>
                        <TableCell className="tabular-nums">{r.row}</TableCell>
                        <TableCell className="tabular-nums">{r.data.prn || "—"}</TableCell>
                        <TableCell>{r.data.name || "—"}</TableCell>
                        <TableCell>{r.errors.length === 0 ? <Badge variant="secondary">Valid</Badge> : <Badge variant="destructive">Invalid</Badge>}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">{r.errors.length === 0 ? "—" : r.errors.slice(0, 2).join("; ")}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>Cancel</Button>
          <Button onClick={() => void doImport()} disabled={isPending || valid.length === 0}>
            {isPending ? <><Loader2 className="size-4 animate-spin" />Importing...</> : <><Upload className="size-4" />Insert {valid.length} valid row(s)</>}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function StudentProfileSheet({ open, onOpenChange, student }: { open: boolean; onOpenChange: (o: boolean) => void; student: StudentWithMeta | null }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{student?.name ?? "Student profile"}</SheetTitle>
          <SheetDescription>Read-only student record. Academic/marks history appears here when linked data exists.</SheetDescription>
        </SheetHeader>
        {student && (
          <div className="space-y-5 px-4 pb-6">
            <div className="flex items-center gap-3">
              <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary text-sm font-semibold">
                {student.name.split(" ").filter(Boolean).slice(0,2).map(p => p[0]).join("").toUpperCase()}
              </div>
              <div>
                <p className="font-medium">{student.name}</p>
                <p className="text-sm text-muted-foreground">{student.roll_no} · {student.department.code}</p>
              </div>
              <Badge variant={student.status === "active" ? "secondary" : "outline"} className="ml-auto">{student.status}</Badge>
            </div>
            <Separator />
            <div className="grid gap-3 text-sm sm:grid-cols-2">
              <div><p className="text-muted-foreground text-xs">PRN</p><p className="font-medium tabular-nums">{student.prn}</p></div>
              <div><p className="text-muted-foreground text-xs">Roll No</p><p className="font-medium tabular-nums">{student.roll_no}</p></div>
              <div><p className="text-muted-foreground text-xs">Email</p><p className="font-medium break-all">{student.email}</p></div>
              <div><p className="text-muted-foreground text-xs">Contact</p><p className="font-medium">{student.contact || "—"}</p></div>
              <div><p className="text-muted-foreground text-xs">Gender</p><p className="font-medium">{student.gender}</p></div>
              <div><p className="text-muted-foreground text-xs">Batch</p><p className="font-medium">{student.batch}</p></div>
              <div><p className="text-muted-foreground text-xs">Year / Semester</p><p className="font-medium">Year {student.year} · Sem {student.semester}</p></div>
              <div><p className="text-muted-foreground text-xs">Admission Year</p><p className="font-medium">{student.admission_year}</p></div>
              <div className="sm:col-span-2"><p className="text-muted-foreground text-xs">Address</p><p className="font-medium">{student.address || "—"}</p></div>
            </div>
            <Separator />
            <div className="space-y-2">
              <p className="text-sm font-medium">Academic history</p>
              <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                Course selections, exam forms, marks, results, and promotion timeline will appear here once those modules are connected for this student (joined by `student_id`).
              </div>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}

type PromoteProps = {
  open: boolean
  onOpenChange: (o: boolean) => void
  deptId: string
  deptName: string
  fromYear: number
  fromSemester: number
  toYear: number
  toSemester: number
  eligibleCount: number
  isPending: boolean
  onConfirm: (academicYear: string) => Promise<void>
}

export function PromoteDialog({ open, onOpenChange, deptId, deptName, fromYear, fromSemester, toYear, toSemester, eligibleCount, isPending, onConfirm }: PromoteProps) {
  const [academicYear, setAcademicYear] = React.useState("2024-25")
  return (
    <AlertDialog open={open} onOpenChange={(o) => { if (!isPending) onOpenChange(o) }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Promote cohort?</AlertDialogTitle>
          <AlertDialogDescription>
            Promote active students in <span className="font-medium text-foreground">{deptName}</span> from Year {fromYear} Sem {fromSemester} to Year {toYear} Sem {toSemester}.
            <br /><br />
            <span className="text-foreground font-medium">{eligibleCount}</span> active student(s) in current view. Promotion will only apply to students whose previous semester result exists with status <span className="font-medium text-foreground">P</span>. Others will be blocked and reported.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="space-y-2 px-1">
          <Label htmlFor="promote-ay">Academic year</Label>
          <Input id="promote-ay" value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} placeholder="2024-25" />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction disabled={isPending || !academicYear.trim()} onClick={() => void onConfirm(academicYear.trim())}>
            {isPending ? "Promoting..." : "Promote eligible students"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
