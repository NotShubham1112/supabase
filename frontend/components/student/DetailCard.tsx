"use client"

import * as React from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { cn } from "@/lib/utils"

type DetailItem = {
  label: string
  value?: React.ReactNode
  fullWidth?: boolean
}

type DetailCardProps = {
  title: string
  description?: string
  icon?: React.ElementType
  items: DetailItem[]
  className?: string
  columns?: 1 | 2 | 3
  action?: React.ReactNode
}

function formatValue(value: React.ReactNode) {
  if (value === null || value === undefined || value === "") {
    return <span className="text-muted-foreground/60">Not provided</span>
  }
  return value
}

export function DetailCard({
  title,
  description,
  icon: Icon,
  items,
  className,
  columns = 2,
  action,
}: DetailCardProps) {
  const colClass =
    columns === 1
      ? "grid-cols-1"
      : columns === 3
        ? "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3"
        : "grid-cols-1 sm:grid-cols-2"

  return (
    <Card className={cn("gap-0 overflow-hidden py-0", className)}>
      <CardHeader className="border-b bg-muted/20 px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            {Icon ? (
              <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                <Icon className="size-4" />
              </div>
            ) : null}
            <div className="space-y-1">
              <CardTitle className="text-base">{title}</CardTitle>
              {description ? <CardDescription className="text-xs">{description}</CardDescription> : null}
            </div>
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      </CardHeader>
      <CardContent className="px-5 py-4">
        <dl className={cn("grid gap-x-6 gap-y-4", colClass)}>
          {items.map((item) => (
            <div
              key={item.label}
              className={cn("min-w-0 space-y-1", item.fullWidth && columns !== 1 ? "sm:col-span-2 xl:col-span-full" : "")}
            >
              <dt className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                {item.label}
              </dt>
              <dd className="wrap-break-word text-sm font-medium text-foreground">
                {formatValue(item.value)}
              </dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  )
}

export type { DetailItem }
