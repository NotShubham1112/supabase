import type { StudentEnrollment } from "./types"

export const studentEnrollmentsSeed: StudentEnrollment[] = [
  { id:"en1", studentId:"s1", academicYearId:"ay1", academicYear:"2024-25", courseId:"c1", course:"B.Tech Computer Science and Engineering", semester:4, division:"A", rollNumber:"C4-01", status:"Enrolled" },
  { id:"en2", studentId:"s2", academicYearId:"ay1", academicYear:"2024-25", courseId:"c1", course:"B.Tech Computer Science and Engineering", semester:4, division:"A", rollNumber:"C4-02", status:"Enrolled" },
  { id:"en3", studentId:"s3", academicYearId:"ay2", academicYear:"2023-24", courseId:"c3", course:"B.Tech Mechanical Engineering", semester:5, division:"B", rollNumber:"M5-14", status:"Promoted" },
  { id:"en3b", studentId:"s3", academicYearId:"ay1", academicYear:"2024-25", courseId:"c3", course:"B.Tech Mechanical Engineering", semester:6, division:"B", rollNumber:"M6-14", status:"Enrolled" },
  { id:"en4", studentId:"s4", academicYearId:"ay1", academicYear:"2024-25", courseId:"c2", course:"B.Tech Computer Engineering", semester:2, division:"A", rollNumber:"I2-03", status:"Enrolled" },
  { id:"en5", studentId:"s5", academicYearId:"ay2", academicYear:"2023-24", courseId:"c4", course:"B.Tech Electrical Engineering", semester:8, division:"A", rollNumber:"EE8-01", status:"Completed" },
  { id:"en6", studentId:"s6", academicYearId:"ay1", academicYear:"2024-25", courseId:"c5", course:"B.Tech AI Engineering", semester:4, division:"A", rollNumber:"AI4-04", status:"Enrolled" },
  { id:"en7", studentId:"s7", academicYearId:"ay2", academicYear:"2023-24", courseId:"c1", course:"B.Tech Computer Science and Engineering", semester:6, division:"B", rollNumber:"C6-10", status:"Withdrawn" },
  { id:"en8", studentId:"s8", academicYearId:"ay1", academicYear:"2024-25", courseId:"c2", course:"B.Tech Computer Engineering", semester:2, division:"A", rollNumber:"I2-05", status:"Enrolled" },
]
