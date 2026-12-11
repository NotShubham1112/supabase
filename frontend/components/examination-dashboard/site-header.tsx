"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Bell, Search, CheckCircle2, AlertTriangle, CalendarDays } from "lucide-react"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ThemeToggle } from "@/components/theme-toggle"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { academicYearsSeed } from "@/lib/mock-data/academics"

const pageTitles: Record<string, string> = {
  "/examination-dashboard": "Examination Department",
  "/examination-dashboard/students": "Students",
  "/examination-dashboard/analytics": "Analytics",
  "/examination-dashboard/course-selection": "Course Selection",
  "/examination-dashboard/exam-seat-allotment": "Exam Seat Allotment",
  "/examination-dashboard/reports": "Reports",
  "/examination-dashboard/marks-entering": "Marks Entering",
}

const navItems = [
  { title: "Students", url: "/examination-dashboard/students" },
  { title: "Analytics", url: "/examination-dashboard/analytics" },
  { title: "Course Selection", url: "/examination-dashboard/course-selection" },
  { title: "Exam Seat Allotment", url: "/examination-dashboard/exam-seat-allotment" },
  { title: "Reports", url: "/examination-dashboard/reports" },
  { title: "Marks Entering", url: "/examination-dashboard/marks-entering" },
]

const notifications = [
  { id: "n1", title: "Marks entry pending", desc: "CSE 3rd Year - Data Structures marks due today", type: "warning" as const },
  { id: "n2", title: "Seat allotment generated", desc: "Mid-semester seating plan is ready for review", type: "ok" as const },
  { id: "n3", title: "Result report published", desc: "2nd Year consolidated report is available", type: "ok" as const },
]

function resolveTitle(pathname: string) {
  if (pageTitles[pathname]) return pageTitles[pathname]
  const parts = pathname.split("/").filter(Boolean)
  if (parts[1] === "students" && parts[2]) {
    const dept = parts[2].replace(/-/g, " ")
    if (parts[3]) return `${parts[3].replace(/-/g, " ")} - ${dept}`
    return dept
  }
  return parts.slice(-1)[0]?.replace(/-/g, " ") || "Examination Department"
}

export function ExaminationSiteHeader() {
  const pathname = usePathname()
  const router = useRouter()
  const title = resolveTitle(pathname)
  const [open, setOpen] = React.useState(false)
  const [year, setYear] = React.useState(academicYearsSeed.find((y) => y.isCurrent)?.name ?? "2024-25")

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); setOpen((o) => !o) }
    }
    document.addEventListener("keydown", down)
    return () => document.removeEventListener("keydown", down)
  }, [])

  return (
    <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
      <div className="flex w-full items-center gap-2 px-4 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mx-1 hidden h-4 data-vertical:self-auto md:block" />
        <Breadcrumb className="hidden md:flex">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href="/examination-dashboard/students" className="font-bold" />}>YBIT</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className="capitalize">{title}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="ml-auto flex items-center gap-2">
          <Tooltip>
            <TooltipTrigger
              render={
                <Button variant="outline" className="hidden h-8 w-[220px] justify-start gap-2 px-2 text-muted-foreground lg:flex" onClick={() => setOpen(true)} />
              }
            >
              <Search className="size-4" />
              <span className="text-xs">Search exam modules...</span>
              <kbd className="pointer-events-none ml-auto inline-flex h-5 items-center rounded border bg-muted px-1.5 font-mono text-[10px] text-muted-foreground">Ctrl K</kbd>
            </TooltipTrigger>
            <TooltipContent>Search modules (Ctrl+K)</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger
              render={<Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(true)} aria-label="Search" />}
            >
              <Search className="size-4" />
            </TooltipTrigger>
            <TooltipContent>Search modules</TooltipContent>
          </Tooltip>

          <div className="hidden items-center gap-2 md:flex">
            <CalendarDays className="size-4 text-muted-foreground" />
            <Select value={year} onValueChange={(v) => { if (v) setYear(v) }}>
              <SelectTrigger size="sm" className="h-8 w-[120px]">
                <SelectValue placeholder="Year" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {academicYearsSeed.map((y) => (
                    <SelectItem key={y.id} value={y.name}>{y.name}{y.isCurrent ? " (Current)" : ""}</SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          <ThemeToggle />

          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger
                render={<DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="relative" aria-label="Notifications" />} />}
              >
                <Bell className="size-4" />
                <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-primary" />
              </TooltipTrigger>
              <TooltipContent>Notifications</TooltipContent>
            </Tooltip>
            <DropdownMenuContent align="end" className="w-80">
              <DropdownMenuLabel className="flex items-center justify-between">
                Notifications <Badge variant="secondary">{notifications.length}</Badge>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {notifications.map((n) => (
                <DropdownMenuItem key={n.id} className="items-start gap-3 py-2">
                  {n.type === "warning" ? <AlertTriangle className="mt-0.5 size-4 text-amber-500" /> : <CheckCircle2 className="mt-0.5 size-4 text-emerald-500" />}
                  <div className="flex flex-col gap-0.5">
                    <span className="text-sm font-medium leading-tight">{n.title}</span>
                    <span className="text-xs text-muted-foreground">{n.desc}</span>
                  </div>
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem render={<Link href="/examination-dashboard/reports" />} className="justify-center text-xs text-muted-foreground">
                View reports
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <CommandDialog open={open} onOpenChange={setOpen} title="Search" description="Navigate to an exam module">
        <CommandInput placeholder="Search exam modules..." />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandGroup heading="Examination Department">
            {navItems.map((item) => (
              <CommandItem key={item.url} value={item.title} onSelect={() => { setOpen(false); router.push(item.url) }}>
                {item.title}
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </header>
  )
}
