"use client"

import { useEffect, useState } from "react"
import { storage, Medication } from "@/lib/storage"
import { AppLayout } from "@/components/layout/AppLayout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Pill, Clock, CheckCircle2, Circle } from "lucide-react"
import Link from "next/link"

export default function DashboardPage() {
  const [meds, setMeds] = useState<Medication[]>([])
  const [greeting, setGreeting] = useState("")

  useEffect(() => {
    setMeds(storage.getMedications())
    const hour = new Date().getHours()
    if (hour < 12) setGreeting("Good Morning")
    else if (hour < 18) setGreeting("Good Afternoon")
    else setGreeting("Good Evening")
  }, [])

  const sortedMeds = [...meds].sort((a, b) => a.time.localeCompare(b.time))
  const todayMedsCount = meds.length
  const user = storage.getUser()

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">{greeting}, {user?.name}</h1>
          <p className="text-muted-foreground">Here is your medicine schedule for today.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="border-none shadow-sm bg-primary text-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg opacity-90 font-medium">Daily Progress</CardTitle>
              <div className="text-3xl font-bold">Today</div>
            </CardHeader>
            <CardContent>
              <p className="text-sm opacity-80">{todayMedsCount} doses scheduled for today.</p>
            </CardContent>
          </Card>
          
          <Card className="border-none shadow-sm bg-secondary text-secondary-foreground">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg opacity-90 font-medium">Status</CardTitle>
              <div className="text-3xl font-bold">On Track</div>
            </CardHeader>
            <CardContent>
              <p className="text-sm opacity-80">Next dose: {sortedMeds[0]?.time || "No meds scheduled"}</p>
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm bg-white border border-border">
             <CardHeader className="pb-2">
              <CardTitle className="text-lg font-medium text-primary">Manage</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
               <Button asChild variant="outline" className="w-full">
                  <Link href="/medications">Update Schedule</Link>
               </Button>
            </CardContent>
          </Card>
        </div>

        <Card className="border-none shadow-sm overflow-hidden">
          <CardHeader className="bg-white border-b">
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary" />
              Upcoming Doses
            </CardTitle>
            <CardDescription>Timed list of medications for the next 24 hours</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {sortedMeds.length === 0 ? (
              <div className="p-12 text-center text-muted-foreground">
                <Pill className="h-12 w-12 mx-auto mb-4 opacity-20" />
                <p>Your medication list is currently empty.</p>
                <Button asChild variant="link" className="mt-2">
                  <Link href="/medications">Add your first medicine</Link>
                </Button>
              </div>
            ) : (
              <div className="divide-y">
                {sortedMeds.map((med) => (
                  <div key={med.id} className="flex items-center p-6 hover:bg-muted/30 transition-colors group">
                    <div className="h-12 w-12 rounded-xl bg-accent flex items-center justify-center text-secondary mr-6 group-hover:scale-110 transition-transform">
                      <Pill className="h-6 w-6" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-bold text-lg text-primary">{med.name}</h4>
                      <p className="text-muted-foreground">{med.dosage}</p>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center justify-end text-xl font-bold text-primary mb-1">
                        <Clock className="h-4 w-4 mr-2" />
                        {med.time}
                      </div>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-accent text-secondary">
                        Scheduled
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}