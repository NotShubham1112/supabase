export type Status = "Active" | "Inactive" | "Archived" | "Draft" | "Published" | "Completed" | "Pending" | "Paid" | "Partial" | "Overdue" | "Present" | "Absent" | "Late"
export type UserRoleCode =
  | "SUPER_ADMIN"
  | "PRINCIPAL"
  | "ADMINISTRATOR"
  | "FACULTY"
  | "ACCOUNTANT"
  | "EXAMINATION_OFFICER"
  | "STUDENT"

export type Session = {
  userId: string
  email: string
  fullName: string
  roles: UserRoleCode[]
  primaryRole: UserRoleCode
}

export type Student = {
  id: string; studentId: string; firstName: string; middleName?: string; lastName: string;
  email: string; phone: string; gender: "Male" | "Female" | "Other"; dateOfBirth: string; address: string;
  department: string; course: string; semester: number; academicYear: string; admissionDate: string; status: "Active" | "Inactive" | "Graduated" | "Withdrawn";
  guardianName: string; guardianRelationship: string; guardianPhone: string; guardianEmail: string; guardianAddress: string;
  prn?: string; division?: string; rollNumber?: string; academicYearId?: string; courseId?: string; departmentId?: string;
  nameAsPerSsc?: string; nameAsPerAadhaar?: string; nationality?: string; birthplace?: string; motherTongue?: string; religion?: string;
  casteCategory?: string; subCaste?: string; admissionCategory?: string; domicileState?: string; aadhaarNumber?: string; panNumber?: string;
  bloodGroup?: string; officialEmail?: string; program?: string; admissionType?: "CAP" | "Institute"; tfws?: boolean; ews?: boolean;
  permanentAddress?: { village?: string; taluka?: string; city?: string; district?: string; state?: string; pin?: string };
  currentAddress?: { village?: string; taluka?: string; city?: string; district?: string; state?: string; pin?: string };
  fatherName?: string; motherName?: string; parentOccupation?: string; organizationName?: string; officeAddress?: string; parentMobile?: string; parentEmail?: string;
  emergencyContact?: { name?: string; address?: string; mobile?: string };
  localGuardian?: { name?: string; address?: string; mobile?: string };
  ssc?: { seatNo?: string; board?: string; year?: string; total?: string; obtained?: string; percentage?: string };
  hsc?: { seatNo?: string; board?: string; year?: string; total?: string; obtained?: string; percentage?: string; physics?: string; chemBioIt?: string; maths?: string; pcmTotal?: string };
}
export type Faculty = {
  id: string; employeeId: string; name: string; email: string; phone: string; department: string;
  designation: string; qualification: string; experience: number; joiningDate: string; employmentType: "Full-time" | "Part-time" | "Contract"; status: "Active" | "On Leave" | "Inactive";
  subjects: string[];
  dob?: string; gender?: "Male" | "Female" | "Other"; address?: string; photo?: string; specialization?: string;
  assignedCourses?: string[]; assignedSemesters?: number[]; assignedDivisions?: string[];
}
export type Department = {
  id: string; name: string; code: string; hod: string; description: string; status: "Active" | "Inactive";
  email?: string; phone?: string; officeLocation?: string;
}
export type Course = {
  id: string; name: string; code: string; department: string; departmentId?: string; degreeType: string; duration: number; totalSemesters: number; status: "Active" | "Inactive";
  intake?: number; description?: string;
}
export type Subject = {
  id: string; name: string; code: string; course: string; courseId?: string; semester: number; credits: number; faculty: string; facultyId?: string; type: "Theory" | "Practical" | "Lab" | "Tutorial"; status?: "Active" | "Inactive";
  lectureHoursPerWeek?: number; practicalHoursPerWeek?: number;
}
export type AcademicYear = {
  id: string; name: string; startDate: string; endDate: string; isCurrent: boolean; status: "Active" | "Inactive" | "Upcoming" | "Completed";
  semesterStartOdd?: string; semesterEndOdd?: string; semesterStartEven?: string; semesterEndEven?: string;
  admissionPeriodStart?: string; admissionPeriodEnd?: string;
}
export type TimetableEntry = {
  id: string
  academicYearId?: string
  academicYear?: string
  department: string
  departmentId?: string
  course: string
  courseId?: string
  semester: number
  division: string
  section?: string
  day: string
  startTime: string
  endTime: string
  subject: string
  subjectId?: string
  faculty: string
  facultyId?: string
  room: string
  roomType?: "Classroom" | "Laboratory" | "Seminar Hall"
  status?: "Active" | "Cancelled"
}
export type AttendanceRecord = {
  id: string
  date: string
  sessionDate?: string
  academicYearId?: string
  academicYear?: string
  department: string
  departmentId?: string
  course: string
  courseId?: string
  semester: number
  division?: string
  subject: string
  subjectId?: string
  lecture?: string
  studentId: string
  studentName: string
  status: "Present" | "Absent" | "Late"
  markedBy?: string
}
export type Examination = {
  id: string
  name: string
  type: string
  course: string
  semester: number
  subject: string
  examDate: string
  maxMarks: number
  passingMarks: number
  status: "Scheduled" | "Planned" | "Ongoing" | "Completed" | "Draft"
  academicYearId?: string
  academicYear?: string
  courseId?: string
  department?: string
  departmentId?: string
  divisions?: string[]
  startDate?: string
  endDate?: string
  instructions?: string
}

export type ExaminationSubjectSchedule = {
  id: string
  examinationId: string
  subjectId?: string
  subject: string
  courseId?: string
  course: string
  semester: number
  examDate: string
  startTime?: string
  endTime?: string
  room?: string
  maxMarks: number
  passingMarks: number
  invigilator?: string
  marksEntryStatus: "Pending" | "In Progress" | "Submitted"
}

export type Result = {
  id: string
  examId: string
  examName: string
  studentId: string
  studentName: string
  course: string
  subject: string
  marksObtained: number
  maxMarks: number
  grade: string
  status: "Pass" | "Fail"
  examinationSubjectId?: string
  academicYear?: string
  semester?: number
  internalMarks?: number
  externalMarks?: number
  practicalMarks?: number
  totalMarks?: number
  percentage?: number
  sgpa?: number
  remarks?: string
  published?: boolean
  absent?: boolean
}
export type FeeStructure = {
  id: string
  name?: string
  courseId?: string
  course: string
  academicYearId?: string
  academicYear: string
  semester?: number | string
  tuitionFee?: number
  developmentFee?: number
  examFee?: number
  otherCharges?: number
  totalAmount?: number
  category?: string
  amount?: number
  dueDate: string
}

export type StudentFeeLedger = {
  id: string
  studentId: string
  studentName: string
  courseId?: string
  course: string
  academicYearId?: string
  academicYear: string
  feeStructureId?: string
  totalFee: number
  paid: number
  balance: number
  status: "Paid" | "Pending" | "Partial" | "Overdue"
}

export type Payment = {
  id: string
  receiptNo: string
  studentId: string
  studentName: string
  course: string
  amount: number
  paymentDate: string
  method: "Cash" | "UPI" | "NEFT/RTGS" | "Cheque" | "Demand Draft" | "Bank Transfer" | "Card"
  transactionId: string
  status: "Paid" | "Pending" | "Failed" | "Recorded"
  studentFeeId?: string
  feeCategory?: string
  remarks?: string
  recordedBy?: string
}

export type Announcement = {
  id: string
  title: string
  body: string
  category?: "Academic" | "Examination" | "Fee" | "Event" | "Holiday" | "General" | "Administrative"
  priority?: "Normal" | "Important" | "Urgent"
  audience: "All" | "Students" | "Faculty" | "Staff"
  department: string
  departmentId?: string
  targetDepartment?: string
  publishDate: string
  expiryDate: string
  status: "Published" | "Draft" | "Archived" | "Expired"
  attachmentName?: string
  createdBy?: string
}
export type DocumentRecord = {
  id: string
  name: string
  category: "Student Documents" | "Faculty Documents" | "Academic Documents" | "Administrative Documents" | "Institutional Documents" | "Student" | "Faculty" | "Academic" | "Administrative" | "Institutional" | "General"
  type: string
  owner: string
  uploadedBy: string
  uploadedOn: string
  size: string
  status?: "Active" | "Archived"
  associatedType?: "Student" | "Faculty" | "Department" | "Institution" | "General"
  associatedId?: string
  notes?: string
}
export type UserRecord = { id: string; name: string; email: string; role: "Principal" | "Administrator" | "Faculty" | "Accountant"; department: string; status: "Active" | "Inactive"; lastLogin: string; linkedFacultyId?: string }
export type StudentEnrollment = {
  id: string; studentId: string; academicYearId: string; academicYear: string;
  courseId?: string; course: string; semester: number; division?: string; rollNumber?: string;
  status: "Enrolled" | "Promoted" | "Completed" | "Withdrawn";
}
