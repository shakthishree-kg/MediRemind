"use client"

import { useMemoFirebase, useUser, useCollection, useDoc } from "@/firebase"
import { AppLayout } from "@/components/layout/AppLayout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { collection, query, where, doc } from "firebase/firestore"
import { Pill, Clock, Users, Plus, ArrowRight, Loader2 } from "lucide-react"
import Link from "next/link"

export default function DashboardPage() {
  const { user, isUserLoading } = useUser()
  
  // Check if current user is an HI
  const hiRef = useMemoFirebase(() => user ? doc(collection(process.env.NEXT_PUBLIC_FIRESTORE_DB || "hospitalIncharges"), user.uid) : null, [user])
  const { data: hiProfile, isLoading: isHiLoading } = useDoc(hiRef)

  // If HI, list patients they manage
  const patientsQuery = useMemoFirebase(() => {
    if (!user || !hiProfile) return null
    return query(collection(process.env.NEXT_PUBLIC_FIRESTORE_DB || "patients"), where("hospitalInchargeId", "==", user.uid))
  }, [user, hiProfile])
  const { data: managedPatients, isLoading: isPatientsLoading } = useCollection(patientsQuery)

  // If Patient, find their profile and meds
  const patientProfileRef = useMemoFirebase(() => user && !hiProfile ? doc(collection(process.env.NEXT_PUBLIC_FIRESTORE_DB || "patients"), user.uid) : null, [user, hiProfile])
  const { data: patientProfile } = useDoc(patientProfileRef)

  const medsQuery = useMemoFirebase(() => {
    if (!user || hiProfile) return null
    return query(collection(process.env.NEXT_PUBLIC_FIRESTORE_DB || "medicineSchedules"), where("patientId", "==", user.uid))
  }, [user, hiProfile])
  const { data: patientMeds } = useCollection(medsQuery)

  if (isUserLoading || isHiLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    )
  }

  // Hospital Incharge Dashboard
  if (hiProfile) {
    return (
      <AppLayout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-headline font-bold text-primary">HI Dashboard: {hiProfile.name}</h1>
              <p className="text-muted-foreground">Managing {managedPatients?.length || 0} active patients.</p>
            </div>
            <Button asChild className="bg-secondary text-secondary-foreground hover:bg-secondary/90">
              <Link href="/patients/add">
                <Plus className="h-5 w-5 mr-2" /> Add Patient
              </Link>
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {managedPatients?.map((p) => (
              <Card key={p.id} className="border-none shadow-sm hover:shadow-md transition-shadow">
                <CardHeader className="flex flex-row items-center gap-4 pb-2">
                  <div className="h-12 w-12 rounded-full overflow-hidden bg-muted">
                    <img src={p.pictureUrl || `https://picsum.photos/seed/${p.id}/100`} alt={p.name} />
                  </div>
                  <div>
                    <CardTitle className="text-lg">{p.name}</CardTitle>
                    <CardDescription>ID: {p.id}</CardDescription>
                  </div>
                </CardHeader>
                <CardContent className="pt-2">
                   <Button asChild variant="outline" size="sm" className="w-full">
                      <Link href={`/patients/${p.id}`}>
                        View Schedule <ArrowRight className="ml-2 h-4 w-4" />
                      </Link>
                   </Button>
                </CardContent>
              </Card>
            ))}
            {managedPatients?.length === 0 && (
              <div className="col-span-full py-20 text-center bg-white rounded-xl border-2 border-dashed">
                <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-20" />
                <p className="text-muted-foreground">No patients registered under your account yet.</p>
              </div>
            )}
          </div>
        </div>
      </AppLayout>
    )
  }

  // Patient Dashboard
  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary">Welcome, {patientProfile?.name || "Patient"}</h1>
          <p className="text-muted-foreground">Here is your medicine schedule for today.</p>
        </div>

        <Card className="border-none shadow-sm overflow-hidden">
          <CardHeader className="bg-white border-b">
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary" />
              Upcoming Doses
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {patientMeds?.length === 0 ? (
              <div className="p-12 text-center text-muted-foreground">
                <Pill className="h-12 w-12 mx-auto mb-4 opacity-20" />
                <p>Your medication list is currently empty.</p>
              </div>
            ) : (
              <div className="divide-y">
                {patientMeds?.sort((a,b) => a.scheduledTimes[0].localeCompare(b.scheduledTimes[0])).map((med) => (
                  <div key={med.id} className="flex items-center p-6 hover:bg-muted/30 transition-colors group">
                    <div className="h-12 w-12 rounded-xl bg-accent flex items-center justify-center text-secondary mr-6">
                      <Pill className="h-6 w-6" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-bold text-lg text-primary">{med.medicineName}</h4>
                      <p className="text-muted-foreground">{med.dosage}</p>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center justify-end text-xl font-bold text-primary">
                        <Clock className="h-4 w-4 mr-2" />
                        {med.scheduledTimes[0]}
                      </div>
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
