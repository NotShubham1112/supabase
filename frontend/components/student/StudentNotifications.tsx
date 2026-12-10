"use client"

import { Bell, CheckCheck, CircleAlert, Info, Megaphone } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import type { StudentNotification } from "./types"

type Props = {
  notifications: StudentNotification[]
  onMarkRead: (id: string) => void
  onMarkAllRead: () => void
}

function formatDateTime(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function typeIcon(type: StudentNotification["type"]) {
  if (type === "warning") return CircleAlert
  if (type === "announcement") return Megaphone
  return Info
}

function typeLabel(type: StudentNotification["type"]) {
  if (type === "warning") return "Action needed"
  if (type === "announcement") return "Announcement"
  return "Information"
}

function NotificationList({
  items,
  onMarkRead,
  emptyText,
}: {
  items: StudentNotification[]
  onMarkRead: (id: string) => void
  emptyText: string
}) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed py-10 text-center sm:py-12">
        <Bell className="size-8 text-muted-foreground/50" />
        <p className="text-sm text-muted-foreground">{emptyText}</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {items.map((n) => {
        const Icon = typeIcon(n.type)
        return (
          <button
            key={n.id}
            type="button"
            onClick={() => onMarkRead(n.id)}
            className={cn(
              "flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-colors hover:bg-muted/30 sm:gap-4 sm:p-4",
              !n.read && "border-primary/20 bg-primary/[0.02]"
            )}
          >
            <div
              className={cn(
                "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md",
                n.type === "warning"
                  ? "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400"
                  : n.type === "announcement"
                    ? "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400"
                    : "bg-muted text-muted-foreground"
              )}
            >
              <Icon className="size-4" />
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <p className={cn("text-sm leading-snug wrap-break-word", !n.read ? "font-semibold text-foreground" : "font-medium text-foreground/90")}>
                    {n.title}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={n.read ? "outline" : "secondary"} className="text-[10px]">
                      {typeLabel(n.type)}
                    </Badge>
                    {!n.read ? <span className="text-[10px] font-medium text-primary">Unread</span> : null}
                  </div>
                </div>
                {!n.read ? <span className="mt-1 size-2 shrink-0 rounded-full bg-primary" aria-label="Unread" /> : null}
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">{n.message}</p>
              <p className="text-xs text-muted-foreground/80">{formatDateTime(n.time)}</p>
            </div>
          </button>
        )
      })}
    </div>
  )
}

export function StudentNotifications({ notifications, onMarkRead, onMarkAllRead }: Props) {
  const unread = notifications.filter((n) => !n.read)
  const read = notifications.filter((n) => n.read)

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 sm:gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight">Notifications</h2>
          <p className="text-sm text-muted-foreground">
            Admission reminders, profile updates, and academic announcements.
          </p>
        </div>
        <Button variant="outline" onClick={onMarkAllRead} disabled={unread.length === 0} className="w-full sm:w-auto">
          <CheckCheck className="size-4" />
          Mark all as read
        </Button>
      </div>

      <Card className="py-0">
        <CardHeader className="border-b px-4 py-4 sm:px-5">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <CardTitle className="text-base">Inbox</CardTitle>
              <CardDescription>{unread.length} unread notification{unread.length === 1 ? "" : "s"}.</CardDescription>
            </div>
            <Badge variant={unread.length > 0 ? "default" : "secondary"} className="shrink-0">{unread.length} unread</Badge>
          </div>
        </CardHeader>
        <CardContent className="px-4 py-4 sm:px-5 sm:py-5">
          <Tabs defaultValue="all">
            <TabsList className="grid h-auto w-full grid-cols-3 gap-1 p-1">
              <TabsTrigger value="all" className="px-2 text-xs sm:text-sm">All ({notifications.length})</TabsTrigger>
              <TabsTrigger value="unread" className="px-2 text-xs sm:text-sm">Unread ({unread.length})</TabsTrigger>
              <TabsTrigger value="read" className="px-2 text-xs sm:text-sm">Read ({read.length})</TabsTrigger>
            </TabsList>
            <TabsContent value="all" className="pt-4">
              <NotificationList items={notifications} onMarkRead={onMarkRead} emptyText="No notifications yet." />
            </TabsContent>
            <TabsContent value="unread" className="pt-4">
              <NotificationList items={unread} onMarkRead={onMarkRead} emptyText="You're all caught up." />
            </TabsContent>
            <TabsContent value="read" className="pt-4">
              <NotificationList items={read} onMarkRead={onMarkRead} emptyText="No read notifications." />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}
