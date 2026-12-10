export type NavItem = { title: string; url: string; icon: string }
export type NavGroup = { label: string; items: NavItem[] }
export type Role = "Principal" | "Administrator" | "Faculty" | "Accountant"

const people: NavGroup = {
  label: "People",
  items: [
    { title: "Students", url: "/dashboard/students", icon: "GraduationCap" },
    { title: "Faculty & Staff", url: "/dashboard/faculty", icon: "Users" },
  ],
}
const academics: NavGroup = {
  label: "Academics",
  items: [
    { title: "Departments", url: "/dashboard/departments", icon: "Building2" },
    { title: "Courses", url: "/dashboard/courses", icon: "BookOpen" },
    { title: "Subjects", url: "/dashboard/subjects", icon: "Library" },
    { title: "Academic Years", url: "/dashboard/academic-years", icon: "CalendarRange" },
    { title: "Timetable", url: "/dashboard/timetable", icon: "CalendarClock" },
    { title: "Attendance", url: "/dashboard/attendance", icon: "ClipboardCheck" },
    { title: "Examinations", url: "/dashboard/examinations", icon: "FilePenLine" },
    { title: "Results", url: "/dashboard/results", icon: "Award" },
  ],
}
const administration: NavGroup = {
  label: "Administration",
  items: [
    { title: "Fees & Payments", url: "/dashboard/fees", icon: "IndianRupee" },
    { title: "Announcements", url: "/dashboard/announcements", icon: "Megaphone" },
    { title: "Documents", url: "/dashboard/documents", icon: "FileText" },
    { title: "Reports", url: "/dashboard/reports", icon: "ChartColumn" },
  ],
}
const system: NavGroup = {
  label: "System",
  items: [
    { title: "User Management", url: "/dashboard/users", icon: "Shield" },
    { title: "Settings", url: "/dashboard/settings", icon: "Settings2" },
  ],
}

export const navByRole: Record<Role, NavGroup[]> = {
  Principal: [
    { label: "Overview", items: [{ title: "Dashboard", url: "/dashboard", icon: "LayoutDashboard" }] },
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
        { title: "My Timetable", url: "/dashboard/timetable", icon: "CalendarClock" },
        { title: "Attendance", url: "/dashboard/attendance", icon: "ClipboardCheck" },
        { title: "Examinations", url: "/dashboard/examinations", icon: "FilePenLine" },
        { title: "Results", url: "/dashboard/results", icon: "Award" },
        { title: "Announcements", url: "/dashboard/announcements", icon: "Megaphone" },
        { title: "Documents", url: "/dashboard/documents", icon: "FileText" },
      ],
    },
    { label: "System", items: [{ title: "Settings", url: "/dashboard/settings", icon: "Settings2" }] },
  ],
  Accountant: [
    {
      label: "Finance",
      items: [
        { title: "Fees & Payments", url: "/dashboard/fees", icon: "IndianRupee" },
        { title: "Reports", url: "/dashboard/reports", icon: "ChartColumn" },
        { title: "Students", url: "/dashboard/students", icon: "GraduationCap" },
      ],
    },
    { label: "Administration", items: [{ title: "Announcements", url: "/dashboard/announcements", icon: "Megaphone" }] },
    { label: "System", items: [{ title: "Settings", url: "/dashboard/settings", icon: "Settings2" }] },
  ],
}

export const erpNav: NavGroup[] = navByRole.Principal

export const pageTitles: Record<string, string> = Object.fromEntries(
  Array.from(new Map(Object.values(navByRole).flat().flatMap((g) => g.items.map((i) => [i.url, i.title] as const))).entries())
)

export function getDefaultRoute(role: Role): string {
  if (role === "Accountant") return "/accountant"
  return navByRole[role].flatMap((g) => g.items)[0]?.url ?? "/dashboard"
}
