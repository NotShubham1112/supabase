"use client"

import * as React from "react"
import { UserRound, Users } from "lucide-react"
import { DetailCard } from "./DetailCard"
import type { StudentData } from "./types"

type Props = { student: StudentData }

export function FamilyDetails({ student }: Props) {
  const { father, mother } = student.family
  return (
    <div className="flex flex-col gap-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-semibold tracking-tight">Family Information</h2>
        <p className="text-sm text-muted-foreground">
          Parent/guardian contact and occupation details from the admission record.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <DetailCard
          title="Father's Information"
          description="Father / guardian details."
          icon={UserRound}
          columns={1}
          items={[
            { label: "Full Name", value: father.fullName },
            { label: "Email ID", value: father.emailId },
            { label: "Mobile Number", value: father.mobileNumber },
            { label: "Occupation", value: father.occupation },
            { label: "Name of Organization", value: father.organizationName },
            { label: "Office Address", value: father.officeAddress },
          ]}
        />

        <DetailCard
          title="Mother's Information"
          description="Mother / guardian details."
          icon={Users}
          columns={1}
          items={[
            { label: "Full Name", value: mother.fullName },
            { label: "Email ID", value: mother.emailId },
            { label: "Mobile Number", value: mother.mobileNumber },
          ]}
        />
      </div>
    </div>
  )
}
