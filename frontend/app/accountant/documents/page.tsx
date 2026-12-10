"use client"
import * as React from "react"
import { toast } from "sonner"
import { useData } from "@/components/erp/data-context"
import { PageHeader, SearchInput } from "@/components/erp/page-header"
import { StatusBadge } from "@/components/erp/status-badge"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useSearchParams } from "next/navigation"
import { MoreHorizontal, Eye, Download, Upload, Trash2, CheckCircle2 } from "lucide-react"
import type { DocumentRecord } from "@/lib/mock-data"

const DOC_CATEGORIES = ["SSC Marksheet","HSC Marksheet","Leaving Certificate","Aadhaar Card","Domicile Certificate","Caste Certificate","Caste Validity Certificate","Income Certificate","Nationality Certificate","Admission Form","Fee Receipt","Other Documents"]

export default function AccountantDocumentsPage() {
  return <React.Suspense fallback={<div className="p-4 text-sm text-muted-foreground">Loading...</div>}><DocumentsPageInner /></React.Suspense>
}

function DocumentsPageInner() {
  const { documents, setDocuments, students } = useData()
  const sp = useSearchParams()
  const [q, setQ] = React.useState(sp.get("student") || "")
  const [cat, setCat] = React.useState("all")
  const [status, setStatus] = React.useState("all")
  const [open, setOpen] = React.useState(false)
  const [preview, setPreview] = React.useState<DocumentRecord | null>(null)
  const [form, setForm] = React.useState({ name: "", category: DOC_CATEGORIES[0], owner: "", associatedId: "", type: "PDF", status: "Pending Verification" as "Pending Verification"|"Verified"|"Rejected", notes: "" })
  const [file, setFile] = React.useState<File | null>(null)
  React.useEffect(()=>{ const s=sp.get("student"); if(s) setQ(s)},[sp])

  const rows = documents.filter((d) => {
    const hay = `${d.name} ${d.owner} ${d.associatedId ?? ""} ${d.category}`.toLowerCase()
    const st = d.status === "Archived" ? "Archived" : (d.status || "Pending Verification")
    return (!q || hay.includes(q.toLowerCase())) && (cat === "all" || d.category === cat) && (status === "all" || st === status)
  }).sort((a,b)=>(b.uploadedOn||"").localeCompare(a.uploadedOn||""))

  function save() {
    if (!form.name.trim() || !form.owner.trim()) { toast.error("Document name and student are required."); return }
    if (file) {
      const allowed = ["application/pdf","image/jpeg","image/png"]
      if (!allowed.includes(file.type)) { toast.error("Allowed formats: PDF, JPG, JPEG, PNG."); return }
      if (file.size > 5 * 1024 * 1024) { toast.error("File size must be under 5 MB."); return }
    }
    const rec: DocumentRecord = { id: `doc-${Math.random().toString(36).slice(2,9)}`, name: form.name.trim(), category: form.category as any, type: form.type, owner: form.owner.trim(), uploadedBy: "Accountant", uploadedOn: new Date().toISOString().slice(0,10), size: file ? `${Math.max(1,Math.round(file.size/1024))} KB` : "—", status: form.status as any, associatedType: "Student", associatedId: form.associatedId || undefined, notes: form.notes || undefined }
    setDocuments((p) => [rec, ...p]); setOpen(false); setFile(null); setForm({ name:"", category:DOC_CATEGORIES[0], owner:"", associatedId:"", type:"PDF", status:"Pending Verification", notes:"" }); toast.success("Document saved.")
  }
  function setDocStatus(id: string, status: DocumentRecord["status"]) { setDocuments((p)=>p.map((d)=>d.id===id?{...d,status}:d)); toast.success("Document status updated.") }
  function remove(id: string) { setDocuments((p)=>p.filter((d)=>d.id!==id)); toast.success("Document deleted.") }
  function download(d: DocumentRecord) { const blob = new Blob([`Document: ${d.name}\nStudent: ${d.owner}\nCategory: ${d.category}\nStatus: ${d.status||"Active"}`], {type:"text/plain"}); const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=`${d.name.replace(/\.[^.]+$/,"")}.txt`; a.click(); URL.revokeObjectURL(a.href); }

  return (
    <div className="space-y-6">
      <PageHeader title="Student Documents" description="Upload, verify, and manage student documents." actionLabel="Upload Document" onAction={() => setOpen(true)} />
      <Card><CardContent className="space-y-4 pt-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <SearchInput value={q} onChange={setQ} placeholder="Search student / document..." />
          <Select value={cat} onValueChange={(v)=>setCat(v??"all")}><SelectTrigger className="w-full md:w-[240px]"><SelectValue placeholder="Category" /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="all">All Categories</SelectItem>{DOC_CATEGORIES.map((c)=><SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectGroup></SelectContent></Select>
          <Select value={status} onValueChange={(v)=>setStatus(v??"all")}><SelectTrigger className="w-full md:w-[200px]"><SelectValue placeholder="Status" /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="all">All Statuses</SelectItem><SelectItem value="Pending Verification">Pending Verification</SelectItem><SelectItem value="Verified">Verified</SelectItem><SelectItem value="Rejected">Rejected</SelectItem><SelectItem value="Archived">Archived</SelectItem></SelectGroup></SelectContent></Select>
          <div className="md:ml-auto text-sm text-muted-foreground">{rows.length} record(s)</div>
        </div>
        <div className="overflow-hidden rounded-lg border"><Table><TableHeader className="bg-muted"><TableRow><TableHead>Document</TableHead><TableHead>Student</TableHead><TableHead className="hidden md:table-cell">Category</TableHead><TableHead className="hidden md:table-cell">Uploaded</TableHead><TableHead>Status</TableHead><TableHead className="w-12 text-right">Actions</TableHead></TableRow></TableHeader>
          <TableBody>{rows.length===0 ? <TableRow><TableCell colSpan={6} className="h-24 text-center text-muted-foreground">No documents found.</TableCell></TableRow> : rows.map((d)=>(
            <TableRow key={d.id}>
              <TableCell><div className="font-medium">{d.name}</div><div className="text-xs text-muted-foreground">{d.type} · {d.size}</div></TableCell>
              <TableCell>{d.owner}<div className="text-xs text-muted-foreground">{d.associatedId || ""}</div></TableCell>
              <TableCell className="hidden md:table-cell">{d.category}</TableCell>
              <TableCell className="hidden md:table-cell">{d.uploadedOn}</TableCell>
              <TableCell><StatusBadge status={(d.status as string) || "Active"} /></TableCell>
              <TableCell className="text-right">
                <DropdownMenu><DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="size-8" aria-label="Actions" />}><MoreHorizontal className="size-4" /></DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={()=>setPreview(d)}><Eye className="size-4" />Preview</DropdownMenuItem>
                    <DropdownMenuItem onClick={()=>download(d)}><Download className="size-4" />Download</DropdownMenuItem>
                    <DropdownMenuItem onClick={()=>setDocStatus(d.id, "Verified" as any)}><CheckCircle2 className="size-4" />Mark Verified</DropdownMenuItem>
                    <DropdownMenuItem onClick={()=>setDocStatus(d.id, "Rejected" as any)}>Mark Rejected</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="destructive" onClick={()=>remove(d.id)}><Trash2 className="size-4" />Delete</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}</TableBody></Table></div>
      </CardContent></Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-xl"><DialogHeader><DialogTitle>Upload Document</DialogTitle><DialogDescription>Add a student document record (mock storage).</DialogDescription></DialogHeader>
          <div className="grid gap-4 py-2 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2"><Label>Document name *</Label><Input value={form.name} onChange={(e)=>setForm(p=>({...p,name:e.target.value}))} /></div>
            <div className="space-y-2"><Label>Category</Label><Select value={form.category} onValueChange={(v)=>setForm(p=>({...p,category:v||p.category}))}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectGroup>{DOC_CATEGORIES.map((c)=><SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectGroup></SelectContent></Select></div>
            <div className="space-y-2"><Label>Status</Label><Select value={form.status} onValueChange={(v)=>setForm(p=>({...p,status:(v as any)||p.status}))}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="Pending Verification">Pending Verification</SelectItem><SelectItem value="Verified">Verified</SelectItem><SelectItem value="Rejected">Rejected</SelectItem></SelectGroup></SelectContent></Select></div>
            <div className="space-y-2"><Label>Student (owner) *</Label><Select value={form.owner || "__none__"} onValueChange={(v)=>{ const name=v==="__none__" ? "" : (v ?? ""); const st=students.find(s=>`${s.firstName} ${s.lastName}`===name); setForm(p=>({...p,owner:name, associatedId:st?.studentId||p.associatedId})) }}><SelectTrigger className="w-full"><SelectValue placeholder="Select student" /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="__none__">Select student</SelectItem>{students.map(s=>{const n=`${s.firstName} ${s.lastName}`; return <SelectItem key={s.id} value={n}>{n} ({s.studentId})</SelectItem>})}</SelectGroup></SelectContent></Select></div>
            <div className="space-y-2"><Label>PRN / Student ID</Label><Input value={form.associatedId} onChange={(e)=>setForm(p=>({...p,associatedId:e.target.value}))} /></div>
            <div className="space-y-2 sm:col-span-2"><Label>File (PDF/JPG/PNG, max 5MB)</Label><Input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e)=>setFile(e.target.files?.[0]||null)} /></div>
            <div className="space-y-2 sm:col-span-2"><Label>Notes</Label><Input value={form.notes} onChange={(e)=>setForm(p=>({...p,notes:e.target.value}))} /></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={()=>setOpen(false)}>Cancel</Button><Button onClick={save}><Upload className="size-4" />Save Document</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!preview} onOpenChange={(o)=>{ if(!o) setPreview(null) }}>
        <DialogContent><DialogHeader><DialogTitle>{preview?.name}</DialogTitle><DialogDescription>{preview?.category} · {preview?.owner}</DialogDescription></DialogHeader>
          <div className="rounded-md border bg-muted/30 p-6 text-sm text-muted-foreground">No file storage connected. Preview placeholder for <span className="font-medium text-foreground">{preview?.name}</span>.</div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

