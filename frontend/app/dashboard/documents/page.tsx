"use client"

import * as React from "react"
import { toast } from "sonner"
import { useData } from "@/components/erp/data-context"
import type { DocumentRecord } from "@/lib/mock-data"
import { PageHeader, SearchInput } from "@/components/erp/page-header"
import { StatusBadge } from "@/components/erp/status-badge"
import { ConfirmDialog } from "@/components/erp/confirm-dialog"
import { RoleGate } from "@/components/erp/role-gate"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { MoreHorizontal, Eye, Download, Archive, Trash2, FileText, Upload } from "lucide-react"

type DocCategoryFilter = "All" | "Student" | "Faculty" | "Academic" | "Administrative" | "Institutional"

const categoryLabelMap: Record<string, DocCategoryFilter> = {
  "Student Documents": "Student",
  "Faculty Documents": "Faculty",
  "Academic Documents": "Academic",
  "Administrative Documents": "Administrative",
  "Institutional Documents": "Institutional",
  "Student": "Student",
  "Faculty": "Faculty",
  "Academic": "Academic",
  "Administrative": "Administrative",
  "Institutional": "Institutional",
  "General": "All",
}

function normalizeCategory(cat: string): DocCategoryFilter {
  return categoryLabelMap[cat] ?? "All"
}

function statusOf(d: DocumentRecord): "Active" | "Archived" {
  return d.status === "Archived" ? "Archived" : "Active"
}

function associatedLabel(d: DocumentRecord) {
  if (d.associatedId) return `${d.owner} (${d.associatedId})`
  return d.owner || "—"
}

export default function DocumentsPage() {
  return (
    <RoleGate allow={["Principal", "Administrator", "Faculty", "Accountant"]}>
      <DocumentsInner />
    </RoleGate>
  )
}

function DocumentsInner() {
  const { documents, setDocuments, students, faculty, uid } = useData()
  const [q, setQ] = React.useState("")
  const [tab, setTab] = React.useState<DocCategoryFilter>("All")
  const [categoryFilter, setCategoryFilter] = React.useState<string>("all")
  const [viewDoc, setViewDoc] = React.useState<DocumentRecord | null>(null)
  const [deleteId, setDeleteId] = React.useState<string | null>(null)
  const [uploadOpen, setUploadOpen] = React.useState(false)

  const [formName, setFormName] = React.useState("")
  const [formCategory, setFormCategory] = React.useState<"Student Documents" | "Faculty Documents" | "Academic Documents" | "Administrative Documents" | "Institutional Documents">("Student Documents")
  const [formType, setFormType] = React.useState("PDF")
  const [formOwner, setFormOwner] = React.useState("")
  const [formAssociatedType, setFormAssociatedType] = React.useState<"Student" | "Faculty" | "Department" | "Institution" | "General">("Student")
  const [formAssociatedId, setFormAssociatedId] = React.useState("")
  const [formNotes, setFormNotes] = React.useState("")
  const [formFileName, setFormFileName] = React.useState("")
  const [formFileSize, setFormFileSize] = React.useState("")

  const rows = React.useMemo(() => {
    return documents
      .filter((d) => {
        const hay = `${d.name} ${d.category} ${d.type} ${d.owner} ${d.uploadedBy} ${d.associatedId ?? ""} ${d.notes ?? ""}`.toLowerCase()
        const qOk = !q || hay.includes(q.toLowerCase())
        const tabOk = tab === "All" || normalizeCategory(d.category) === tab
        const cOk = categoryFilter === "all" || d.category === categoryFilter
        return qOk && tabOk && cOk
      })
      .sort((a, b) => (b.uploadedOn || "").localeCompare(a.uploadedOn || "") || a.name.localeCompare(b.name))
  }, [documents, q, tab, categoryFilter])

  const total = documents.length
  const studentDocs = documents.filter((d) => normalizeCategory(d.category) === "Student").length
  const facultyDocs = documents.filter((d) => normalizeCategory(d.category) === "Faculty").length
  const institutionalDocs = documents.filter((d) =>
    normalizeCategory(d.category) === "Institutional" ||
    normalizeCategory(d.category) === "Administrative" ||
    normalizeCategory(d.category) === "Academic"
  ).length
  const archivedCount = documents.filter((d) => statusOf(d) === "Archived").length

  function resetUploadForm() {
    setFormName("")
    setFormCategory("Student Documents")
    setFormType("PDF")
    setFormOwner("")
    setFormAssociatedType("Student")
    setFormAssociatedId("")
    setFormNotes("")
    setFormFileName("")
    setFormFileSize("")
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) {
      setFormFileName("")
      setFormFileSize("")
      return
    }
    setFormFileName(f.name)
    const kb = Math.max(1, Math.round(f.size / 1024))
    setFormFileSize(kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`)
  }

  function addDocument() {
    if (!formName.trim()) {
      toast.error("Document name is required.")
      return
    }
    if (!formOwner.trim()) {
      toast.error("Owner/associated record is required.")
      return
    }
    const newDoc: DocumentRecord = {
      id: uid("doc"),
      name: formName.trim(),
      category: formCategory,
      type: formType.trim() || "File",
      owner: formOwner.trim(),
      uploadedBy: "Admin",
      uploadedOn: new Date().toISOString().slice(0, 10),
      size: formFileSize || "—",
      status: "Active",
      associatedType: formAssociatedType,
      associatedId: formAssociatedId.trim() || undefined,
      notes: formNotes.trim() || undefined,
    }
    setDocuments((prev) => [newDoc, ...prev])
    toast.success("Document uploaded (mock).")
    setUploadOpen(false)
    resetUploadForm()
  }

  function doDownload(d: DocumentRecord) {
    const content = [
      "Mock document preview",
      "",
      `Name: ${d.name}`,
      `Category: ${d.category}`,
      `Type: ${d.type}`,
      `Owner: ${d.owner}`,
      `Associated: ${associatedLabel(d)}`,
      `Uploaded: ${d.uploadedOn}`,
      `Size: ${d.size}`,
      `Notes: ${d.notes ?? "—"}`,
    ].join("\n")
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${(d.name.replace(/\.[^.]+$/, "") || "document")}-preview.txt`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    toast.success("Download started (mock).")
  }

  function doArchive(d: DocumentRecord) {
    setDocuments((prev) => prev.map((x) => (x.id === d.id ? { ...x, status: "Archived" } : x)))
    toast.success("Document archived.")
  }

  const deleteTarget = documents.find((d) => d.id === deleteId) ?? null

  function doDelete() {
    if (!deleteTarget) return
    if (statusOf(deleteTarget) !== "Archived") {
      toast.error("Only archived documents can be deleted.")
      setDeleteId(null)
      return
    }
    setDocuments((prev) => prev.filter((x) => x.id !== deleteTarget.id))
    toast.success("Document deleted.")
    setDeleteId(null)
  }

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader
        title="Documents"
        description="Manage documents by category with mock uploads, previews, and archives."
        actionLabel="Upload Document"
        onAction={() => setUploadOpen(true)}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Total</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{total}</div></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Student docs</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{studentDocs}</div></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Faculty docs</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{facultyDocs}</div></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Institutional</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{institutionalDocs}</div></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Archived</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{archivedCount}</div></CardContent></Card>
      </div>

      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <Tabs value={tab} onValueChange={(v) => { if (v) setTab(v as DocCategoryFilter) }}>
              <TabsList>
                <TabsTrigger value="All">All</TabsTrigger>
                <TabsTrigger value="Student">Student</TabsTrigger>
                <TabsTrigger value="Faculty">Faculty</TabsTrigger>
                <TabsTrigger value="Academic">Academic</TabsTrigger>
                <TabsTrigger value="Administrative">Administrative</TabsTrigger>
                <TabsTrigger value="Institutional">Institutional</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <SearchInput value={q} onChange={setQ} placeholder="Search documents..." />
            <Select value={categoryFilter} onValueChange={(v) => { if (v) setCategoryFilter(v) }}>
              <SelectTrigger className="w-full lg:w-[240px]"><SelectValue placeholder="Category" /></SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All categories</SelectItem>
                  <SelectItem value="Student Documents">Student Documents</SelectItem>
                  <SelectItem value="Faculty Documents">Faculty Documents</SelectItem>
                  <SelectItem value="Academic Documents">Academic Documents</SelectItem>
                  <SelectItem value="Administrative Documents">Administrative Documents</SelectItem>
                  <SelectItem value="Institutional Documents">Institutional Documents</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
            <div className="text-sm text-muted-foreground lg:ml-auto">{rows.length} record(s)</div>
          </div>

          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader className="bg-muted">
                <TableRow>
                  <TableHead>Document</TableHead>
                  <TableHead className="hidden md:table-cell">Category</TableHead>
                  <TableHead>Associated Record</TableHead>
                  <TableHead className="hidden lg:table-cell">Uploaded</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-12 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="h-24 text-center text-muted-foreground">No documents found.</TableCell></TableRow>
                ) : rows.map((d) => {
                  const st = statusOf(d)
                  return (
                    <TableRow key={d.id}>
                      <TableCell>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 font-medium"><FileText className="size-4 text-muted-foreground" />{d.name}</div>
                          <div className="text-xs text-muted-foreground">{d.type} • {d.size}</div>
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">{d.category}</TableCell>
                      <TableCell>{associatedLabel(d)}</TableCell>
                      <TableCell className="hidden lg:table-cell">{d.uploadedOn}</TableCell>
                      <TableCell><StatusBadge status={st} /></TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="size-8" aria-label="Actions" />}><MoreHorizontal className="size-4" /></DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => setViewDoc(d)}><Eye className="size-4" />View / Preview</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => doDownload(d)}><Download className="size-4" />Download (mock)</DropdownMenuItem>
                            {st !== "Archived" && <DropdownMenuItem onClick={() => doArchive(d)}><Archive className="size-4" />Archive</DropdownMenuItem>}
                            {st === "Archived" && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem variant="destructive" onClick={() => setDeleteId(d.id)}><Trash2 className="size-4" />Delete</DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Upload Document (Mock)</DialogTitle>
            <DialogDescription>Simulate upload by adding a record to local mock data.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label>Document name *</Label>
              <Input value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="e.g. Student_ID_Proof.pdf" />
            </div>
            <div className="space-y-2">
              <Label>Category *</Label>
              <Select value={formCategory} onValueChange={(v) => { if (v) setFormCategory(v as typeof formCategory) }}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="Student Documents">Student Documents</SelectItem>
                    <SelectItem value="Faculty Documents">Faculty Documents</SelectItem>
                    <SelectItem value="Academic Documents">Academic Documents</SelectItem>
                    <SelectItem value="Administrative Documents">Administrative Documents</SelectItem>
                    <SelectItem value="Institutional Documents">Institutional Documents</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Type</Label>
              <Input value={formType} onChange={(e) => setFormType(e.target.value)} placeholder="PDF / DOCX / Image" />
            </div>
            <div className="space-y-2">
              <Label>Associated type</Label>
              <Select value={formAssociatedType} onValueChange={(v) => { if (v) setFormAssociatedType(v as typeof formAssociatedType); setFormAssociatedId("") }}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="Student">Student</SelectItem>
                    <SelectItem value="Faculty">Faculty</SelectItem>
                    <SelectItem value="Department">Department</SelectItem>
                    <SelectItem value="Institution">Institution</SelectItem>
                    <SelectItem value="General">General</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Associated record</Label>
              {formAssociatedType === "Student" ? (
                <Select value={formAssociatedId || "none"} onValueChange={(v) => { if (v) setFormAssociatedId(v === "none" ? "" : v) }}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Select student" /></SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="none">None</SelectItem>
                      {students.map((s) => <SelectItem key={s.id} value={s.studentId}>{s.studentId} - {s.firstName} {s.lastName}</SelectItem>)}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              ) : formAssociatedType === "Faculty" ? (
                <Select value={formAssociatedId || "none"} onValueChange={(v) => { if (v) setFormAssociatedId(v === "none" ? "" : v) }}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Select faculty" /></SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="none">None</SelectItem>
                      {faculty.map((f) => <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>)}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              ) : (
                <Input value={formAssociatedId} onChange={(e) => setFormAssociatedId(e.target.value)} placeholder="Optional ID/name" />
              )}
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>Owner / Associated record text *</Label>
              <Input value={formOwner} onChange={(e) => setFormOwner(e.target.value)} placeholder="e.g. Aarav Sharma / Institution" />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>File (mock)</Label>
              <Input type="file" onChange={handleFileChange} />
              {formFileName && <p className="text-xs text-muted-foreground">Selected: {formFileName} {formFileSize ? `(${formFileSize})` : ""}</p>}
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>Notes</Label>
              <Textarea value={formNotes} onChange={(e) => setFormNotes(e.target.value)} rows={3} placeholder="Optional notes..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setUploadOpen(false); resetUploadForm() }}>Cancel</Button>
            <Button onClick={addDocument}><Upload className="size-4" />Add Document</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Sheet open={!!viewDoc} onOpenChange={(o) => { if (!o) setViewDoc(null) }}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-xl">
          {viewDoc && (
            <>
              <SheetHeader className="border-b">
                <SheetTitle>{viewDoc.name}</SheetTitle>
                <SheetDescription>{viewDoc.category} • {viewDoc.type}</SheetDescription>
              </SheetHeader>
              <div className="space-y-4 p-4 text-sm">
                <div className="flex flex-wrap gap-2"><StatusBadge status={statusOf(viewDoc)} /></div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div><p className="text-muted-foreground">Owner</p><p className="font-medium">{viewDoc.owner}</p></div>
                  <div><p className="text-muted-foreground">Associated</p><p className="font-medium">{associatedLabel(viewDoc)}</p></div>
                  <div><p className="text-muted-foreground">Uploaded by</p><p className="font-medium">{viewDoc.uploadedBy}</p></div>
                  <div><p className="text-muted-foreground">Uploaded on</p><p className="font-medium">{viewDoc.uploadedOn}</p></div>
                  <div><p className="text-muted-foreground">Size</p><p className="font-medium">{viewDoc.size}</p></div>
                  <div><p className="text-muted-foreground">Associated type</p><p className="font-medium">{viewDoc.associatedType ?? "—"}</p></div>
                </div>
                <div className="space-y-2">
                  <p className="text-muted-foreground">Notes</p>
                  <div className="rounded-md border bg-muted/20 p-3 leading-6 whitespace-pre-wrap">{viewDoc.notes || "—"}</div>
                </div>
                <div className="space-y-2">
                  <p className="text-muted-foreground">Preview (mock)</p>
                  <div className="rounded-md border bg-muted/30 p-4 text-muted-foreground">
                    No file storage connected. This is a placeholder preview for <span className="font-medium text-foreground">{viewDoc.name}</span>.
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 border-t pt-4">
                  <Button variant="outline" onClick={() => doDownload(viewDoc)}><Download className="size-4" />Download (mock)</Button>
                  {statusOf(viewDoc) !== "Archived" && <Button variant="secondary" onClick={() => { doArchive(viewDoc); setViewDoc((p) => (p ? { ...p, status: "Archived" } : p)) }}><Archive className="size-4" />Archive</Button>}
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => { if (!o) setDeleteId(null) }}
        title="Delete document?"
        description={deleteTarget ? `This will permanently remove "${deleteTarget.name}". Only archived documents can be deleted.` : "Delete this document?"}
        confirmLabel="Delete"
        onConfirm={doDelete}
      />
    </div>
  )
}