"use client"

import * as React from "react"

/**
 * Lightweight provider placeholder.
 * The examination module uses a local query cache in ./_lib/query.ts (no extra dependency).
 * Kept as a provider boundary so swapping to TanStack Query later is a one-file change.
 */
export function ExamQueryProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
