"use client"

import * as React from "react"
import { Home, MapPinned, PhoneCall, ShieldUser } from "lucide-react"
import { DetailCard } from "./DetailCard"
import type { StudentData } from "./types"

type Props = { student: StudentData }

export function AddressDetails({ student }: Props) {
  const { permanentAddress, currentAddress, emergencyContact, localGuardian } = student
  return (
    <div className="flex flex-col gap-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-semibold tracking-tight">Address Details</h2>
        <p className="text-sm text-muted-foreground">
          Permanent/current address and emergency contact information.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <DetailCard
          title="Permanent Address"
          description="Address as per official records."
          icon={Home}
          columns={2}
          items={[
            { label: "Village / Landmark", value: permanentAddress.villageLandmark, fullWidth: true },
            { label: "City", value: permanentAddress.city },
            { label: "Taluka", value: permanentAddress.taluka },
            { label: "District", value: permanentAddress.district },
            { label: "State", value: permanentAddress.state },
            { label: "PIN Code", value: permanentAddress.pinCode },
          ]}
        />

        <DetailCard
          title="Current Address"
          description="Present correspondence address."
          icon={MapPinned}
          columns={2}
          items={[
            { label: "Village / Landmark", value: currentAddress.villageLandmark, fullWidth: true },
            { label: "City", value: currentAddress.city },
            { label: "Taluka", value: currentAddress.taluka },
            { label: "District", value: currentAddress.district },
            { label: "State", value: currentAddress.state },
            { label: "PIN Code", value: currentAddress.pinCode },
          ]}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <DetailCard
          title="Emergency Contact"
          description="Person to contact in case of emergency."
          icon={PhoneCall}
          columns={1}
          items={[
            { label: "Name", value: emergencyContact.name },
            { label: "Address", value: emergencyContact.address },
            { label: "Mobile Number", value: emergencyContact.mobileNumber },
          ]}
        />

        <DetailCard
          title="Local Guardian"
          description="Local guardian details (if applicable)."
          icon={ShieldUser}
          columns={1}
          items={[
            { label: "Name", value: localGuardian.name },
            { label: "Address", value: localGuardian.address },
            { label: "Mobile Number", value: localGuardian.mobileNumber },
          ]}
        />
      </div>
    </div>
  )
}
