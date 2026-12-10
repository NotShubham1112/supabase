export type DocStatus = "Not Uploaded" | "Pending Verification" | "Verified" | "Rejected" | "Reupload Required"

export type StudentDocument = {
  id: string
  studentId: string
  documentType: string
  category: string
  required: boolean
  fileName?: string
  fileSize?: number
  fileType?: string
  fileDataUrl?: string
  uploadedAt?: string
  status: DocStatus
  rejectionReason?: string
  reviewedBy?: string
  reviewedAt?: string
  version: number
  history: { id: string; action: string; at: string; by: string; note?: string; fileName?: string }[]
}

export type ProfileUpdateRequest = {
  id: string
  studentId: string
  studentName: string
  field: string
  currentValue: string
  requestedValue: string
  reason: string
  supportingDocumentName?: string
  supportingDocumentDataUrl?: string
  requestedAt: string
  status: "Pending" | "Approved" | "Rejected"
  reviewerComment?: string
  reviewedBy?: string
  reviewedAt?: string
}

export type StudentNotification = {
  id: string
  studentId: string
  title: string
  message: string
  type: "success" | "warning" | "error" | "info"
  read: boolean
  createdAt: string
  link?: string
}

export type StudentProfile = {
  studentId: string
  prn: string
  firstName: string
  middleName?: string
  lastName: string
  dob: string
  gender: string
  bloodGroup: string
  profilePhoto?: string
  personalEmail: string
  collegeEmail: string
  mobile: string
  parentName: string
  parentContact: string
  permanentAddress: string
  currentAddress: string
  city: string
  district: string
  state: string
  pincode: string
  rollNumber: string
  department: string
  course: string
  admissionYear: string
  academicYear: string
  semester: number
  division: string
  tenthBoard: string
  tenthYear: string
  tenthPercentage: string
  twelfthBoard: string
  twelfthYear: string
  twelfthPercentage: string
  diplomaDetails: string
  updatedAt: string
}

export const DOCUMENT_CATALOG: { type: string; category: string; required: boolean }[] = [
  { type: "Aadhaar Card", category: "Identity", required: true },
  { type: "Passport Photograph", category: "Identity", required: true },
  { type: "Student Signature", category: "Identity", required: true },
  { type: "10th Marksheet", category: "Academic", required: true },
  { type: "12th Marksheet", category: "Academic", required: true },
  { type: "Leaving Certificate", category: "Academic", required: true },
  { type: "Domicile Certificate", category: "Category/Residency", required: false },
  { type: "Caste Certificate", category: "Category/Residency", required: false },
  { type: "Caste Validity Certificate", category: "Category/Residency", required: false },
  { type: "Non-Creamy Layer Certificate", category: "Category/Residency", required: false },
  { type: "Income Certificate", category: "Financial", required: false },
  { type: "Bank Passbook", category: "Financial", required: true },
  { type: "Other Documents", category: "Other", required: false },
]
