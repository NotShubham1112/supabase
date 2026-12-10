export type AccountantStudent = import("@/lib/mock-data").Student & {
  middleName?: string
  prn?: string
  nameAsPerSsc?: string
  nameAsPerAadhaar?: string
  nationality?: string
  birthplace?: string
  motherTongue?: string
  religion?: string
  casteCategory?: string
  subCaste?: string
  admissionCategory?: string
  domicileState?: string
  aadhaarNumber?: string
  panNumber?: string
  bloodGroup?: string
  officialEmail?: string
  permanentAddress?: { village?: string; taluka?: string; city?: string; district?: string; state?: string; pin?: string }
  currentAddress?: { village?: string; taluka?: string; city?: string; district?: string; state?: string; pin?: string }
  fatherName?: string
  motherName?: string
  parentOccupation?: string
  organizationName?: string
  officeAddress?: string
  parentMobile?: string
  parentEmail?: string
  emergencyContact?: { name?: string; address?: string; mobile?: string }
  localGuardian?: { name?: string; address?: string; mobile?: string }
  ssc?: { seatNo?: string; board?: string; year?: string; total?: string; obtained?: string; percentage?: string }
  hsc?: { seatNo?: string; board?: string; year?: string; total?: string; obtained?: string; percentage?: string; physics?: string; chemBioIt?: string; maths?: string; pcmTotal?: string }
  program?: string
  admissionType?: "CAP" | "Institute"
  tfws?: boolean
  ews?: boolean
}

export type FeeStatus = "Paid" | "Partial" | "Unpaid" | "Overpaid"

export type StudentFeeRow = {
  id: string
  studentId: string
  prn: string
  name: string
  department: string
  academicYear: string
  totalFee: number
  paid: number
  pending: number
  status: FeeStatus
  lastPaymentDate?: string
  mobile?: string
  program?: string
  gender?: string
}
