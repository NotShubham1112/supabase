"use client"

import * as React from "react"
import { toast } from "sonner"
import { Armchair } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { examDepartments } from "@/components/examination-dashboard/exam-data"

type Room = { id: string; name: string; capacity: number; block: string; allotted: number; status: "Available" | "Partial" | "Full" }

const initialRooms: Room[] = [
  { id: "r1", name: "Hall A-101", capacity: 60, block: "Block A", allotted: 0, status: "Available" },
  { id: "r2", name: "Hall A-102", capacity: 60, block: "Block A", allotted: 0, status: "Available" },
  { id: "r3", name: "Hall B-201", capacity: 40, block: "Block B", allotted: 0, status: "Available" },
  { id: "r4", name: "Hall B-202", capacity: 40, block: "Block B", allotted: 0, status: "Available" },
  { id: "r5", name: "Lab C-301", capacity: 30, block: "Block C", allotted: 0, status: "Available" },
]

export default function ExamSeatAllotmentPage() {
  const [dept, setDept] = React.useState(examDepartments[0].slug)
  const [rooms, setRooms] = React.useState<Room[]>(initialRooms)

  function allocate(roomId: string) {
    setRooms((prev) => prev.map((r) => {
      if (r.id !== roomId) return r
      const allotted = Math.min(r.capacity, r.allotted + 10)
      const status: Room["status"] = allotted === 0 ? "Available" : allotted >= r.capacity ? "Full" : "Partial"
      return { ...r, allotted, status }
    }))
    toast.success("Seats allocated to selected room.")
  }

  function autoAllot() {
    setRooms((prev) => prev.map((r, i) => {
      const allotted = i < 3 ? r.capacity : 0
      return { ...r, allotted, status: allotted >= r.capacity ? "Full" : allotted > 0 ? "Partial" : "Available" }
    }))
    toast.success(`Auto-allotment completed for ${examDepartments.find((d) => d.slug === dept)?.short}.`)
  }

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Exam Seat Allotment</h1>
        <p className="text-sm text-muted-foreground">Allocate exam seats and rooms for departments.</p>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <CardTitle>Room Allocation</CardTitle>
            <CardDescription>Select a department and allocate available rooms.</CardDescription>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Select value={dept} onValueChange={(v) => v && setDept(v)}>
              <SelectTrigger className="w-full sm:w-[260px]"><SelectValue placeholder="Department" /></SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {examDepartments.map((d) => <SelectItem key={d.slug} value={d.slug}>{d.name}</SelectItem>)}
                </SelectGroup>
              </SelectContent>
            </Select>
            <Button onClick={autoAllot}><Armchair className="size-4" />Auto Allot</Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader className="bg-muted">
                <TableRow>
                  <TableHead>Room</TableHead>
                  <TableHead>Block</TableHead>
                  <TableHead>Capacity</TableHead>
                  <TableHead>Allotted</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rooms.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{r.name}</TableCell>
                    <TableCell>{r.block}</TableCell>
                    <TableCell>{r.capacity}</TableCell>
                    <TableCell>{r.allotted}</TableCell>
                    <TableCell>
                      <Badge variant={r.status === "Full" ? "secondary" : r.status === "Partial" ? "outline" : "outline"}>{r.status}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" disabled={r.status === "Full"} onClick={() => allocate(r.id)}>Allocate</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
