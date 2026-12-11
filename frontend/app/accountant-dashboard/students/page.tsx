"use client"
import * as React from "react"
import Link from "next/link"
import { useAccountantStore } from "@/lib/accountant/store"
import { ACCOUNTANT_DEPARTMENTS, deptMatches, formatINR, feeStatus as calcStatus } from "@/lib/accountant/utils"
import { PageHeader, SearchInput } from "@/components/erp/page-header"
import { StatusBadge } from "@/components/erp/status-badge"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { MoreHorizontal, Eye, Pencil, FileText, IndianRupee } from "lucide-react"

export default function AccountantStudentsPage() {
  const { rows, students } = useAccountantStore()
  const [q, setQ] = React.useState("")
  const [dept, setDept] = React.useState("all")
  const [status, setStatus] = React.useState("all")
  const [semester, setSemester] = React.useState("all")
  const [page, setPage] = React.useState(1)
  const pageSize = 10
  const list = rows.filter((r) => {
    const hay = `${r.studentName} ${r.prn} ${r.mobile} ${r.studentId}`.toLowerCase()
    const st = calcStatus(r.totalFee, r.paid)
    const sem = students.find((s) => s.studentId === r.studentId)?.semester
    return (!q || hay.includes(q.toLowerCase())) && deptMatches(r.department, dept) && (status === "all" || st === status) && (semester === "all" || String(sem ?? "") === semester)
  })
  const pages = Math.max(1, Math.ceil(list.length / pageSize))
  const pageRows = list.slice((page - 1) * pageSize, page * pageSize)

  return (
    <div className="space-y-6">
      <PageHeader title="Students" description="View and manage student fee records and profiles." />
      <Card><CardContent className="space-y-4 pt-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1) }} placeholder="Search name / PRN / mobile..." />
          <Select value={dept} onValueChange={(v) => { setDept(v ?? "all"); setPage(1) }}>
            <SelectTrigger className="w-full md:w-[260px]"><SelectValue placeholder="Department" /></SelectTrigger>
            <SelectContent><SelectGroup><SelectItem value="all">All Departments</SelectItem>{ACCOUNTANT_DEPARTMENTS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectGroup></SelectContent>
          </Select>
          <Select value={status} onValueChange={(v) => { setStatus(v ?? "all"); setPage(1) }}>
            <SelectTrigger className="w-full md:w-[180px]"><SelectValue placeholder="Payment status" /></SelectTrigger>
            <SelectContent><SelectGroup><SelectItem value="all">All Statuses</SelectItem><SelectItem value="Paid">Paid</SelectItem><SelectItem value="Partial">Partial</SelectItem><SelectItem value="Unpaid">Unpaid</SelectItem><SelectItem value="Overpaid">Overpaid</SelectItem></SelectGroup></SelectContent>
          </Select>
          <Select value={semester} onValueChange={(v) => { setSemester(v ?? "all"); setPage(1) }}>
            <SelectTrigger className="w-full md:w-[160px]"><SelectValue placeholder="Semester" /></SelectTrigger>
            <SelectContent><SelectGroup>
              <SelectItem value="all">All Semesters</SelectItem>
              {Array.from({ length: 8 }, (_, i) => String(i + 1)).map((s) => <SelectItem key={s} value={s}>Semester {s}</SelectItem>)}
            </SelectGroup></SelectContent>
          </Select>
          <div className="md:ml-auto text-sm text-muted-foreground">{list.length} record(s)</div>
        </div>
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader className="bg-muted"><TableRow>
              <TableHead>Student</TableHead><TableHead>PRN</TableHead><TableHead className="hidden lg:table-cell">Department</TableHead><TableHead className="hidden md:table-cell">Year</TableHead><TableHead>Total</TableHead><TableHead>Paid</TableHead><TableHead>Pending</TableHead><TableHead>Status</TableHead><TableHead className="w-12 text-right">Actions</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {pageRows.length === 0 ? <TableRow><TableCell colSpan={9} className="h-24 text-center text-muted-foreground">No students found.</TableCell></TableRow> :
                pageRows.map((r) => {
                  const sid = students.find((s) => s.studentId === r.studentId)?.id ?? ""
                  const st = calcStatus(r.totalFee, r.paid)
                  return (
                    <TableRow key={r.id}>
                      <TableCell><div className="font-medium">{r.studentName}</div><div className="text-xs text-muted-foreground">{r.mobile}</div></TableCell>
                      <TableCell className="font-mono text-xs">{r.prn}</TableCell>
                      <TableCell className="hidden lg:table-cell">{r.department}</TableCell>
                      <TableCell className="hidden md:table-cell">{r.academicYear}</TableCell>
                      <TableCell>{formatINR(r.totalFee)}</TableCell>
                      <TableCell>{formatINR(r.paid)}</TableCell>
                      <TableCell>{formatINR(Math.max(0, r.balance))}</TableCell>
                      <TableCell><StatusBadge status={st} /></TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu><DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="size-8" aria-label="Actions" />}><MoreHorizontal className="size-4" /></DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem render={<Link href={`/accountant-dashboard/students/${sid}`} />}><Eye className="size-4" />View</DropdownMenuItem>
                            <DropdownMenuItem render={<Link href={`/accountant-dashboard/students/${sid}?edit=1`} />}><Pencil className="size-4" />Edit</DropdownMenuItem>
                            <DropdownMenuItem render={<Link href={`/accountant-dashboard/students/${sid}?tab=documents`} />}><FileText className="size-4" />View Documents</DropdownMenuItem>
                            <DropdownMenuItem render={<Link href={`/accountant-dashboard/students/${sid}?tab=fees`} />}><IndianRupee className="size-4" />View Fee Details</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  )
                })}
            </TableBody>
          </Table>
        </div>
        <div className="flex items-center justify-between gap-2">
          <div className="text-sm text-muted-foreground">Page {page} of {pages}</div>
          <div className="flex gap-2"><Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button><Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>Next</Button></div>
        </div>
      </CardContent></Card>
    </div>
  )
}
