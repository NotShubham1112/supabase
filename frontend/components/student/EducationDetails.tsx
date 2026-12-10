"use client"

import * as React from "react"
import { BookMarked, GraduationCap, School } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { DetailCard } from "./DetailCard"
import type { StudentData } from "./types"

type Props = { student: StudentData }

export function EducationDetails({ student }: Props) {
  const { ssc, hsc } = student.education
  return (
    <div className="flex flex-col gap-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-semibold tracking-tight">Education Details</h2>
        <p className="text-sm text-muted-foreground">
          Academic records captured during admission (SSC and HSC).
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <DetailCard
          title="SSC (10th)"
          description="Secondary School Certificate details."
          icon={School}
          columns={2}
          action={<Badge variant="secondary">{ssc.percentage}%</Badge>}
          items={[
            { label: "Examination Seat Number", value: ssc.examinationSeatNumber },
            { label: "Year of Passing", value: ssc.yearOfPassing },
            { label: "Board", value: ssc.board, fullWidth: true },
            { label: "Total Marks", value: String(ssc.totalMarks) },
            { label: "Marks Obtained", value: String(ssc.marksObtained) },
            { label: "Percentage", value: `${ssc.percentage}%` },
          ]}
        />

        <DetailCard
          title="HSC (12th)"
          description="Higher Secondary Certificate details."
          icon={GraduationCap}
          columns={2}
          action={<Badge variant="secondary">{hsc.percentage}%</Badge>}
          items={[
            { label: "Examination Seat Number", value: hsc.examinationSeatNumber },
            { label: "Year of Passing", value: hsc.yearOfPassing },
            { label: "Board", value: hsc.board, fullWidth: true },
            { label: "Total Marks", value: String(hsc.totalMarks) },
            { label: "Marks Obtained", value: String(hsc.marksObtained) },
            { label: "Percentage", value: `${hsc.percentage}%` },
          ]}
        />
      </div>

      <Card className="py-0">
        <CardHeader className="border-b bg-muted/20 px-5 py-4">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
              <BookMarked className="size-4" />
            </div>
            <div className="space-y-1">
              <CardTitle className="text-base">HSC Subject Marks (PCM Group)</CardTitle>
              <CardDescription>Subject-wise marks as per admission form.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-5 py-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border p-4">
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Physics</p>
              <p className="mt-1 text-2xl font-semibold">{hsc.physics}</p>
            </div>
            <div className="rounded-lg border p-4">
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Chemistry / Bio / IT / Voc.</p>
              <p className="mt-1 text-2xl font-semibold">{hsc.chemistryBiologyItVocational}</p>
            </div>
            <div className="rounded-lg border p-4">
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Mathematics</p>
              <p className="mt-1 text-2xl font-semibold">{hsc.mathematics}</p>
            </div>
            <div className="rounded-lg border bg-muted/20 p-4">
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">PCM Total</p>
              <p className="mt-1 text-2xl font-semibold">{hsc.pcmTotal}</p>
            </div>
          </div>
          <Separator className="my-4" />
          <p className="text-xs text-muted-foreground">
            Marks shown are read-only admission record values for display purposes.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
