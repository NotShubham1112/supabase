"use client"

import * as React from "react"
import {
  AlertCircle,
  CheckCircle2,
  File as FileIcon,
  FileCheck2,
  Trash2,
  Upload,
} from "lucide-react"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Progress } from "@/components/ui/progress"
import { Input } from "@/components/ui/input"
import type { StudentDocumentDef, DocumentState } from "./types"

const MAX_SIZE_BYTES = 5 * 1024 * 1024
const ACCEPTED_MIME = new Set(["application/pdf", "image/jpeg", "image/png"])
const ACCEPTED_EXT = [".pdf", ".jpg", ".jpeg", ".png"]

type Props = {
  documents: StudentDocumentDef[]
  documentStates: Record<string, DocumentState>
  onFileSelect: (docId: string, file: File | null) => void
  onRemove: (docId: string) => void
  onMarkReady: (docId: string) => void
}

function formatBytes(bytes?: number) {
  if (!bytes && bytes !== 0) return "—"
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function statusBadge(status: DocumentState["status"]) {
  if (status === "Ready to Submit") {
    return <Badge className="bg-emerald-600 text-white hover:bg-emerald-600">Ready to Submit</Badge>
  }
  if (status === "Selected") {
    return <Badge variant="secondary">Selected</Badge>
  }
  return <Badge variant="outline">Not Uploaded</Badge>
}

function isAcceptedFile(file: File) {
  const name = file.name.toLowerCase()
  const extOk = ACCEPTED_EXT.some((ext) => name.endsWith(ext))
  const mimeOk = ACCEPTED_MIME.has(file.type) || file.type === "" ? extOk : ACCEPTED_MIME.has(file.type)
  return extOk && mimeOk
}

export function StudentDocuments({
  documents,
  documentStates,
  onFileSelect,
  onRemove,
  onMarkReady,
}: Props) {
  const inputRefs = React.useRef<Record<string, HTMLInputElement | null>>({})

  const handlePick = (docId: string) => {
    inputRefs.current[docId]?.click()
  }

  const handleChange = (docId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null
    onFileSelect(docId, file)
    // allow re-selecting same file
    e.target.value = ""
  }

  const selectedCount = documents.filter((d) => {
    const s = documentStates[d.id]?.status
    return s === "Selected" || s === "Ready to Submit"
  }).length
  const readyCount = documents.filter((d) => documentStates[d.id]?.status === "Ready to Submit").length

  return (
    <div className="flex flex-col gap-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-semibold tracking-tight">Documents</h2>
        <p className="text-sm text-muted-foreground">
          Select admission documents for verification. Accepted formats: PDF, JPG, JPEG, PNG (max 5 MB each).
        </p>
      </div>

      <Alert className="border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-100">
        <AlertCircle className="size-4" />
        <AlertTitle>Frontend-only prototype</AlertTitle>
        <AlertDescription>
          Files selected here are held in this page state only for demonstration. No file is uploaded to a server,
          stored in a database, or permanently saved. Do not treat “Ready to Submit” as a completed backend upload.
        </AlertDescription>
      </Alert>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="py-4">
          <CardContent className="px-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Total documents</p>
            <p className="mt-1 text-2xl font-semibold">{documents.length}</p>
          </CardContent>
        </Card>
        <Card className="py-4">
          <CardContent className="px-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Selected / Ready</p>
            <p className="mt-1 text-2xl font-semibold">{selectedCount}</p>
          </CardContent>
        </Card>
        <Card className="py-4">
          <CardContent className="px-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Marked ready</p>
            <p className="mt-1 text-2xl font-semibold">{readyCount}</p>
          </CardContent>
        </Card>
        <Card className="py-4">
          <CardContent className="px-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Overall selection</p>
            <div className="mt-2 space-y-1.5">
              <Progress value={Math.round((selectedCount / documents.length) * 100)} aria-label="Document selection progress" />
              <p className="text-xs text-muted-foreground">{Math.round((selectedCount / documents.length) * 100)}% selected</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {documents.map((doc) => {
          const state = documentStates[doc.id] ?? { status: "Not Uploaded" as const }
          const hasFile = state.status === "Selected" || state.status === "Ready to Submit"
          return (
            <Card key={doc.id} className="flex flex-col py-0">
              <CardHeader className="space-y-3 px-5 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <FileIcon className="size-5" />
                  </div>
                  <div className="flex items-center gap-2">
                    {doc.required ? <Badge variant="outline">Required</Badge> : <Badge variant="secondary">Optional</Badge>}
                  </div>
                </div>
                <div className="space-y-1">
                  <CardTitle className="text-base">{doc.name}</CardTitle>
                  <CardDescription className="min-h-10 text-xs leading-relaxed">
                    {doc.description}
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col gap-3 px-5 pb-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Status</span>
                  {statusBadge(state.status)}
                </div>

                <div className="rounded-md border bg-muted/20 p-3">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Selected file</p>
                  <p className="mt-1 truncate text-sm font-medium" title={state.fileName ?? "No file selected"}>
                    {state.fileName ?? "No file selected"}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span>Type: {state.fileType || "—"}</span>
                    <span>Size: {formatBytes(state.fileSize)}</span>
                  </div>
                </div>

                {state.error ? (
                  <p className="flex items-start gap-2 text-xs text-destructive" role="alert">
                    <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
                    <span>{state.error}</span>
                  </p>
                ) : null}

                <Input
                  ref={(el) => {
                    inputRefs.current[doc.id] = el
                  }}
                  type="file"
                  accept={doc.accept}
                  className="hidden"
                  aria-label={`Upload ${doc.name}`}
                  onChange={(e) => handleChange(doc.id, e)}
                />
              </CardContent>
              <CardFooter className="flex flex-wrap gap-2 border-t px-5 py-4">
                <Button
                  variant={hasFile ? "outline" : "default"}
                  size="sm"
                  onClick={() => handlePick(doc.id)}
                >
                  <Upload className="size-4" />
                  {hasFile ? "Replace" : "Select file"}
                </Button>
                {hasFile ? (
                  <>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onMarkReady(doc.id)}
                      disabled={state.status === "Ready to Submit"}
                    >
                      <FileCheck2 className="size-4" />
                      {state.status === "Ready to Submit" ? "Marked ready" : "Mark ready"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-muted-foreground hover:text-destructive"
                      onClick={() => onRemove(doc.id)}
                    >
                      <Trash2 className="size-4" />
                      Remove
                    </Button>
                  </>
                ) : null}
                {state.status === "Ready to Submit" ? (
                  <span className="ml-auto inline-flex items-center gap-1 text-xs text-emerald-600">
                    <CheckCircle2 className="size-3.5" />
                    Ready for review
                  </span>
                ) : null}
              </CardFooter>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

export { MAX_SIZE_BYTES, isAcceptedFile }
