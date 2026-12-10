import type { Department, Course, Subject, AcademicYear } from "./types"

export const departmentsSeed: Department[] = [
  { id:"d1", name:"Computer Science and Engineering", code:"CSE", hod:"Dr. Suresh Kulkarni", description:"Computer science and software engineering.", status:"Active", email:"cse@ybit.edu", phone:"020-25551001", officeLocation:"Block A, 2nd Floor" },
  { id:"d2", name:"Computer Engineering", code:"CE", hod:"Prof. Kavita Joshi", description:"Information systems and web technologies.", status:"Active", email:"ce@ybit.edu", phone:"020-25551002", officeLocation:"Block A, 3rd Floor" },
  { id:"d3", name:"Mechanical Engineering", code:"ME", hod:"Dr. Manoj Patil", description:"Mechanical systems and manufacturing.", status:"Active", email:"me@ybit.edu", phone:"020-25551003", officeLocation:"Block B, 1st Floor" },
  { id:"d4", name:"Electrical Engineering", code:"EE", hod:"Prof. Sunita Pawar", description:"Infrastructure and structural engineering.", status:"Active", email:"ee@ybit.edu", phone:"020-25551004", officeLocation:"Block C, Ground Floor" },
  { id:"d5", name:"AI Engineering", code:"AI", hod:"Dr. Rahul Mehta", description:"Electronics and communication systems.", status:"Active", email:"ai@ybit.edu", phone:"020-25551005", officeLocation:"Block B, 2nd Floor" },
]

export const coursesSeed: Course[] = [
  { id:"c1", name:"B.Tech Computer Science and Engineering", code:"BT-CSE", departmentId:"d1", department:"Computer Science and Engineering", degreeType:"B.Tech", duration:4, totalSemesters:8, intake:120, description:"Undergraduate program focused on computing fundamentals and software systems.", status:"Active" },
  { id:"c2", name:"B.Tech Computer Engineering", code:"BT-CE", departmentId:"d2", department:"Computer Engineering", degreeType:"B.Tech", duration:4, totalSemesters:8, intake:90, description:"Undergraduate program covering information systems, networks, and web technologies.", status:"Active" },
  { id:"c3", name:"B.Tech Mechanical Engineering", code:"BT-ME", departmentId:"d3", department:"Mechanical Engineering", degreeType:"B.Tech", duration:4, totalSemesters:8, intake:60, description:"Undergraduate program in mechanical design, manufacturing, and thermal systems.", status:"Active" },
  { id:"c4", name:"B.Tech Electrical Engineering", code:"BT-EE", departmentId:"d4", department:"Electrical Engineering", degreeType:"B.E.", duration:4, totalSemesters:8, intake:60, description:"Undergraduate program in civil infrastructure, structures, and construction.", status:"Active" },
  { id:"c5", name:"B.Tech AI Engineering", code:"BT-AI", departmentId:"d5", department:"AI Engineering", degreeType:"B.Tech", duration:4, totalSemesters:8, intake:60, description:"Undergraduate program in electronics, communication, and embedded systems.", status:"Active" },
  { id:"c6", name:"M.Tech Computer Science and Engineering", code:"MT-CSE", departmentId:"d1", department:"Computer Science and Engineering", degreeType:"M.Tech", duration:2, totalSemesters:4, intake:24, description:"Postgraduate program focused on advanced computing, research methods, and specialized software systems.", status:"Active" },
  { id:"c7", name:"B.Tech Artificial Intelligence and Data Science", code:"BT-AIDS", departmentId:"d5", department:"AI Engineering", degreeType:"B.Tech", duration:4, totalSemesters:8, intake:60, description:"Undergraduate program covering machine learning, data engineering, and intelligent systems.", status:"Active" },
]

export const subjectsSeed: Subject[] = [
  { id:"sub1", name:"Data Structures", code:"CSE301", courseId:"c1", course:"B.Tech Computer Science and Engineering", semester:3, credits:4, facultyId:"f1", faculty:"Dr. Suresh Kulkarni", type:"Theory", status:"Active", lectureHoursPerWeek:3, practicalHoursPerWeek:0 },
  { id:"sub2", name:"Database Management Systems", code:"CSE401", courseId:"c1", course:"B.Tech Computer Science and Engineering", semester:4, credits:4, facultyId:"f2", faculty:"Prof. Anita Desai", type:"Theory", status:"Active", lectureHoursPerWeek:3, practicalHoursPerWeek:0 },
  { id:"sub3", name:"Operating Systems", code:"CSE402", courseId:"c1", course:"B.Tech Computer Science and Engineering", semester:4, credits:3, facultyId:"f2", faculty:"Prof. Anita Desai", type:"Theory", status:"Active", lectureHoursPerWeek:3, practicalHoursPerWeek:0 },
  { id:"sub4", name:"Web Technologies", code:"CE301", courseId:"c2", course:"B.Tech Computer Engineering", semester:3, credits:3, facultyId:"f4", faculty:"Prof. Kavita Joshi", type:"Practical", status:"Active", lectureHoursPerWeek:1, practicalHoursPerWeek:2 },
  { id:"sub5", name:"Thermodynamics", code:"ME401", courseId:"c3", course:"B.Tech Mechanical Engineering", semester:4, credits:4, facultyId:"f3", faculty:"Dr. Manoj Patil", type:"Theory", status:"Active", lectureHoursPerWeek:3, practicalHoursPerWeek:0 },
  { id:"sub6", name:"Digital Electronics", code:"AI301", courseId:"c5", course:"B.Tech AI Engineering", semester:3, credits:3, facultyId:"f5", faculty:"Dr. Rahul Mehta", type:"Theory", status:"Active", lectureHoursPerWeek:3, practicalHoursPerWeek:0 },
  { id:"sub7", name:"Structural Analysis", code:"EE501", courseId:"c4", course:"B.Tech Electrical Engineering", semester:5, credits:4, facultyId:"f6", faculty:"Prof. Sunita Pawar", type:"Theory", status:"Active", lectureHoursPerWeek:3, practicalHoursPerWeek:0 },
  { id:"sub8", name:"Algorithms Lab", code:"CSE302L", courseId:"c1", course:"B.Tech Computer Science and Engineering", semester:3, credits:2, facultyId:"f1", faculty:"Dr. Suresh Kulkarni", type:"Lab", status:"Active", lectureHoursPerWeek:0, practicalHoursPerWeek:2 },
]

export const academicYearsSeed: AcademicYear[] = [
  { id:"ay2", name:"2023-24", startDate:"2023-07-01", endDate:"2024-06-30", isCurrent:false, status:"Completed", semesterStartOdd:"2023-07-10", semesterEndOdd:"2023-12-15", semesterStartEven:"2024-01-02", semesterEndEven:"2024-05-31", admissionPeriodStart:"2023-06-01", admissionPeriodEnd:"2023-07-31" },
  { id:"ay1", name:"2024-25", startDate:"2024-07-01", endDate:"2025-06-30", isCurrent:true, status:"Active", semesterStartOdd:"2024-07-08", semesterEndOdd:"2024-12-20", semesterStartEven:"2025-01-06", semesterEndEven:"2025-05-30", admissionPeriodStart:"2024-06-01", admissionPeriodEnd:"2024-07-31" },
  { id:"ay3", name:"2025-26", startDate:"2025-07-01", endDate:"2026-06-30", isCurrent:false, status:"Upcoming", semesterStartOdd:"2025-07-07", semesterEndOdd:"2025-12-19", semesterStartEven:"2026-01-05", semesterEndEven:"2026-05-29", admissionPeriodStart:"2025-06-01", admissionPeriodEnd:"2025-07-31" },
]
