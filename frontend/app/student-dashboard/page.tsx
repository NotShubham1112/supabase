"use client"

import {
  SidebarInset,
  SidebarProvider,
  useSidebar,
} from "@/components/ui/sidebar"
import { StudentSidebar } from "@/components/student/StudentSidebar"
import { StudentHeader } from "@/components/student/StudentHeader"
import { StudentOverview } from "@/components/student/StudentOverview"
import { PersonalDetails } from "@/components/student/PersonalDetails"
import { FamilyDetails } from "@/components/student/FamilyDetails"
import { AddressDetails } from "@/components/student/AddressDetails"
import { EducationDetails } from "@/components/student/EducationDetails"
import { StudentDocuments, MAX_SIZE_BYTES, isAcceptedFile } from "@/components/student/StudentDocuments"
import { StudentNotifications } from "@/components/student/StudentNotifications"
import { StudentSettings } from "@/components/student/StudentSettings"
import type { StudentData, StudentSection, DocumentState, StudentNotification } from "@/components/student/types"
import studentDataJson from "@/data/student.json"
import * as React from "react"

const studentData = studentDataJson as StudentData

function buildInitialDocState(data: StudentData): Record<string, DocumentState> {
  const state: Record<string, DocumentState> = {}
  for (const doc of data.documents) {
    state[doc.id] = { status: "Not Uploaded" }
  }
  return state
}

function MobileSwipeOpener() {
  const { isMobile, openMobile, setOpenMobile } = useSidebar()
  const touchRef = React.useRef<{ x: number; y: number; t: number } | null>(null)

  React.useEffect(() => {
    if (!isMobile) return

    const onStart = (e: TouchEvent) => {
      if (openMobile) return
      const touch = e.touches[0]
      if (!touch) return
      if (touch.clientX > 28) return
      touchRef.current = { x: touch.clientX, y: touch.clientY, t: Date.now() }
    }

    const onMove = (e: TouchEvent) => {
      const start = touchRef.current
      if (!start || openMobile) return
      const touch = e.touches[0]
      if (!touch) return
      const dx = touch.clientX - start.x
      const dy = Math.abs(touch.clientY - start.y)
      const dt = Date.now() - start.t
      if (dx > 56 && dy < 36 && dt < 700) {
        touchRef.current = null
        setOpenMobile(true)
      }
    }

    const onEnd = () => {
      touchRef.current = null
    }

    window.addEventListener("touchstart", onStart, { passive: true })
    window.addEventListener("touchmove", onMove, { passive: true })
    window.addEventListener("touchend", onEnd, { passive: true })
    window.addEventListener("touchcancel", onEnd, { passive: true })
    return () => {
      window.removeEventListener("touchstart", onStart)
      window.removeEventListener("touchmove", onMove)
      window.removeEventListener("touchend", onEnd)
      window.removeEventListener("touchcancel", onEnd)
    }
  }, [isMobile, openMobile, setOpenMobile])

  if (!isMobile || openMobile) return null

  return <div aria-hidden="true" className="fixed inset-y-0 left-0 z-20 w-5 md:hidden" />
}

function DashboardContent() {
  const { isMobile, setOpenMobile } = useSidebar()
  const [activeSection, setActiveSection] = React.useState<StudentSection>("overview")
  const [notifications, setNotifications] = React.useState<StudentNotification[]>(
    () => studentData.notifications.map((n) => ({ ...n }))
  )
  const [documentStates, setDocumentStates] = React.useState<Record<string, DocumentState>>(() =>
    buildInitialDocState(studentData)
  )

  const unreadCount = notifications.filter((n) => !n.read).length

  const handleNavigate = (section: StudentSection) => {
    setActiveSection(section)
    if (isMobile) setOpenMobile(false)
  }

  const handleMarkRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
  }

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
  }

  const handleFileSelect = (docId: string, file: File | null) => {
    if (!file) return
    if (!isAcceptedFile(file)) {
      setDocumentStates((prev) => ({
        ...prev,
        [docId]: {
          ...prev[docId],
          status: prev[docId]?.fileName ? prev[docId].status : "Not Uploaded",
          error: "Invalid file type. Please select a PDF, JPG, JPEG, or PNG file.",
        },
      }))
      return
    }
    if (file.size > MAX_SIZE_BYTES) {
      setDocumentStates((prev) => ({
        ...prev,
        [docId]: {
          ...prev[docId],
          status: prev[docId]?.fileName ? prev[docId].status : "Not Uploaded",
          error: "File is too large. Maximum allowed size is 5 MB.",
        },
      }))
      return
    }
    setDocumentStates((prev) => ({
      ...prev,
      [docId]: {
        status: "Selected",
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type || "Unknown",
        error: undefined,
      },
    }))
  }

  const handleRemoveDocument = (docId: string) => {
    setDocumentStates((prev) => ({
      ...prev,
      [docId]: { status: "Not Uploaded" },
    }))
  }

  const handleMarkReady = (docId: string) => {
    setDocumentStates((prev) => {
      const current = prev[docId]
      if (!current?.fileName) return prev
      return {
        ...prev,
        [docId]: { ...current, status: "Ready to Submit", error: undefined },
      }
    })
  }

  return (
    <>
      <MobileSwipeOpener />
      <StudentSidebar
        active={activeSection}
        onNavigate={handleNavigate}
        unreadCount={unreadCount}
        variant="inset"
      />
      <SidebarInset>
        <StudentHeader
          section={activeSection}
          student={studentData}
          notifications={notifications}
          onNavigate={handleNavigate}
          onMarkAllRead={handleMarkAllRead}
          onMarkRead={handleMarkRead}
        />
        <div className="flex flex-1 flex-col">
          <div className="@container/main flex flex-1 flex-col gap-2">
            <div className="flex flex-col gap-4 px-4 py-4 md:gap-6 md:px-6 md:py-6">
              {activeSection === "overview" && (
                <StudentOverview
                  student={studentData}
                  documentStates={documentStates}
                  onNavigate={handleNavigate}
                />
              )}
              {activeSection === "personal" && <PersonalDetails student={studentData} />}
              {activeSection === "family" && <FamilyDetails student={studentData} />}
              {activeSection === "address" && <AddressDetails student={studentData} />}
              {activeSection === "education" && <EducationDetails student={studentData} />}
              {activeSection === "documents" && (
                <StudentDocuments
                  documents={studentData.documents}
                  documentStates={documentStates}
                  onFileSelect={handleFileSelect}
                  onRemove={handleRemoveDocument}
                  onMarkReady={handleMarkReady}
                />
              )}
              {activeSection === "notifications" && (
                <StudentNotifications
                  notifications={notifications}
                  onMarkRead={handleMarkRead}
                  onMarkAllRead={handleMarkAllRead}
                />
              )}
              {activeSection === "settings" && <StudentSettings student={studentData} />}
            </div>
          </div>
        </div>
      </SidebarInset>
    </>
  )
}

export default function StudentDashboardPage() {
  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 72)",
          "--header-height": "calc(var(--spacing) * 12)",
        } as React.CSSProperties
      }
    >
      <DashboardContent />
    </SidebarProvider>
  )
}
