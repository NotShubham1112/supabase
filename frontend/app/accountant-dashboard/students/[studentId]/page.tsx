"use client"
import * as React from "react"
import Link from "next/link"
import { useParams, useSearchParams } from "next/navigation"
import { toast } from "sonner"
import { useData } from "@/components/erp/data-context"
import { useAccountantStore } from "@/lib/accountant/store"
import { ACCOUNTANT_DEPARTMENTS, formatINR, mask, feeStatus as calcStatus } from "@/lib/accountant/utils"
import { StatusBadge } from "@/components/erp/status-badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ArrowLeft, Pencil } from "lucide-react"
import type { Student } from "@/lib/mock-data"

export default function AccountantStudentDetail() {
  return <React.Suspense fallback={<div className="p-4 text-sm text-muted-foreground">Loading...</div>}><StudentDetailInner /></React.Suspense>
}

function StudentDetailInner() {
  const params = useParams<{ studentId: string }>()
  const studentId = params.studentId
  const sp = useSearchParams()
  const { students, setStudents, documents } = useData()
  const { rows, payments } = useAccountantStore()
  const student = students.find((s) => s.id === studentId)
  const ledger = rows.find((r) => r.studentId === student?.studentId)
  const [tab, setTab] = React.useState(sp.get("tab") || "personal")
  const [edit, setEdit] = React.useState<string | null>(sp.get("edit") ? "personal" : null)
  const [form, setForm] = React.useState<Student | null>(() => (student ? { ...student } : null))
  const prevStudentId = React.useRef(student?.id)
  if (prevStudentId.current !== student?.id) {
    prevStudentId.current = student?.id
    if (form?.id !== student?.id) setForm(student ? { ...student } : null)
  }

  if (!student || !form) return <div className="space-y-4"><Button variant="outline" nativeButton={false} render={<Link href="/accountant-dashboard/students" />}><ArrowLeft className="size-4" />Back</Button><Card><CardContent className="py-10 text-center text-muted-foreground">Student not found.</CardContent></Card></div>
  const studentDocs = documents.filter((d) => d.owner === `${student.firstName} ${student.lastName}` || d.associatedId === student.studentId || d.owner === student.studentId)
  const studentPayments = payments.filter((p) => p.studentId === student.studentId)

  function save(section: string) {
    if (!form) return
    if (!form.firstName.trim() || !form.lastName.trim()) { toast.error("First and last name are required."); return }
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) { toast.error("Invalid email."); return }
    if (form.phone && !/^[0-9+\-\s]{8,15}$/.test(form.phone)) { toast.error("Invalid mobile number."); return }
    setStudents((prev) => prev.map((s) => s.id === form.id ? { ...s, ...form } : s))
    setEdit(null); toast.success(`${section} updated.`)
  }
  const set = <K extends keyof Student>(k: K, v: Student[K]) => setForm((p) => p ? ({ ...p, [k]: v }) : p)
  const setNested = <K extends "permanentAddress" | "currentAddress" | "emergencyContact" | "localGuardian" | "ssc" | "hsc">(k: K, key: string, v: string) => setForm((p) => p ? ({ ...p, [k]: { ...((p[k] as Record<string, string> | undefined) ?? {}), [key]: v } }) : p)

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <Button variant="ghost" size="sm" className="-ml-2 w-fit" nativeButton={false} render={<Link href="/accountant-dashboard/students" />}><ArrowLeft className="size-4" />Back to Students</Button>
          <h1 className="text-2xl font-semibold tracking-tight">{student.firstName} {student.lastName}</h1>
          <p className="text-sm text-muted-foreground">{student.prn || student.studentId} · {student.department} · {student.academicYear}</p>
        </div>
        <div className="flex gap-2"><StatusBadge status={calcStatus(ledger?.totalFee ?? 0, ledger?.paid ?? 0)} /></div>
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v)}>
        <TabsList className="flex flex-wrap h-auto">
          <TabsTrigger value="personal">Personal</TabsTrigger>
          <TabsTrigger value="admission">Admission</TabsTrigger>
          <TabsTrigger value="address">Address</TabsTrigger>
          <TabsTrigger value="parent">Parent/Guardian</TabsTrigger>
          <TabsTrigger value="education">Education</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="fees">Fees</TabsTrigger>
        </TabsList>

        <TabsContent value="personal" className="space-y-4 pt-4">
          <Section title="Personal Details" onEdit={() => setEdit("personal")}>
            <Grid>
              <Item label="Full Name" value={`${student.firstName} ${student.middleName ?? ""} ${student.lastName}`.trim()} />
              <Item label="Name as per SSC" value={student.nameAsPerSsc} />
              <Item label="Name as per Aadhaar" value={student.nameAsPerAadhaar} />
              <Item label="Gender" value={student.gender} />
              <Item label="Date of Birth" value={student.dateOfBirth} />
              <Item label="Nationality" value={student.nationality} />
              <Item label="Birthplace" value={student.birthplace} />
              <Item label="Mother Tongue" value={student.motherTongue} />
              <Item label="Religion" value={student.religion} />
              <Item label="Caste Category" value={student.casteCategory} />
              <Item label="Sub-caste" value={student.subCaste} />
              <Item label="Admission Category" value={student.admissionCategory} />
              <Item label="Domicile State" value={student.domicileState} />
              <Item label="Aadhaar Number" value={mask(student.aadhaarNumber)} />
              <Item label="PAN Number" value={mask(student.panNumber, 3)} />
              <Item label="Blood Group" value={student.bloodGroup} />
              <Item label="Mobile Number" value={student.phone} />
              <Item label="Official Email" value={student.officialEmail} />
              <Item label="Primary Email" value={student.email} />
            </Grid>
          </Section>
        </TabsContent>

        <TabsContent value="admission" className="space-y-4 pt-4">
          <Section title="Admission Details" onEdit={() => setEdit("admission")}>
            <Grid>
              <Item label="PRN Number" value={student.prn} />
              <Item label="Academic Year" value={student.academicYear} />
              <Item label="Program" value={student.course} />
              <Item label="Department" value={student.department === "AI Engineering" ? "AI and ML Engineering" : student.department} />
              <Item label="Semester" value={String(student.semester)} />
              <Item label="Admission Type" value={student.admissionType} />
              <Item label="TFWS" value={student.tfws ? "Yes" : "No"} />
              <Item label="EWS" value={student.ews ? "Yes" : "No"} />
            </Grid>
          </Section>
        </TabsContent>

        <TabsContent value="address" className="space-y-4 pt-4">
          <Section title="Address Details" onEdit={() => setEdit("address")}>
            <div className="grid gap-4 md:grid-cols-2">
              <div><h4 className="mb-2 text-sm font-medium">Permanent Address</h4><Grid cols={1}><Item label="Village/Landmark" value={student.permanentAddress?.village} /><Item label="Taluka" value={student.permanentAddress?.taluka} /><Item label="City" value={student.permanentAddress?.city} /><Item label="District" value={student.permanentAddress?.district} /><Item label="State" value={student.permanentAddress?.state} /><Item label="PIN" value={student.permanentAddress?.pin} /></Grid></div>
              <div><h4 className="mb-2 text-sm font-medium">Current Address</h4><Grid cols={1}><Item label="Village/Landmark" value={student.currentAddress?.village} /><Item label="Taluka" value={student.currentAddress?.taluka} /><Item label="City" value={student.currentAddress?.city} /><Item label="District" value={student.currentAddress?.district} /><Item label="State" value={student.currentAddress?.state} /><Item label="PIN" value={student.currentAddress?.pin} /></Grid></div>
            </div>
          </Section>
          <Section title="Emergency / Local Guardian" onEdit={() => setEdit("emergency")}>
            <div className="grid gap-4 md:grid-cols-2">
              <Grid cols={1}><Item label="Emergency Name" value={student.emergencyContact?.name} /><Item label="Emergency Address" value={student.emergencyContact?.address} /><Item label="Emergency Mobile" value={student.emergencyContact?.mobile} /></Grid>
              <Grid cols={1}><Item label="Local Guardian Name" value={student.localGuardian?.name} /><Item label="Local Guardian Address" value={student.localGuardian?.address} /><Item label="Local Guardian Mobile" value={student.localGuardian?.mobile} /></Grid>
            </div>
          </Section>
        </TabsContent>

        <TabsContent value="parent" className="space-y-4 pt-4">
          <Section title="Parent / Guardian Details" onEdit={() => setEdit("parent")}>
            <Grid>
              <Item label="Father's Full Name" value={student.fatherName || (student.guardianRelationship?.toLowerCase()==="father" ? student.guardianName : "")} />
              <Item label="Mother's Full Name" value={student.motherName} />
              <Item label="Parent Occupation" value={student.parentOccupation} />
              <Item label="Organization Name" value={student.organizationName} />
              <Item label="Office Address" value={student.officeAddress} />
              <Item label="Parent Mobile" value={student.parentMobile || student.guardianPhone} />
              <Item label="Parent Email" value={student.parentEmail || student.guardianEmail} />
            </Grid>
          </Section>
        </TabsContent>

        <TabsContent value="education" className="space-y-4 pt-4">
          <Section title="SSC Education Details" onEdit={() => setEdit("ssc")}>
            <Grid><Item label="Exam Seat Number" value={student.ssc?.seatNo} /><Item label="Board" value={student.ssc?.board} /><Item label="Year of Passing" value={student.ssc?.year} /><Item label="Total Marks" value={student.ssc?.total} /><Item label="Marks Obtained" value={student.ssc?.obtained} /><Item label="Percentage" value={student.ssc?.percentage} /></Grid>
          </Section>
          <Section title="HSC / 12th Education Details" onEdit={() => setEdit("hsc")}>
            <Grid><Item label="Exam Seat Number" value={student.hsc?.seatNo} /><Item label="Board" value={student.hsc?.board} /><Item label="Year of Passing" value={student.hsc?.year} /><Item label="Total Marks" value={student.hsc?.total} /><Item label="Marks Obtained" value={student.hsc?.obtained} /><Item label="Percentage" value={student.hsc?.percentage} /><Item label="Physics" value={student.hsc?.physics} /><Item label="Chemistry/Bio/IT/Voc" value={student.hsc?.chemBioIt} /><Item label="Mathematics" value={student.hsc?.maths} /><Item label="PCM Total" value={student.hsc?.pcmTotal} /></Grid>
          </Section>
        </TabsContent>

        <TabsContent value="documents" className="space-y-4 pt-4">
          <Card><CardHeader><CardTitle className="text-base">Student Documents</CardTitle></CardHeader><CardContent>
            <div className="overflow-hidden rounded-lg border"><Table><TableHeader className="bg-muted"><TableRow><TableHead>Document</TableHead><TableHead>Category</TableHead><TableHead>Uploaded</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
              <TableBody>{studentDocs.length === 0 ? <TableRow><TableCell colSpan={4} className="h-20 text-center text-muted-foreground">No documents found for this student.</TableCell></TableRow> : studentDocs.map((d) => <TableRow key={d.id}><TableCell className="font-medium">{d.name}</TableCell><TableCell>{d.category}</TableCell><TableCell>{d.uploadedOn}</TableCell><TableCell><StatusBadge status={d.status || "Active"} /></TableCell></TableRow>)}</TableBody>
            </Table></div>
            <div className="mt-4"><Button variant="outline" nativeButton={false} render={<Link href={`/accountant-dashboard/documents?student=${student.studentId}`} />}>Manage Documents</Button></div>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="fees" className="space-y-4 pt-4">
          <Card><CardHeader><CardTitle className="text-base">Fee Summary</CardTitle></CardHeader><CardContent className="grid gap-3 sm:grid-cols-4">
            <Item label="Total Fee Demand" value={formatINR(ledger?.totalFee ?? 0)} /><Item label="Amount Paid" value={formatINR(ledger?.paid ?? 0)} /><Item label="Pending Amount" value={formatINR(ledger?.balance ?? 0)} /><Item label="Status" value={calcStatus(ledger?.totalFee ?? 0, ledger?.paid ?? 0)} />
          </CardContent></Card>
          <Card><CardHeader><CardTitle className="text-base">Payment History</CardTitle></CardHeader><CardContent>
            <div className="overflow-hidden rounded-lg border"><Table><TableHeader className="bg-muted"><TableRow><TableHead>Receipt</TableHead><TableHead>Date</TableHead><TableHead>Amount</TableHead><TableHead>Mode</TableHead><TableHead>Reference</TableHead></TableRow></TableHeader>
              <TableBody>{studentPayments.length === 0 ? <TableRow><TableCell colSpan={5} className="h-20 text-center text-muted-foreground">No payments.</TableCell></TableRow> : studentPayments.map((p) => <TableRow key={p.id}><TableCell className="font-mono text-xs">{p.receiptNo}</TableCell><TableCell>{p.paymentDate}</TableCell><TableCell>{formatINR(p.amount)}</TableCell><TableCell>{p.method}</TableCell><TableCell>{p.transactionId}</TableCell></TableRow>)}</TableBody>
            </Table></div>
          </CardContent></Card>
        </TabsContent>
      </Tabs>

      <Dialog open={!!edit} onOpenChange={(o) => { if (!o) setEdit(null) }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader><DialogTitle>Edit {edit} details</DialogTitle><DialogDescription>Update student record. Changes are saved to shared ERP state.</DialogDescription></DialogHeader>
          <div className="grid gap-4 py-2 sm:grid-cols-2">
            {edit === "personal" && <>
              <Field label="First Name" value={form.firstName} onChange={(v)=>set("firstName",v)} /><Field label="Middle Name" value={form.middleName||""} onChange={(v)=>set("middleName",v)} /><Field label="Last Name" value={form.lastName} onChange={(v)=>set("lastName",v)} />
              <Field label="Name as per SSC" value={form.nameAsPerSsc||""} onChange={(v)=>set("nameAsPerSsc",v)} /><Field label="Name as per Aadhaar" value={form.nameAsPerAadhaar||""} onChange={(v)=>set("nameAsPerAadhaar",v)} />
              <div className="space-y-2"><Label>Gender</Label><Select value={form.gender} onValueChange={(v)=>set("gender",(v as Student["gender"]) || form.gender)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="Male">Male</SelectItem><SelectItem value="Female">Female</SelectItem><SelectItem value="Other">Other</SelectItem></SelectGroup></SelectContent></Select></div>
              <Field label="Date of Birth" type="date" value={form.dateOfBirth} onChange={(v)=>set("dateOfBirth",v)} /><Field label="Nationality" value={form.nationality||""} onChange={(v)=>set("nationality",v)} />
              <Field label="Birthplace" value={form.birthplace||""} onChange={(v)=>set("birthplace",v)} /><Field label="Mother Tongue" value={form.motherTongue||""} onChange={(v)=>set("motherTongue",v)} />
              <Field label="Religion" value={form.religion||""} onChange={(v)=>set("religion",v)} /><Field label="Caste Category" value={form.casteCategory||""} onChange={(v)=>set("casteCategory",v)} />
              <Field label="Sub-caste" value={form.subCaste||""} onChange={(v)=>set("subCaste",v)} /><Field label="Admission Category" value={form.admissionCategory||""} onChange={(v)=>set("admissionCategory",v)} />
              <Field label="Domicile State" value={form.domicileState||""} onChange={(v)=>set("domicileState",v)} /><Field label="Aadhaar Number" value={form.aadhaarNumber||""} onChange={(v)=>set("aadhaarNumber",v)} />
              <Field label="PAN Number" value={form.panNumber||""} onChange={(v)=>set("panNumber",v)} /><Field label="Blood Group" value={form.bloodGroup||""} onChange={(v)=>set("bloodGroup",v)} />
              <Field label="Mobile Number" value={form.phone} onChange={(v)=>set("phone",v)} /><Field label="Official Email" value={form.officialEmail||""} onChange={(v)=>set("officialEmail",v)} /><Field label="Primary Email" value={form.email} onChange={(v)=>set("email",v)} />
            </>}
            {edit === "admission" && <>
              <Field label="PRN Number" value={form.prn||""} onChange={(v)=>set("prn",v)} /><Field label="Academic Year" value={form.academicYear} onChange={(v)=>set("academicYear",v)} />
              <Field label="Program/Course" value={form.course} onChange={(v)=>set("course",v)} />
              <div className="space-y-2"><Label>Department</Label><Select value={form.department==="AI Engineering"?"AI and ML Engineering":form.department} onValueChange={(v)=>{ if(v) set("department",v) }}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectGroup>{ACCOUNTANT_DEPARTMENTS.map((d)=><SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectGroup></SelectContent></Select></div>
              <Field label="Semester" type="number" value={String(form.semester)} onChange={(v)=>set("semester",Number(v))} />
              <div className="space-y-2"><Label>Admission Type</Label><Select value={form.admissionType||"CAP"} onValueChange={(v)=>{ if(v==="CAP"||v==="Institute") set("admissionType",v) }}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="CAP">CAP</SelectItem><SelectItem value="Institute">Institute</SelectItem></SelectGroup></SelectContent></Select></div>
              <div className="space-y-2"><Label>TFWS</Label><Select value={form.tfws?"Yes":"No"} onValueChange={(v)=>set("tfws",v==="Yes")}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="No">No</SelectItem><SelectItem value="Yes">Yes</SelectItem></SelectGroup></SelectContent></Select></div>
              <div className="space-y-2"><Label>EWS</Label><Select value={form.ews?"Yes":"No"} onValueChange={(v)=>set("ews",v==="Yes")}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="No">No</SelectItem><SelectItem value="Yes">Yes</SelectItem></SelectGroup></SelectContent></Select></div>
            </>}
            {edit === "address" && <>
              {["village","taluka","city","district","state","pin"].map((k)=> <Field key={"p"+k} label={`Permanent ${k}`} value={((form.permanentAddress as Record<string,string> | undefined)?.[k])||""} onChange={(v)=>setNested("permanentAddress",k,v)} />)}
              {["village","taluka","city","district","state","pin"].map((k)=> <Field key={"c"+k} label={`Current ${k}`} value={((form.currentAddress as Record<string,string> | undefined)?.[k])||""} onChange={(v)=>setNested("currentAddress",k,v)} />)}
            </>}
            {edit === "emergency" && <>
              <Field label="Emergency Name" value={form.emergencyContact?.name||""} onChange={(v)=>setNested("emergencyContact","name",v)} />
              <Field label="Emergency Mobile" value={form.emergencyContact?.mobile||""} onChange={(v)=>setNested("emergencyContact","mobile",v)} />
              <Field label="Emergency Address" value={form.emergencyContact?.address||""} onChange={(v)=>setNested("emergencyContact","address",v)} />
              <Field label="Local Guardian Name" value={form.localGuardian?.name||""} onChange={(v)=>setNested("localGuardian","name",v)} />
              <Field label="Local Guardian Mobile" value={form.localGuardian?.mobile||""} onChange={(v)=>setNested("localGuardian","mobile",v)} />
              <Field label="Local Guardian Address" value={form.localGuardian?.address||""} onChange={(v)=>setNested("localGuardian","address",v)} />
            </>}
            {edit === "parent" && <>
              <Field label="Father's Full Name" value={form.fatherName||""} onChange={(v)=>set("fatherName",v)} /><Field label="Mother's Full Name" value={form.motherName||""} onChange={(v)=>set("motherName",v)} />
              <Field label="Parent Occupation" value={form.parentOccupation||""} onChange={(v)=>set("parentOccupation",v)} /><Field label="Organization Name" value={form.organizationName||""} onChange={(v)=>set("organizationName",v)} />
              <Field label="Office Address" value={form.officeAddress||""} onChange={(v)=>set("officeAddress",v)} /><Field label="Parent Mobile" value={form.parentMobile||form.guardianPhone||""} onChange={(v)=>{set("parentMobile",v); set("guardianPhone",v)}} />
              <Field label="Parent Email" value={form.parentEmail||form.guardianEmail||""} onChange={(v)=>{set("parentEmail",v); set("guardianEmail",v)}} />
            </>}
            {edit === "ssc" && ["seatNo","board","year","total","obtained","percentage"].map((k)=><Field key={k} label={`SSC ${k}`} value={((form.ssc as Record<string,string> | undefined)?.[k])||""} onChange={(v)=>setNested("ssc",k,v)} />)}
            {edit === "hsc" && ["seatNo","board","year","total","obtained","percentage","physics","chemBioIt","maths","pcmTotal"].map((k)=><Field key={k} label={`HSC ${k}`} value={((form.hsc as Record<string,string> | undefined)?.[k])||""} onChange={(v)=>setNested("hsc",k,v)} />)}
          </div>
          <DialogFooter><Button variant="outline" onClick={()=>setEdit(null)}>Cancel</Button><Button onClick={()=>save(edit||"Section")}>Save Changes</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function Section({ title, onEdit, children }: { title: string; onEdit: () => void; children: React.ReactNode }) {
  return <Card><CardHeader className="flex flex-row items-center justify-between space-y-0"><CardTitle className="text-base">{title}</CardTitle><Button variant="outline" size="sm" onClick={onEdit}><Pencil className="size-4" />Edit</Button></CardHeader><CardContent>{children}</CardContent></Card>
}
function Grid({ children, cols=3 }: { children: React.ReactNode; cols?: 1|2|3 }) { return <div className={`grid gap-4 sm:grid-cols-2 ${cols===3?"lg:grid-cols-3":cols===2?"lg:grid-cols-2":""}`}>{children}</div> }
function Item({ label, value }: { label: string; value?: string }) { return <div><p className="text-xs text-muted-foreground">{label}</p><p className="text-sm font-medium break-words">{value || "—"}</p></div> }
function Field({ label, value, onChange, type="text" }: { label: string; value: string; onChange: (v: string) => void; type?: string }) { return <div className="space-y-2"><Label>{label}</Label><Input type={type} value={value} onChange={(e)=>onChange(e.target.value)} /></div> }

