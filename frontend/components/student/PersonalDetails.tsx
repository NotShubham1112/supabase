"use client"

import * as React from "react"
import { IdCard, UserCircle2 } from "lucide-react"
import { DetailCard } from "./DetailCard"
import type { StudentData } from "./types"

type Props = { student: StudentData }

function formatDate(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })
}

export function PersonalDetails({ student }: Props) {
  const { admission, personal } = student
  return (
    <div className="flex flex-col gap-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-semibold tracking-tight">Personal Information</h2>
        <p className="text-sm text-muted-foreground">
          Admission and personal details as recorded in the admission form.
        </p>
      </div>

      <DetailCard
        title="Admission Details"
        description="Program and admission record."
        icon={IdCard}
        columns={2}
        items={[
          { label: "PRN", value: admission.prn },
          { label: "Program", value: admission.program },
          { label: "Academic Year", value: admission.academicYear },
          { label: "Current Year", value: admission.currentYear },
          { label: "Admission Type", value: admission.admissionType },
          { label: "TFWS", value: admission.tfws },
          { label: "EWS", value: admission.ews },
          { label: "Form Checked By", value: admission.formCheckedBy },
        ]}
      />

      <DetailCard
        title="Personal Details"
        description="Identity and contact information."
        icon={UserCircle2}
        columns={3}
        items={[
          { label: "First Name", value: personal.firstName },
          { label: "Middle Name", value: personal.middleName },
          { label: "Last Name", value: personal.lastName },
          { label: "Full Name", value: personal.fullName, fullWidth: true },
          { label: "Name as per SSC Marksheet", value: personal.nameAsPerSscMarksheet, fullWidth: true },
          { label: "Name as per Aadhaar", value: personal.nameAsPerAadhaar, fullWidth: true },
          { label: "Gender", value: personal.gender },
          { label: "Date of Birth", value: formatDate(personal.dateOfBirth) },
          { label: "Birth Place", value: personal.birthPlace },
          { label: "Mother Tongue", value: personal.motherTongue },
          { label: "Nationality", value: personal.nationality },
          { label: "Religion", value: personal.religion },
          { label: "Caste", value: personal.caste },
          { label: "Caste Category", value: personal.casteCategory },
          { label: "Sub Caste", value: personal.subCaste },
          { label: "Admission Category", value: personal.admissionCategory },
          { label: "Domicile State", value: personal.domicileState },
          { label: "Blood Group", value: personal.bloodGroup },
          { label: "Aadhaar Number", value: personal.aadhaarNumber },
          { label: "PAN Number", value: personal.panNumber },
          { label: "Mobile Number", value: personal.mobileNumber },
          { label: "Official Email", value: personal.officialEmail },
          { label: "Primary Email", value: personal.primaryEmail },
        ]}
      />
    </div>
  )
}
