"use client"
import type * as React from "react"
import { Bell, Search } from "lucide-react"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ThemeToggle } from "@/components/theme-toggle"
import type { StudentData, StudentNotification, StudentSection } from "./types"
const sectionTitles: Record<StudentSection, string> = {
  overview: "Overview",
  personal: "Personal Information",
  family: "Family Information",
  address: "Address Details",
  education: "Education Details",
  documents: "Documents",
  notifications: "Notifications",
  settings: "Settings",
}
type StudentHeaderProps = {
  section: StudentSection
  student: StudentData
  notifications: StudentNotification[]
  onNavigate: (section: StudentSection) => void
  onMarkAllRead: () => void
  onMarkRead: (id: string) => void
}
function formatTime(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })
}
export function StudentHeader({
  section,
  student,
  notifications,
  onNavigate,
  onMarkAllRead,
  onMarkRead,
}: StudentHeaderProps) {
  const unread = notifications.filter((n) => !n.read)
  const unreadCount = unread.length
  void student
  return (
    <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
      <div className="flex w-full items-center gap-2 px-3 sm:px-4 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mx-1 hidden h-4 data-vertical:self-auto md:block" />
        <div className="flex min-w-0 items-center gap-2">
          <span className="hidden text-sm text-muted-foreground sm:inline">Student Dashboard</span>
          <span className="hidden text-muted-foreground/50 sm:inline">/</span>
          <h1 className="truncate text-base font-medium">{sectionTitles[section]}</h1>
        </div>
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <div className="relative hidden md:block">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search..."
              className="h-8 w-[180px] pl-8 lg:w-[240px]"
              aria-label="Search dashboard"
              readOnly
            />
          </div>
          <ThemeToggle />
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button variant="ghost" size="icon" className="relative size-9 sm:size-8" aria-label="Notifications" />}
            >
              <Bell className="size-4" />
              {unreadCount > 0 ? (
                <span className="absolute top-1.5 right-1.5 min-w-4 rounded-full bg-primary px-1 text-center text-[9px] font-semibold leading-4 text-primary-foreground sm:top-1 sm:right-1 sm:min-w-0 sm:px-0 sm:size-2 sm:text-transparent">
                  {unreadCount}
                </span>
              ) : null}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={8} className="w-[min(22rem,calc(100vw-1.5rem))] p-0">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold">Notifications</p>
                    <p className="text-xs font-normal text-muted-foreground">
                      {unreadCount > 0 ? `${unreadCount} unread` : "You're all caught up"}
                    </p>
                  </div>
                  {unreadCount > 0 ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs"
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        onMarkAllRead()
                      }}
                    >
                      Mark read
                    </Button>
                  ) : null}
                </DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <div className="max-h-[60vh] overflow-y-auto p-1.5">
                {notifications.length === 0 ? (
                  <div className="px-3 py-8 text-center text-sm text-muted-foreground">
                    No notifications.
                  </div>
                ) : (
                  notifications.slice(0, 4).map((n) => (
                    <DropdownMenuItem
                      key={n.id}
                      className="items-start gap-3 rounded-md px-3 py-3"
                      onClick={() => {
                        onMarkRead(n.id)
                        onNavigate("notifications")
                      }}
                    >
                      <span
                        className={`mt-1.5 size-2 shrink-0 rounded-full ${n.read ? "bg-muted-foreground/25" : "bg-primary"}`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-start justify-between gap-3">
                          <p className={`line-clamp-1 text-sm leading-tight ${n.read ? "text-foreground/80" : "font-medium text-foreground"}`}>
                            {n.title}
                          </p>
                          <span className="shrink-0 text-[10px] text-muted-foreground">{formatTime(n.time)}</span>
                        </div>
                        <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">{n.message}</p>
                      </div>
                    </DropdownMenuItem>
                  ))
                )}
              </div>
              <DropdownMenuSeparator />
              <div className="p-1.5">
                <DropdownMenuItem
                  className="justify-center rounded-md py-2.5 text-xs font-medium"
                  onClick={() => {
                    onMarkAllRead()
                    onNavigate("notifications")
                  }}
                >
                  View all notifications
                </DropdownMenuItem>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
export { sectionTitles }

