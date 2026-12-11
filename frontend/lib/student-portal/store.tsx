"use client"

import * as React from "react"
import {
  DOCUMENT_CATALOG,
  type StudentProfile,
  type StudentDocument,
  type ProfileUpdateRequest,
  type StudentNotification,
  type DocStatus,
} from "./types"

const PROFILE_KEY = "ybit.student.profile"
const DOCS_KEY = "ybit.student.documents"
const REQS_KEY = "ybit.student.requests"
const NOTIFS_KEY = "ybit.student.notifications"

function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}
function now() { return new Date().toISOString() }

export function loadStore<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch { return fallback }
}
export function saveStore<T>(key: string, value: T) {
  if (typeof window === "undefined") return
  window.localStorage.setItem(key, JSON.stringify(value))
  window.dispatchEvent(new CustomEvent("ybit-student-store", { detail: { key } }))
}

export const DEMO_STUDENT_ID = "s1"

export function seedProfile(): StudentProfile {
  return {
    studentId: "YBIT-2024-001", prn: "PRN2401001", firstName: "Aarav", middleName: "", lastName: "Sharma",
    dob: "2004-05-12", gender: "Male", bloodGroup: "B+", profilePhoto: "",
    personalEmail: "aarav.sharma@gmail.com", collegeEmail: "aarav.sharma@ybit.edu", mobile: "9876543210",
    parentName: "Rajesh Sharma", parentContact: "9876543200",
    permanentAddress: "Shivaji Nagar, Pune", currentAddress: "Hostel Block A, YBIT Campus, Pune",
    city: "Pune", district: "Pune", state: "Maharashtra", pincode: "411005",
    rollNumber: "C4-01", department: "Computer Science and Engineering", course: "B.Tech Computer Science and Engineering",
    admissionYear: "2024", academicYear: "2024-25", semester: 4, division: "A",
    tenthBoard: "Maharashtra State Board", tenthYear: "2020", tenthPercentage: "91.20",
    twelfthBoard: "Maharashtra State Board", twelfthYear: "2022", twelfthPercentage: "86.50",
    diplomaDetails: "", updatedAt: now(),
  }
}

function seedDocuments(studentId: string): StudentDocument[] {
  return DOCUMENT_CATALOG.map((d, i) => {
    const base: StudentDocument = { id: `doc-${studentId}-${i}`, studentId, documentType: d.type, category: d.category, required: d.required, status: "Not Uploaded", version: 0, history: [] }
    if (d.type === "Aadhaar Card") return { ...base, status: "Verified", fileName: "aadhaar_aarav.pdf", fileSize: 245000, fileType: "application/pdf", uploadedAt: "2026-11-10T09:30:00.000Z", reviewedBy: "Admin Office", reviewedAt: "2026-11-12T10:00:00.000Z", version: 1, history: [{ id: uid("h"), action: "Uploaded", at: "2026-11-10T09:30:00.000Z", by: "Student", fileName: "aadhaar_aarav.pdf" }, { id: uid("h"), action: "Verified", at: "2026-11-12T10:00:00.000Z", by: "Admin Office" }] }
    if (d.type === "Passport Photograph") return { ...base, status: "Pending Verification", fileName: "photo_aarav.jpg", fileSize: 128000, fileType: "image/jpeg", uploadedAt: "2026-12-01T08:15:00.000Z", version: 1, history: [{ id: uid("h"), action: "Uploaded", at: "2026-12-01T08:15:00.000Z", by: "Student", fileName: "photo_aarav.jpg" }] }
    if (d.type === "10th Marksheet") return { ...base, status: "Rejected", fileName: "10th_marksheet.jpg", fileSize: 540000, fileType: "image/jpeg", uploadedAt: "2026-11-20T11:00:00.000Z", reviewedBy: "Admin Office", reviewedAt: "2026-11-22T14:30:00.000Z", rejectionReason: "Image is blurry. Please upload a clear scanned copy.", version: 1, history: [{ id: uid("h"), action: "Uploaded", at: "2026-11-20T11:00:00.000Z", by: "Student", fileName: "10th_marksheet.jpg" }, { id: uid("h"), action: "Rejected", at: "2026-11-22T14:30:00.000Z", by: "Admin Office", note: "Image is blurry. Please upload a clear scanned copy." }] }
    return base
  })
}
function seedNotifications(studentId: string): StudentNotification[] {
  return [
    { id: uid("n"), studentId, title: "Document rejected", message: "Your 10th Marksheet was rejected. Reason: Image is blurry. Please upload a clear scanned copy.", type: "error", read: false, createdAt: "2026-11-22T14:30:00.000Z", link: "/student-dashboard/documents" },
    { id: uid("n"), studentId, title: "Document verified", message: "Your Aadhaar Card has been verified by Admin Office.", type: "success", read: false, createdAt: "2026-11-12T10:00:00.000Z", link: "/student-dashboard/documents" },
    { id: uid("n"), studentId, title: "Missing documents reminder", message: "You have required documents pending upload. Please complete your document checklist.", type: "warning", read: true, createdAt: "2026-11-05T09:00:00.000Z", link: "/student-dashboard/documents" },
  ]
}
function seedRequests(studentId: string): ProfileUpdateRequest[] {
  return [{ id: uid("req"), studentId, studentName: "Aarav Sharma", field: "Date of Birth", currentValue: "2004-05-12", requestedValue: "2004-05-21", reason: "DOB mismatch with 10th marksheet.", requestedAt: "2026-11-18T10:00:00.000Z", status: "Pending" }]
}

export function getDefaultDocs() { return loadStore(DOCS_KEY, seedDocuments(DEMO_STUDENT_ID)) }
export function getDefaultProfile() { return loadStore(PROFILE_KEY, seedProfile()) }
export function getDefaultRequests() { return loadStore(REQS_KEY, seedRequests(DEMO_STUDENT_ID)) }
export function getDefaultNotifs() { return loadStore(NOTIFS_KEY, seedNotifications(DEMO_STUDENT_ID)) }

export type StudentPortalStore = {
  profile: StudentProfile
  documents: StudentDocument[]
  requests: ProfileUpdateRequest[]
  notifications: StudentNotification[]
  updateProfile: (patch: Partial<StudentProfile>) => void
  saveProfile: (next: StudentProfile) => void
  uploadDocument: (docId: string, file: { name: string; size: number; type: string; dataUrl?: string }) => void
  removeDocument: (docId: string) => void
  reviewDocument: (docId: string, decision: "Verified" | "Rejected" | "Reupload Required", reason?: string, reviewer?: string) => void
  submitRequest: (req: Omit<ProfileUpdateRequest, "id" | "requestedAt" | "status">) => void
  reviewRequest: (reqId: string, decision: "Approved" | "Rejected", reviewerComment?: string, reviewer?: string) => void
  markNotificationRead: (id: string) => void
  markAllNotificationsRead: () => void
  pushNotification: (n: Omit<StudentNotification, "id" | "createdAt" | "read">) => void
  resetDemo: () => void
}

const Ctx = React.createContext<StudentPortalStore | null>(null)

export function useStudentPortalStore() {
  const [profile, setProfile] = React.useState<StudentProfile>(() => (typeof window === "undefined" ? seedProfile() : loadStore(PROFILE_KEY, seedProfile())))
  const [documents, setDocuments] = React.useState<StudentDocument[]>(() => (typeof window === "undefined" ? seedDocuments(DEMO_STUDENT_ID) : loadStore(DOCS_KEY, seedDocuments(DEMO_STUDENT_ID))))
  const [requests, setRequests] = React.useState<ProfileUpdateRequest[]>(() => (typeof window === "undefined" ? seedRequests(DEMO_STUDENT_ID) : loadStore(REQS_KEY, seedRequests(DEMO_STUDENT_ID))))
  const [notifications, setNotifications] = React.useState<StudentNotification[]>(() => (typeof window === "undefined" ? seedNotifications(DEMO_STUDENT_ID) : loadStore(NOTIFS_KEY, seedNotifications(DEMO_STUDENT_ID))))
  const hydrated = typeof window !== "undefined"

  const refresh = React.useCallback(() => {
    setProfile(loadStore(PROFILE_KEY, seedProfile()))
    setDocuments(loadStore(DOCS_KEY, seedDocuments(DEMO_STUDENT_ID)))
    setRequests(loadStore(REQS_KEY, seedRequests(DEMO_STUDENT_ID)))
    setNotifications(loadStore(NOTIFS_KEY, seedNotifications(DEMO_STUDENT_ID)))
  }, [])

  React.useEffect(() => {
    const onStorage = (e: StorageEvent) => { if (e.key?.startsWith("ybit.student.")) refresh() }
    const onCustom = () => refresh()
    window.addEventListener("storage", onStorage)
    window.addEventListener("ybit-student-store", onCustom as EventListener)
    return () => { window.removeEventListener("storage", onStorage); window.removeEventListener("ybit-student-store", onCustom as EventListener) }
  }, [refresh])

  const persist = React.useCallback((p: StudentProfile, d: StudentDocument[], r: ProfileUpdateRequest[], n: StudentNotification[]) => {
    saveStore(PROFILE_KEY, p); saveStore(DOCS_KEY, d); saveStore(REQS_KEY, r); saveStore(NOTIFS_KEY, n)
  }, [])

  const pushNotification = React.useCallback((n: Omit<StudentNotification, "id" | "createdAt" | "read">) => {
    setNotifications((prev) => { const next = [{ id: uid("n"), createdAt: now(), read: false, ...n }, ...prev]; saveStore(NOTIFS_KEY, next); return next })
  }, [])

  const updateProfile = React.useCallback((patch: Partial<StudentProfile>) => {
    setProfile((prev) => { const next = { ...prev, ...patch, updatedAt: now() }; saveStore(PROFILE_KEY, next); return next })
  }, [])
  const saveProfile = React.useCallback((next: StudentProfile) => {
    const v = { ...next, updatedAt: now() }; setProfile(v); saveStore(PROFILE_KEY, v)
  }, [])

  const uploadDocument = React.useCallback((docId: string, file: { name: string; size: number; type: string; dataUrl?: string }) => {
    let docType = "Document"
    setDocuments((prev) => {
      const next = prev.map((d) => {
        if (d.id !== docId) return d
        docType = d.documentType
        const nextVersion = d.version + 1
        const entry = { id: uid("h"), action: nextVersion > 1 ? "Re-uploaded" : "Uploaded", at: now(), by: "Student", fileName: file.name }
        return { ...d, fileName: file.name, fileSize: file.size, fileType: file.type, fileDataUrl: file.dataUrl, uploadedAt: now(), status: "Pending Verification" as DocStatus, rejectionReason: undefined, reviewedBy: undefined, reviewedAt: undefined, version: nextVersion, history: [entry, ...d.history] }
      })
      saveStore(DOCS_KEY, next)
      return next
    })
    pushNotification({ studentId: DEMO_STUDENT_ID, title: "Document uploaded", message: `${docType} uploaded successfully and is pending verification.`, type: "success", link: "/student-dashboard/documents" })
  }, [pushNotification])

  const removeDocument = React.useCallback((docId: string) => {
    setDocuments((prev) => {
      const next = prev.map((d) => {
        if (d.id !== docId || d.status === "Verified") return d
        return { ...d, fileName: undefined, fileSize: undefined, fileType: undefined, fileDataUrl: undefined, uploadedAt: undefined, status: "Not Uploaded" as DocStatus, rejectionReason: undefined, reviewedBy: undefined, reviewedAt: undefined, history: [{ id: uid("h"), action: "Removed", at: now(), by: "Student", note: "File removed by student" }, ...d.history] }
      })
      saveStore(DOCS_KEY, next); return next
    })
  }, [])

  const reviewDocument = React.useCallback((docId: string, decision: "Verified" | "Rejected" | "Reupload Required", reason?: string, reviewer = "Admin Office") => {
    let docType = "Document"
    let studentId = DEMO_STUDENT_ID
    setDocuments((prev) => {
      const next = prev.map((d) => {
        if (d.id !== docId) return d
        docType = d.documentType; studentId = d.studentId
        return { ...d, status: decision as DocStatus, rejectionReason: decision === "Verified" ? undefined : reason, reviewedBy: reviewer, reviewedAt: now(), history: [{ id: uid("h"), action: decision, at: now(), by: reviewer, note: reason }, ...d.history] }
      })
      saveStore(DOCS_KEY, next); return next
    })
    const title = decision === "Verified" ? "Document verified" : decision === "Rejected" ? "Document rejected" : "Reupload requested"
    const message = decision === "Verified" ? `Your ${docType} has been verified.` : `Your ${docType} was marked as "${decision}".${reason ? ` Reason: ${reason}` : ""}`
    pushNotification({ studentId, title, message, type: decision === "Verified" ? "success" : "error", link: "/student-dashboard/documents" })
  }, [pushNotification])

  const submitRequest = React.useCallback((req: Omit<ProfileUpdateRequest, "id" | "requestedAt" | "status">) => {
    const record: ProfileUpdateRequest = { ...req, id: uid("req"), requestedAt: now(), status: "Pending" }
    setRequests((prev) => { const next = [record, ...prev]; saveStore(REQS_KEY, next); return next })
    pushNotification({ studentId: req.studentId, title: "Profile update request submitted", message: `Your request to change "${req.field}" was submitted for review.`, type: "info", link: "/student-dashboard/requests" })
  }, [pushNotification])

  const reviewRequest = React.useCallback((reqId: string, decision: "Approved" | "Rejected", reviewerComment?: string, reviewer = "Admin Office") => {
    let field = ""; let requestedValue = ""; let studentId = DEMO_STUDENT_ID
    setRequests((prev) => {
      const next = prev.map((r) => {
        if (r.id !== reqId) return r
        field = r.field; requestedValue = r.requestedValue; studentId = r.studentId
        return { ...r, status: decision, reviewerComment, reviewedBy: reviewer, reviewedAt: now() }
      })
      saveStore(REQS_KEY, next); return next
    })
    if (decision === "Approved" && field) {
      const map: Record<string, keyof StudentProfile> = { "Personal Email": "personalEmail", "Mobile Number": "mobile", "Parent/Guardian Name": "parentName", "Parent/Guardian Contact": "parentContact", "Current Address": "currentAddress", "Permanent Address": "permanentAddress", "Blood Group": "bloodGroup", "Date of Birth": "dob" }
      const key = map[field]
      if (key) setProfile((prev) => { const next = { ...prev, [key]: requestedValue, updatedAt: now() }; saveStore(PROFILE_KEY, next); return next })
    }
    pushNotification({ studentId, title: decision === "Approved" ? "Profile update approved" : "Profile update rejected", message: `Your request to change "${field}" was ${decision.toLowerCase()}.${reviewerComment ? ` Comment: ${reviewerComment}` : ""}`, type: decision === "Approved" ? "success" : "error", link: "/student-dashboard/requests" })
  }, [pushNotification])

  const markNotificationRead = React.useCallback((id: string) => {
    setNotifications((prev) => { const next = prev.map((n) => n.id === id ? { ...n, read: true } : n); saveStore(NOTIFS_KEY, next); return next })
  }, [])
  const markAllNotificationsRead = React.useCallback(() => {
    setNotifications((prev) => { const next = prev.map((n) => ({ ...n, read: true })); saveStore(NOTIFS_KEY, next); return next })
  }, [])

  const resetDemo = React.useCallback(() => {
    const p = seedProfile(); const d = seedDocuments(DEMO_STUDENT_ID); const r = seedRequests(DEMO_STUDENT_ID); const n = seedNotifications(DEMO_STUDENT_ID)
    setProfile(p); setDocuments(d); setRequests(r); setNotifications(n); persist(p, d, r, n)
  }, [persist])

  return { profile, documents, requests, notifications, hydrated, updateProfile, saveProfile, uploadDocument, removeDocument, reviewDocument, submitRequest, reviewRequest, markNotificationRead, markAllNotificationsRead, pushNotification, resetDemo }
}

export function StudentPortalProvider({ children }: { children: React.ReactNode }) {
  const store = useStudentPortalStore()
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>
}

export function useStudentPortal() {
  const ctx = React.useContext(Ctx)
  if (!ctx) throw new Error("useStudentPortal must be used within StudentPortalProvider")
  return ctx
}

export function formatBytes(bytes?: number) {
  if (!bytes) return "—"
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
export function formatDate(iso?: string) {
  if (!iso) return "—"
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })
}
export function formatDateOnly(iso?: string) {
  if (!iso) return "—"
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString("en-IN", { dateStyle: "medium" })
}

