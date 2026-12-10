"use client"

import * as React from "react"
import { Eye, KeyRound, Save, Shield, UserCog } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import type { StudentData } from "./types"

type Props = { student: StudentData }

export function StudentSettings({ student }: Props) {
  const [profileVisible, setProfileVisible] = React.useState(true)
  const [emailNotifs, setEmailNotifs] = React.useState(true)
  const [smsNotifs, setSmsNotifs] = React.useState(false)
  const [docReminders, setDocReminders] = React.useState(true)
  const [savedMessage, setSavedMessage] = React.useState("")

  const handleSavePrefs = () => {
    setSavedMessage("Preferences saved for this session (frontend-only).")
    window.setTimeout(() => setSavedMessage(""), 3000)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-semibold tracking-tight">Settings</h2>
        <p className="text-sm text-muted-foreground">
          Manage basic account preferences. Backend actions are not enabled in this prototype.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="py-0">
          <CardHeader className="border-b px-5 py-4">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                <UserCog className="size-4" />
              </div>
              <div className="space-y-1">
                <CardTitle className="text-base">Account Information</CardTitle>
                <CardDescription>Read-only account details from your student record.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 px-5 py-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="settings-name">Full name</Label>
                <Input id="settings-name" value={student.personal.fullName} readOnly />
              </div>
              <div className="space-y-2">
                <Label htmlFor="settings-prn">PRN</Label>
                <Input id="settings-prn" value={student.admission.prn} readOnly />
              </div>
              <div className="space-y-2">
                <Label htmlFor="settings-official-email">Official email</Label>
                <Input id="settings-official-email" value={student.personal.officialEmail} readOnly />
              </div>
              <div className="space-y-2">
                <Label htmlFor="settings-mobile">Mobile number</Label>
                <Input id="settings-mobile" value={student.personal.mobileNumber} readOnly />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              To correct official record details, contact the admission/administration office.
            </p>
          </CardContent>
        </Card>

        <Card className="py-0">
          <CardHeader className="border-b px-5 py-4">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                <Eye className="size-4" />
              </div>
              <div className="space-y-1">
                <CardTitle className="text-base">Profile &amp; Notification Preferences</CardTitle>
                <CardDescription>UI-only toggles for this session.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-5 px-5 py-5">
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <Label htmlFor="pref-profile-visible" className="text-sm font-medium">Profile visibility</Label>
                <p className="text-xs text-muted-foreground">Show profile summary on the overview screen.</p>
              </div>
              <Switch id="pref-profile-visible" checked={profileVisible} onCheckedChange={setProfileVisible} />
            </div>
            <Separator />
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <Label htmlFor="pref-email" className="text-sm font-medium">Email notifications</Label>
                <p className="text-xs text-muted-foreground">Receive important updates by email.</p>
              </div>
              <Switch id="pref-email" checked={emailNotifs} onCheckedChange={setEmailNotifs} />
            </div>
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <Label htmlFor="pref-sms" className="text-sm font-medium">SMS notifications</Label>
                <p className="text-xs text-muted-foreground">Receive urgent reminders by SMS.</p>
              </div>
              <Switch id="pref-sms" checked={smsNotifs} onCheckedChange={setSmsNotifs} />
            </div>
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <Label htmlFor="pref-docs" className="text-sm font-medium">Document reminders</Label>
                <p className="text-xs text-muted-foreground">Remind me about missing documents.</p>
              </div>
              <Switch id="pref-docs" checked={docReminders} onCheckedChange={setDocReminders} />
            </div>
            <div className="flex items-center gap-3 pt-1">
              <Button onClick={handleSavePrefs}>
                <Save className="size-4" />
                Save preferences
              </Button>
              {savedMessage ? <p className="text-xs text-emerald-600">{savedMessage}</p> : null}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="py-0">
        <CardHeader className="border-b px-5 py-4">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
              <Shield className="size-4" />
            </div>
            <div className="space-y-1">
              <CardTitle className="text-base">Password &amp; Security</CardTitle>
              <CardDescription>UI-only password change form (no backend).</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 px-5 py-5">
          <Alert>
            <KeyRound className="size-4" />
            <AlertTitle>Password change not enabled</AlertTitle>
            <AlertDescription>
              This is a frontend prototype. The form below is for display only and does not change your password.
            </AlertDescription>
          </Alert>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="current-password">Current password</Label>
              <Input id="current-password" type="password" placeholder="Enter current password" disabled />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-password">New password</Label>
              <Input id="new-password" type="password" placeholder="Enter new password" disabled />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirm new password</Label>
              <Input id="confirm-password" type="password" placeholder="Confirm new password" disabled />
            </div>
          </div>
          <Button variant="outline" disabled>
            <KeyRound className="size-4" />
            Change password (disabled)
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
