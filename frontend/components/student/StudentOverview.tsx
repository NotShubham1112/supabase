"use client"

import {
  ArrowRight,
  BookOpen,
  FileText,
  Mail,
  Phone,
  User,
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import type { StudentData, StudentSection, DocumentState } from "./types"

type StudentOverviewProps = {
  student: StudentData
  documentStates: Record<string, DocumentState>
  onNavigate: (section: StudentSection) => void
}

function computeProfileCompletion(student: StudentData, documentStates: Record<string, DocumentState>) {
  const checks = [
    student.personal.fullName,
    student.personal.dateOfBirth,
    student.personal.mobileNumber,
    student.personal.primaryEmail,
    student.personal.aadhaarNumber,
    student.personal.bloodGroup,
    student.family.father.fullName,
    student.family.mother.fullName,
    student.permanentAddress.pinCode,
    student.currentAddress.pinCode,
    student.emergencyContact.mobileNumber,
    student.education.ssc.percentage,
    student.education.hsc.percentage,
    student.undertaking.status === "Submitted" ? "yes" : "",
  ]
  const base = checks.filter(Boolean).length
  const requiredDocs = student.documents.filter((d) => d.required)
  const docsDone = requiredDocs.filter((d) => {
    const s = documentStates[d.id]?.status
    return s === "Selected" || s === "Ready to Submit"
  }).length
  const total = checks.length + requiredDocs.length
  const done = base + docsDone
  return Math.round((done / total) * 100)
}

export function StudentOverview({ student, documentStates, onNavigate }: StudentOverviewProps) {
  const { personal, admission, education } = student
  const completion = computeProfileCompletion(student, documentStates)
  const requiredDocs = student.documents.filter((d) => d.required)
  const docsDone = requiredDocs.filter((d) => {
    const s = documentStates[d.id]?.status
    return s === "Selected" || s === "Ready to Submit"
  }).length

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">Welcome back</p>
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {personal.firstName} {personal.lastName}
          </h2>
          <p className="text-sm text-muted-foreground">
            {admission.program}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="font-normal">{admission.currentYear}</Badge>
          <Badge variant="secondary" className="font-normal">{admission.academicYear}</Badge>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Card className="py-0">
          <CardContent className="p-6 md:p-7">
            <div className="flex flex-col gap-6">
              <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:items-center sm:text-left">
                <Avatar className="size-24 rounded-2xl border shadow-sm sm:size-28">
                  <AvatarFallback className="rounded-2xl bg-muted text-2xl font-semibold tracking-tight sm:text-3xl">
                    {personal.avatarInitials}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1 space-y-3 w-full">
                  <div className="space-y-1">
                    <p className="truncate text-xl font-semibold tracking-tight sm:text-2xl">{personal.fullName}</p>
                    <p className="text-sm text-muted-foreground">{admission.program}</p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-muted-foreground sm:justify-start">
                    <span className="inline-flex items-center gap-2">
                      <User className="size-4" />
                      <span className="font-medium text-foreground/80">{admission.prn}</span>
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <Mail className="size-4" />
                      <span className="truncate">{personal.officialEmail}</span>
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <Phone className="size-4" />
                      <span>{personal.mobileNumber}</span>
                    </span>
                  </div>
                </div>
              </div>

              <Separator />

              <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">PRN</p>
                  <p className="text-sm font-medium">{admission.prn}</p>
                </div>
                <div className="space-y-1.5">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Course / Program</p>
                  <p className="text-sm font-medium">{admission.program}</p>
                </div>
                <div className="space-y-1.5">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Academic Year</p>
                  <p className="text-sm font-medium">{admission.academicYear}</p>
                </div>
                <div className="space-y-1.5">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Current Year</p>
                  <p className="text-sm font-medium">{admission.currentYear}</p>
                </div>
                <div className="space-y-1.5">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Admission Category</p>
                  <p className="text-sm font-medium">{personal.admissionCategory}</p>
                </div>
                <div className="space-y-1.5">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Admission Type</p>
                  <p className="text-sm font-medium">{admission.admissionType}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="py-0">
          <CardContent className="flex h-full flex-col justify-between gap-6 p-6 md:p-7">
            <div className="space-y-4">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Profile completion</p>
                <div className="flex items-baseline gap-2">
                  <p className="text-4xl font-semibold tracking-tight">{completion}%</p>
                  <p className="text-sm text-muted-foreground">complete</p>
                </div>
              </div>
              <Progress value={completion} aria-label={`Profile completion ${completion}%`} className="h-2" />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4 border-b py-2 text-sm">
                <span className="text-muted-foreground">Required documents</span>
                <span className="font-medium">{docsDone}/{requiredDocs.length} ready</span>
              </div>
              <div className="flex items-center justify-between gap-4 border-b py-2 text-sm">
                <span className="text-muted-foreground">Admission type</span>
                <span className="font-medium">{admission.admissionType}</span>
              </div>
              <div className="flex items-center justify-between gap-4 border-b py-2 text-sm">
                <span className="text-muted-foreground">Undertaking</span>
                <span className="font-medium">{student.undertaking.status}</span>
              </div>
              <div className="flex items-center justify-between gap-4 py-2 text-sm">
                <span className="text-muted-foreground">Category</span>
                <span className="font-medium">{personal.admissionCategory}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <button type="button" onClick={() => onNavigate("personal")} className="text-left">
          <Card className="group h-full py-0 transition-colors hover:bg-muted/20">
            <CardContent className="flex h-full flex-col p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex size-10 items-center justify-center rounded-lg border bg-background">
                  <User className="size-4 text-muted-foreground" />
                </div>
                <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </div>
              <div className="mt-5 space-y-1.5">
                <p className="text-base font-medium">Personal Details</p>
                <p className="text-sm leading-relaxed text-muted-foreground">Admission, identity, contact, and category information.</p>
              </div>
            </CardContent>
          </Card>
        </button>

        <button type="button" onClick={() => onNavigate("education")} className="text-left">
          <Card className="group h-full py-0 transition-colors hover:bg-muted/20">
            <CardContent className="flex h-full flex-col p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex size-10 items-center justify-center rounded-lg border bg-background">
                  <BookOpen className="size-4 text-muted-foreground" />
                </div>
                <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </div>
              <div className="mt-5 space-y-1.5">
                <p className="text-base font-medium">Education</p>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  SSC {education.ssc.percentage}% Â· HSC {education.hsc.percentage}% Â· PCM {education.hsc.pcmTotal}
                </p>
              </div>
            </CardContent>
          </Card>
        </button>

        <button type="button" onClick={() => onNavigate("documents")} className="text-left">
          <Card className="group h-full py-0 transition-colors hover:bg-muted/20">
            <CardContent className="flex h-full flex-col p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex size-10 items-center justify-center rounded-lg border bg-background">
                  <FileText className="size-4 text-muted-foreground" />
                </div>
                <span className="text-xs text-muted-foreground">{docsDone}/{requiredDocs.length}</span>
              </div>
              <div className="mt-5 space-y-1.5">
                <p className="text-base font-medium">Documents</p>
                <p className="text-sm leading-relaxed text-muted-foreground">Select and review admission documents for verification.</p>
              </div>
            </CardContent>
          </Card>
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border bg-card p-5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Blood Group</p>
          <p className="mt-3 text-lg font-semibold tracking-tight">{personal.bloodGroup}</p>
        </div>
        <div className="rounded-xl border bg-card p-5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Domicile</p>
          <p className="mt-3 text-lg font-semibold tracking-tight">{personal.domicileState}</p>
        </div>
        <div className="rounded-xl border bg-card p-5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">HSC Percentage</p>
          <p className="mt-3 text-lg font-semibold tracking-tight">{education.hsc.percentage}%</p>
        </div>
        <div className="rounded-xl border bg-card p-5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Category</p>
          <p className="mt-3 text-lg font-semibold tracking-tight">{personal.casteCategory}</p>
        </div>
      </div>
    </div>
  )
}

