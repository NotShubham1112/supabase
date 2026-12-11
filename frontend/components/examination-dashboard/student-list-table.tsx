"use client"

import * as React from "react"
import { Eye, Pencil, Search, SlidersHorizontal } from "lucide-react"
import type { ExamStudent } from "./exam-data"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

type Props = {
  students: ExamStudent[]
  departmentName: string
  yearLabel: string
}

export function StudentListTable({ students: initial, departmentName, yearLabel }: Props) {
  const [rows, setRows] = React.useState(initial)
  const [q, setQ] = React.useState("")
  const [status, setStatus] = React.useState("all")
  const [gender, setGender] = React.useState("all")
  const [selected, setSelected] = React.useState<ExamStudent | null>(null)
  const [mode, setMode] = React.useState<"view" | "edit">("view")
  const [draft, setDraft] = React.useState<ExamStudent | null>(null)
  const [prevInitial, setPrevInitial] = React.useState(initial)
  if (prevInitial !== initial) { setPrevInitial(initial); setRows(initial) }

  const filtered = rows.filter((s) => {
    const hay = `${s.rollNo} ${s.name} ${s.department} ${s.contact} ${s.batch}`.toLowerCase()
    return (!q || hay.includes(q.toLowerCase())) && (status === "all" || s.status === status) && (gender === "all" || s.gender === gender)
  })

  function openView(s: ExamStudent) { setSelected(s); setDraft(s); setMode("view") }
  function openEdit(s: ExamStudent) { setSelected(s); setDraft({ ...s }); setMode("edit") }
  function saveEdit() {
    if (!draft) return
    setRows((prev) => prev.map((r) => (r.rollNo === draft.rollNo ? draft : r)))
    setSelected(null)
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="space-y-1">
            <CardTitle>Student List</CardTitle>
            <CardDescription>{departmentName} · {yearLabel} · {filtered.length} record(s)</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative w-full md:max-w-sm">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search roll no, name, contact..." className="pl-8" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <SlidersHorizontal className="hidden size-4 text-muted-foreground sm:block" />
            <Select value={status} onValueChange={(v) => v && setStatus(v)}>
              <SelectTrigger className="w-full sm:w-[150px]"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Passout">Passout</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
            <Select value={gender} onValueChange={(v) => v && setGender(v)}>
              <SelectTrigger className="w-full sm:w-[140px]"><SelectValue placeholder="Gender" /></SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All genders</SelectItem>
                  <SelectItem value="Male">Male</SelectItem>
                  <SelectItem value="Female">Female</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead>Roll No</TableHead>
                <TableHead>Name</TableHead>
                <TableHead className="hidden lg:table-cell">Department</TableHead>
                <TableHead className="hidden md:table-cell">Year / Batch</TableHead>
                <TableHead className="hidden md:table-cell">Gender</TableHead>
                <TableHead className="hidden sm:table-cell">Contact</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-24 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="h-24 text-center text-muted-foreground">No students found.</TableCell></TableRow>
              ) : filtered.map((s) => (
                <TableRow key={s.rollNo}>
                  <TableCell className="font-medium">{s.rollNo}</TableCell>
                  <TableCell>{s.name}</TableCell>
                  <TableCell className="hidden lg:table-cell">{s.department}</TableCell>
                  <TableCell className="hidden md:table-cell">{s.year} <span className="text-muted-foreground">({s.batch})</span></TableCell>
                  <TableCell className="hidden md:table-cell">{s.gender}</TableCell>
                  <TableCell className="hidden sm:table-cell">{s.contact}</TableCell>
                  <TableCell>
                    <Badge variant={s.status === "Active" ? "secondary" : "outline"}>{s.status}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" className="size-8" aria-label="View student" onClick={() => openView(s)}><Eye className="size-4" /></Button>
                      <Button variant="ghost" size="icon" className="size-8" aria-label="Edit student" onClick={() => openEdit(s)}><Pencil className="size-4" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>

      <Dialog open={!!selected} onOpenChange={(o) => { if (!o) setSelected(null) }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{mode === "edit" ? "Edit Student" : "Student Details"}</DialogTitle>
            <DialogDescription>{mode === "edit" ? "Update student record for exam operations (demo state)." : "Read-only student record."}</DialogDescription>
          </DialogHeader>
          {draft && (
            mode === "view" ? (
              <div className="grid gap-4 py-2 sm:grid-cols-2">
                <div className="space-y-1 sm:col-span-2"><Label>Full Name</Label><div className="rounded-md border bg-muted/30 px-3 py-2 text-sm">{draft.name}</div></div>
                <div className="space-y-1"><Label>ABC ID</Label><div className="rounded-md border bg-muted/30 px-3 py-2 text-sm">{draft.abcId}</div></div>
                <div className="space-y-1"><Label>PRN Number</Label><div className="rounded-md border bg-muted/30 px-3 py-2 text-sm">{draft.prn}</div></div>
                <div className="space-y-1"><Label>Gender</Label><div className="rounded-md border bg-muted/30 px-3 py-2 text-sm">{draft.gender}</div></div>
                <div className="space-y-1"><Label>Contact</Label><div className="rounded-md border bg-muted/30 px-3 py-2 text-sm">{draft.contact}</div></div>
                <div className="space-y-1 sm:col-span-2"><Label>Email</Label><div className="rounded-md border bg-muted/30 px-3 py-2 text-sm break-all">{draft.email}</div></div>
                <div className="space-y-1 sm:col-span-2"><Label>Address</Label><div className="rounded-md border bg-muted/30 px-3 py-2 text-sm">{draft.address}</div></div>
                <div className="space-y-1"><Label>Income</Label><div className="rounded-md border bg-muted/30 px-3 py-2 text-sm">{draft.income}</div></div>
              </div>
            ) : (
              <div className="grid gap-4 py-2 sm:grid-cols-2">
                <div className="space-y-2"><Label>Roll No</Label><Input value={draft.rollNo} disabled /></div>
                <div className="space-y-2"><Label>Name</Label><Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></div>
                <div className="space-y-2"><Label>Department</Label><Input value={draft.department} disabled /></div>
                <div className="space-y-2"><Label>Year / Batch</Label><Input value={`${draft.year} (${draft.batch})`} disabled /></div>
                <div className="space-y-2"><Label>Gender</Label><Input value={draft.gender} disabled /></div>
                <div className="space-y-2"><Label>Contact</Label><Input value={draft.contact} onChange={(e) => setDraft({ ...draft, contact: e.target.value })} /></div>
                <div className="space-y-2 sm:col-span-2">
                  <Label>Status</Label>
                  <Select value={draft.status} onValueChange={(v) => v && setDraft({ ...draft, status: v as ExamStudent["status"] })}>
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectGroup><SelectItem value="Active">Active</SelectItem><SelectItem value="Passout">Passout</SelectItem></SelectGroup></SelectContent>
                  </Select>
                </div>
              </div>
            )
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelected(null)}>{mode === "edit" ? "Cancel" : "Close"}</Button>
            {mode === "edit" && <Button onClick={saveEdit}>Save changes</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
