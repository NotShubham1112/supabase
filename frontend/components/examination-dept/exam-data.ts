export type ExamDepartment = {
  slug: string
  name: string
  short: string
  code: string
}

export type ExamYear = {
  slug: string
  label: string
  batch: string
  semesters: number[]
}

export type ExamStudent = {
  rollNo: string
  name: string
  department: string
  departmentSlug: string
  year: string
  yearSlug: string
  semester: number | null
  batch: string
  gender: "Male" | "Female"
  contact: string
  status: "Active" | "Passout"
  abcId: string
  prn: string
  email: string
  address: string
  income: string
}

export const examDepartments: ExamDepartment[] = [
  { slug: "computer-science-engineering", name: "Computer Science & Engineering", short: "CSE", code: "CSE" },
  { slug: "electronics-communication", name: "Electronics & Communication", short: "ECE", code: "ECE" },
  { slug: "mechanical-engineering", name: "Mechanical Engineering", short: "ME", code: "ME" },
  { slug: "civil-engineering", name: "Civil Engineering", short: "CE", code: "CE" },
  { slug: "electrical-engineering", name: "Electrical Engineering", short: "EE", code: "EE" },
]

export const examYears: ExamYear[] = [
  { slug: "1st-year", label: "1st Year", batch: "2025-2029", semesters: [1, 2] },
  { slug: "2nd-year", label: "2nd Year", batch: "2024-2028", semesters: [3, 4] },
  { slug: "3rd-year", label: "3rd Year", batch: "2023-2027", semesters: [5, 6] },
  { slug: "4th-year", label: "4th Year", batch: "2022-2026", semesters: [7, 8] },
  { slug: "passout", label: "Passout", batch: "2018-2022", semesters: [] },
]

const firstNames = ["Aarav","Priya","Rohan","Sneha","Aditya","Neha","Karan","Isha","Vikram","Ananya","Rahul","Pooja","Siddharth","Kavya","Nikhil","Riya","Arjun","Meera","Sahil","Tanvi"]
const lastNames = ["Sharma","Patil","Deshmukh","Kulkarni","Jadhav","More","Bhosale","Naik","Pawar","Joshi","Shinde","Kale","Wagh","Sawant","Gaikwad","Chavan"]

function pick<T>(arr: T[], i: number): T { return arr[i % arr.length] }

export const examStudents: ExamStudent[] = examDepartments.flatMap((dept, di) =>
  examYears.flatMap((year, yi) => {
    const sems = year.semesters.length > 0 ? year.semesters : [null]
    return sems.flatMap((semester, si) =>
      Array.from({ length: 8 }, (_, i) => {
        const n = di * 1000 + yi * 100 + si * 10 + i
        const gender: "Male" | "Female" = (n + di) % 2 === 0 ? "Male" : "Female"
        const first = pick(firstNames, n)
        const last = pick(lastNames, n + 3 + di)
        const yearNum = year.slug === "passout" ? "P" : year.slug[0]
        const semTag = semester ? `S${semester}` : "P"
        return {
          rollNo: `${dept.code}-${yearNum}${semTag}-${String(i + 1).padStart(2, "0")}`,
          name: `${first} ${last}`,
          department: dept.name,
          departmentSlug: dept.slug,
          year: year.label,
          yearSlug: year.slug,
          semester,
          batch: year.batch,
          gender,
          contact: `98${String(10000000 + n * 137).slice(0, 8)}`,
          status: year.slug === "passout" ? "Passout" : "Active",
          abcId: `ABC-${String(100000000000 + n * 7919).slice(0, 12)}`,
          prn: `PRN${String(2023000000 + n * 97).slice(0, 10)}`,
          email: `${first.toLowerCase()}.${last.toLowerCase()}${n}@ybit.edu`,
          address: `${pick(["Pune", "Mumbai", "Nashik", "Kolhapur", "Satara", "Aurangabad"], n)}, Maharashtra`,
          income: `₹${(1 + (n % 8)) * 50000}/year`,
        }
      })
    )
  })
)

export function getDepartment(slug: string) {
  return examDepartments.find((d) => d.slug === slug)
}

export function getYear(slug: string) {
  return examYears.find((y) => y.slug === slug)
}

export function getStudents(departmentSlug: string, yearSlug: string, semester?: number | null) {
  return examStudents.filter((s) => {
    if (s.departmentSlug !== departmentSlug || s.yearSlug !== yearSlug) return false
    if (semester === undefined) return true
    return s.semester === semester
  })
}
