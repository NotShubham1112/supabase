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
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { academicYearsSeed } from "@/lib/mock-data/academics"

const pageTitles: Record<string, string> = {
  "/accountant-dashboard": "Dashboard",
  "/accountant-dashboard/students": "Students",
  "/accountant-dashboard/documents": "Student Documents",
  "/accountant-dashboard/fees": "Fee Overview",
  "/accountant-dashboard/fees/collection": "Fee Collection",
  "/accountant-dashboard/fees/pending": "Pending Fees",
  "/accountant-dashboard/fees/history": "Payment History",
  "/accountant-dashboard/reports": "Reports",
  "/accountant-dashboard/reports/fee-reports": "Fee Reports",
  "/accountant-dashboard/reports/department-reports": "Department Reports",
  "/accountant-dashboard/settings": "Settings",
}

const navItems = [
  { title: "Dashboard", url: "/accountant-dashboard" },
  { title: "Students", url: "/accountant-dashboard/students" },
  { title: "Student Documents", url: "/accountant-dashboard/documents" },
  { title: "Fee Overview", url: "/accountant-dashboard/fees" },
  { title: "Fee Collection", url: "/accountant-dashboard/fees/collection" },
  { title: "Pending Fees", url: "/accountant-dashboard/fees/pending" },
  { title: "Payment History", url: "/accountant-dashboard/fees/history" },
  { title: "Fee Reports", url: "/accountant-dashboard/reports/fee-reports" },
  { title: "Department Reports", url: "/accountant-dashboard/reports/department-reports" },
  { title: "Settings", url: "/accountant-dashboard/settings" },
]

const notifications = [
  { id: "n1", title: "Pending fee balances", desc: "Students have outstanding balances requiring follow-up", type: "warning" as const },
  { id: "n2", title: "Payment recorded", desc: "Recent fee transaction saved to payment history", type: "ok" as const },
  { id: "n3", title: "Document verification", desc: "New student documents are waiting for review", type: "ok" as const },
]

function resolveTitle(pathname: string) {
  if (pageTitles[pathname]) return pageTitles[pathname]
  if (pathname.startsWith("/accountant-dashboard/students/")) return "Student Profile"
  return pathname.split("/").slice(-1)[0]?.replace(/-/g, " ") || "Accountant"
}

export function AccountantSiteHeader() {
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
              <BreadcrumbLink render={<Link href="/accountant-dashboard" className="font-bold" />}>YBIT</BreadcrumbLink>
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
              <span className="text-xs">Search accountant modules...</span>
              <kbd className="pointer-events-none ml-auto inline-flex h-5 items-center rounded border bg-muted px-1.5 font-mono text-[10px] text-muted-foreground">Ctrl K</kbd>
            </TooltipTrigger>
            <TooltipContent>Search modules (Ctrl+K)</TooltipContent>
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
              <TooltipTrigger render={<DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="relative" aria-label="Notifications" />} />}>
                <Bell className="size-4" />
                <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-primary" />
              </TooltipTrigger>
              <TooltipContent>Notifications</TooltipContent>
            </Tooltip>
            <DropdownMenuContent align="end" className="w-80">
              <DropdownMenuLabel className="flex items-center justify-between">Notifications <Badge variant="secondary">{notifications.length}</Badge></DropdownMenuLabel>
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
              <DropdownMenuItem render={<Link href="/accountant-dashboard/fees/pending" />} className="justify-center text-xs text-muted-foreground">View pending fees</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <CommandDialog open={open} onOpenChange={setOpen} title="Search" description="Navigate to an accountant module">
        <CommandInput placeholder="Search accountant modules..." />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandGroup heading="Accountant">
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
