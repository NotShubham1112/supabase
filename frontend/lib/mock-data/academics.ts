import type { Department, Course, Subject, AcademicYear } from "./types"

export const departmentsSeed: Department[] = [
  { id:"d1", name:"Computer Engineering", code:"COMP", hod:"Dr. Suresh Kulkarni", description:"Computer science and software engineering.", status:"Active", email:"comp@ybit.edu", phone:"020-25551001", officeLocation:"Block A, 2nd Floor" },
  { id:"d2", name:"Information Technology", code:"IT", hod:"Prof. Kavita Joshi", description:"Information systems and web technologies.", status:"Active", email:"it@ybit.edu", phone:"020-25551002", officeLocation:"Block A, 3rd Floor" },
  { id:"d3", name:"Mechanical Engineering", code:"MECH", hod:"Dr. Manoj Patil", description:"Mechanical systems and manufacturing.", status:"Active", email:"mech@ybit.edu", phone:"020-25551003", officeLocation:"Block B, 1st Floor" },
  { id:"d4", name:"Civil Engineering", code:"CIVIL", hod:"Prof. Sunita Pawar", description:"Infrastructure and structural engineering.", status:"Active", email:"civil@ybit.edu", phone:"020-25551004", officeLocation:"Block C, Ground Floor" },
  { id:"d5", name:"Electronics & Telecom", code:"ENTC", hod:"Dr. Rahul Mehta", description:"Electronics and communication systems.", status:"Active", email:"entc@ybit.edu", phone:"020-25551005", officeLocation:"Block B, 2nd Floor" },
]

export const coursesSeed: Course[] = [
  { id:"c1", name:"B.Tech Computer Engineering", code:"BT-COMP", departmentId:"d1", department:"Computer Engineering", degreeType:"B.Tech", duration:4, totalSemesters:8, intake:120, description:"Undergraduate program focused on computing fundamentals and software systems.", status:"Active" },
  { id:"c2", name:"B.Tech Information Technology", code:"BT-IT", departmentId:"d2", department:"Information Technology", degreeType:"B.Tech", duration:4, totalSemesters:8, intake:90, description:"Undergraduate program covering information systems, networks, and web technologies.", status:"Active" },
  { id:"c3", name:"B.Tech Mechanical Engineering", code:"BT-MECH", departmentId:"d3", department:"Mechanical Engineering", degreeType:"B.Tech", duration:4, totalSemesters:8, intake:60, description:"Undergraduate program in mechanical design, manufacturing, and thermal systems.", status:"Active" },
  { id:"c4", name:"B.E. Civil Engineering", code:"BE-CIVIL", departmentId:"d4", department:"Civil Engineering", degreeType:"B.E.", duration:4, totalSemesters:8, intake:60, description:"Undergraduate program in civil infrastructure, structures, and construction.", status:"Active" },
  { id:"c5", name:"B.Tech E&TC", code:"BT-ENTC", departmentId:"d5", department:"Electronics & Telecom", degreeType:"B.Tech", duration:4, totalSemesters:8, intake:60, description:"Undergraduate program in electronics, communication, and embedded systems.", status:"Active" },
]

export const subjectsSeed: Subject[] = [
  { id:"sub1", name:"Data Structures", code:"COMP301", courseId:"c1", course:"B.Tech Computer Engineering", semester:3, credits:4, facultyId:"f1", faculty:"Dr. Suresh Kulkarni", type:"Theory", status:"Active", lectureHoursPerWeek:3, practicalHoursPerWeek:0 },
  { id:"sub2", name:"Database Management Systems", code:"COMP401", courseId:"c1", course:"B.Tech Computer Engineering", semester:4, credits:4, facultyId:"f2", faculty:"Prof. Anita Desai", type:"Theory", status:"Active", lectureHoursPerWeek:3, practicalHoursPerWeek:0 },
  { id:"sub3", name:"Operating Systems", code:"COMP402", courseId:"c1", course:"B.Tech Computer Engineering", semester:4, credits:3, facultyId:"f2", faculty:"Prof. Anita Desai", type:"Theory", status:"Active", lectureHoursPerWeek:3, practicalHoursPerWeek:0 },
  { id:"sub4", name:"Web Technologies", code:"IT301", courseId:"c2", course:"B.Tech Information Technology", semester:3, credits:3, facultyId:"f4", faculty:"Prof. Kavita Joshi", type:"Practical", status:"Active", lectureHoursPerWeek:1, practicalHoursPerWeek:2 },
  { id:"sub5", name:"Thermodynamics", code:"MECH401", courseId:"c3", course:"B.Tech Mechanical Engineering", semester:4, credits:4, facultyId:"f3", faculty:"Dr. Manoj Patil", type:"Theory", status:"Active", lectureHoursPerWeek:3, practicalHoursPerWeek:0 },
  { id:"sub6", name:"Digital Electronics", code:"ENTC301", courseId:"c5", course:"B.Tech E&TC", semester:3, credits:3, facultyId:"f5", faculty:"Dr. Rahul Mehta", type:"Theory", status:"Active", lectureHoursPerWeek:3, practicalHoursPerWeek:0 },
  { id:"sub7", name:"Structural Analysis", code:"CIV501", courseId:"c4", course:"B.E. Civil Engineering", semester:5, credits:4, facultyId:"f6", faculty:"Prof. Sunita Pawar", type:"Theory", status:"Active", lectureHoursPerWeek:3, practicalHoursPerWeek:0 },
  { id:"sub8", name:"Algorithms Lab", code:"COMP302L", courseId:"c1", course:"B.Tech Computer Engineering", semester:3, credits:2, facultyId:"f1", faculty:"Dr. Suresh Kulkarni", type:"Lab", status:"Active", lectureHoursPerWeek:0, practicalHoursPerWeek:2 },
]

export const academicYearsSeed: AcademicYear[] = [
  { id:"ay2", name:"2023-24", startDate:"2023-07-01", endDate:"2024-06-30", isCurrent:false, status:"Completed", semesterStartOdd:"2023-07-10", semesterEndOdd:"2023-12-15", semesterStartEven:"2024-01-02", semesterEndEven:"2024-05-31", admissionPeriodStart:"2023-06-01", admissionPeriodEnd:"2023-07-31" },
  { id:"ay1", name:"2024-25", startDate:"2024-07-01", endDate:"2025-06-30", isCurrent:true, status:"Active", semesterStartOdd:"2024-07-08", semesterEndOdd:"2024-12-20", semesterStartEven:"2025-01-06", semesterEndEven:"2025-05-30", admissionPeriodStart:"2024-06-01", admissionPeriodEnd:"2024-07-31" },
  { id:"ay3", name:"2025-26", startDate:"2025-07-01", endDate:"2026-06-30", isCurrent:false, status:"Upcoming", semesterStartOdd:"2025-07-07", semesterEndOdd:"2025-12-19", semesterStartEven:"2026-01-05", semesterEndEven:"2026-05-29", admissionPeriodStart:"2025-06-01", admissionPeriodEnd:"2025-07-31" },
]
