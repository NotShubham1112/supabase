export type StudentSection =
  | "overview"
  | "personal"
  | "family"
  | "address"
  | "education"
  | "documents"
  | "notifications"
  | "settings"

export type NotificationType = "warning" | "info" | "announcement"

export type StudentNotification = {
  id: string
  title: string
  message: string
  time: string
  read: boolean
  type: NotificationType
}

export type StudentDocumentDef = {
  id: string
  name: string
  description: string
  required: boolean
  accept: string
}

export type AdmissionInfo = {
  prn: string
  program: string
  academicYear: string
  currentYear: string
  admissionType: string
  tfws: string
  ews: string
  formCheckedBy: string
}

export type PersonalInfo = {
  firstName: string
  middleName: string
  lastName: string
  fullName: string
  nameAsPerSscMarksheet: string
  nameAsPerAadhaar: string
  gender: string
  dateOfBirth: string
  birthPlace: string
  motherTongue: string
  nationality: string
  religion: string
  caste: string
  casteCategory: string
  subCaste: string
  admissionCategory: string
  domicileState: string
  aadhaarNumber: string
  panNumber: string
  bloodGroup: string
  mobileNumber: string
  officialEmail: string
  primaryEmail: string
  avatarInitials: string
}

export type ParentInfo = {
  fullName: string
  emailId: string
  mobileNumber: string
  occupation?: string
  organizationName?: string
  officeAddress?: string
}

export type FamilyInfo = {
  father: ParentInfo
  mother: ParentInfo
}

export type AddressInfo = {
  villageLandmark: string
  city: string
  taluka: string
  district: string
  state: string
  pinCode: string
}

export type ContactInfo = {
  name: string
  address: string
  mobileNumber: string
}

export type SscInfo = {
  examinationSeatNumber: string
  yearOfPassing: string
  board: string
  totalMarks: number
  marksObtained: number
  percentage: number
}

export type HscInfo = {
  examinationSeatNumber: string
  yearOfPassing: string
  board: string
  totalMarks: number
  marksObtained: number
  percentage: number
  physics: number
  chemistryBiologyItVocational: number
  mathematics: number
  pcmTotal: number
}

export type EducationInfo = {
  ssc: SscInfo
  hsc: HscInfo
}

export type UndertakingInfo = {
  status: string
  studentSignatureStatus: string
  parentGuardianSignatureStatus: string
  declarations: string[]
  submittedOn: string
}

export type StudentData = {
  admission: AdmissionInfo
  personal: PersonalInfo
  family: FamilyInfo
  permanentAddress: AddressInfo
  currentAddress: AddressInfo
  emergencyContact: ContactInfo
  localGuardian: ContactInfo
  education: EducationInfo
  undertaking: UndertakingInfo
  documents: StudentDocumentDef[]
  notifications: StudentNotification[]
}

export type DocumentUploadStatus = "Not Uploaded" | "Selected" | "Ready to Submit"

export type DocumentState = {
  status: DocumentUploadStatus
  fileName?: string
  fileSize?: number
  fileType?: string
  error?: string
}
