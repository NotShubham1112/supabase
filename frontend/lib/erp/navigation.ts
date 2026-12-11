export type NavItem = { title: string; url: string; icon: string }
export type NavGroup = { label: string; items: NavItem[] }
export type Role = "Principal" | "Administrator" | "Faculty" | "Accountant" | "ExaminationOfficer" | "Student"

const people: NavGroup = {
  label: "People",
  items: [
    { title: "Students", url: "/principal-dashboard/students", icon: "GraduationCap" },
    { title: "Faculty & Staff", url: "/principal-dashboard/faculty", icon: "Users" },
  ],
}
const academics: NavGroup = {
  label: "Academics",
  items: [
    { title: "Departments", url: "/principal-dashboard/departments", icon: "Building2" },
    { title: "Courses", url: "/principal-dashboard/courses", icon: "BookOpen" },
    { title: "Subjects", url: "/principal-dashboard/subjects", icon: "Library" },
    { title: "Academic Years", url: "/principal-dashboard/academic-years", icon: "CalendarRange" },
    { title: "Timetable", url: "/principal-dashboard/timetable", icon: "CalendarClock" },
    { title: "Attendance", url: "/principal-dashboard/attendance", icon: "ClipboardCheck" },
    { title: "Examinations", url: "/principal-dashboard/examinations", icon: "FilePenLine" },
    { title: "Results", url: "/principal-dashboard/results", icon: "Award" },
  ],
}
const administration: NavGroup = {
  label: "Administration",
  items: [
    { title: "Fees & Payments", url: "/principal-dashboard/fees", icon: "IndianRupee" },
    { title: "Announcements", url: "/principal-dashboard/announcements", icon: "Megaphone" },
    { title: "Documents", url: "/principal-dashboard/documents", icon: "FileText" },
    { title: "Reports", url: "/principal-dashboard/reports", icon: "ChartColumn" },
  ],
}
const system: NavGroup = {
  label: "System",
  items: [
    { title: "User Management", url: "/principal-dashboard/users", icon: "Shield" },
    { title: "Settings", url: "/principal-dashboard/settings", icon: "Settings2" },
  ],
}

export const navByRole: Record<Role, NavGroup[]> = {
  Principal: [
    { label: "Overview", items: [{ title: "Dashboard", url: "/principal-dashboard", icon: "LayoutDashboard" }] },
    people,
    academics,
    administration,
    system,
  ],
  Administrator: [people, academics, administration, system],
  Faculty: [
    {
      label: "My Work",
      items: [
        { title: "My Timetable", url: "/principal-dashboard/timetable", icon: "CalendarClock" },
        { title: "Attendance", url: "/principal-dashboard/attendance", icon: "ClipboardCheck" },
        { title: "Examinations", url: "/principal-dashboard/examinations", icon: "FilePenLine" },
        { title: "Results", url: "/principal-dashboard/results", icon: "Award" },
        { title: "Announcements", url: "/principal-dashboard/announcements", icon: "Megaphone" },
        { title: "Documents", url: "/principal-dashboard/documents", icon: "FileText" },
      ],
    },
    { label: "System", items: [{ title: "Settings", url: "/principal-dashboard/settings", icon: "Settings2" }] },
  ],
  Accountant: [
    {
      label: "Finance",
      items: [
        { title: "Fees & Payments", url: "/principal-dashboard/fees", icon: "IndianRupee" },
        { title: "Reports", url: "/principal-dashboard/reports", icon: "ChartColumn" },
        { title: "Students", url: "/principal-dashboard/students", icon: "GraduationCap" },
      ],
    },
    { label: "Administration", items: [{ title: "Announcements", url: "/principal-dashboard/announcements", icon: "Megaphone" }] },
    { label: "System", items: [{ title: "Settings", url: "/principal-dashboard/settings", icon: "Settings2" }] },
  ],
  ExaminationOfficer: [
    {
      label: "Examination",
      items: [
        { title: "Examinations", url: "/principal-dashboard/examinations", icon: "FilePenLine" },
        { title: "Results", url: "/principal-dashboard/results", icon: "Award" },
        { title: "Students", url: "/principal-dashboard/students", icon: "GraduationCap" },
      ],
    },
    { label: "System", items: [{ title: "Settings", url: "/principal-dashboard/settings", icon: "Settings2" }] },
  ],
  Student: [
    {
      label: "Student",
      items: [{ title: "Dashboard", url: "/student-dashboard", icon: "LayoutDashboard" }],
    },
  ],
}

export const erpNav: NavGroup[] = navByRole.Principal

export const pageTitles: Record<string, string> = Object.fromEntries(
  Array.from(new Map(Object.values(navByRole).flat().flatMap((g) => g.items.map((i) => [i.url, i.title] as const))).entries())
)

export function getDefaultRoute(role: Role): string {
  if (role === "Accountant") return "/accountant-dashboard"
  if (role === "ExaminationOfficer") return "/examination-dashboard"
  if (role === "Student") return "/student-dashboard"
  return navByRole[role].flatMap((g) => g.items)[0]?.url ?? "/principal-dashboard"
}
