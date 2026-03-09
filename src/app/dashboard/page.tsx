
"use client"

import { useMemoFirebase, useUser, useCollection, useDoc } from "@/firebase"
import { AppLayout } from "@/components/layout/AppLayout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { collection, query, where, doc } from "firebase/firestore"
import { Pill, Clock, Users, Plus, ArrowRight, Loader2, UserCircle } from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"

export default function DashboardPage() {
  const { user, isUserLoading } = useUser()
  const [patientSessionId, setPatientSessionId] = useState<string | null>(null)

  // Retrieve patient ID from local storage if logged in anonymously
  useEffect(() => {
    if (typeof window !== "undefined") {
      setPatientSessionId(localStorage.getItem("mediremind_patient_id"))
    }
  }, [])
  
  // Check if current user is an HI
  const hiRef = useMemoFirebase(() => user ? doc(collection(process.env.NEXT_PUBLIC_FIRESTORE_DB || "hospitalIncharges"), user.uid) : null, [user])
  const { data: hiProfile, isLoading: isHiLoading } = useDoc(hiRef)

  // If HI, list patients they manage
  const patientsQuery = useMemoFirebase(() => {
    if (!user || !hiProfile) return null
    return query(collection(process.env.NEXT_PUBLIC_FIRESTORE_DB || "patients"), where("hospitalInchargeId", "==", user.uid))
  }, [user, hiProfile])
  const { data: managedPatients, isLoading: isPatientsLoading } = useCollection(patientsQuery)

  // If Patient (anonymous or specific UID), find their profile and meds
  // Note: For MVP we use the stored patientSessionId if UID doesn't match a patient doc
  const targetPatientId = hiProfile ? null : (patientSessionId || user?.uid)
  
  const patientProfileRef = useMemoFirebase(() => targetPatientId ? doc(collection(process.env.NEXT_PUBLIC_FIRESTORE_DB || "patients"), targetPatientId) : null, [targetPatientId])
  const { data: patientProfile, isLoading: isPatientProfileLoading } = useDoc(patientProfileRef)

  const medsQuery = useMemoFirebase(() => {
    if (!targetPatientId || hiProfile) return null
    return query(collection(process.env.NEXT_PUBLIC_FIRESTORE_DB || "medicineSchedules"), where("patientId", "==", targetPatientId))
  }, [targetPatientId, hiProfile])
  const { data: patientMeds } = useCollection(medsQuery)

  if (isUserLoading || isHiLoading || isPatientsLoading || isPatientProfileLoading) {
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
            <Button asChild className="bg-secondary text-secondary-foreground hover:bg-secondary/90 shadow-sm">
              <Link href="/patients/add">
                <Plus className="h-5 w-5 mr-2" /> Add Patient
              </Link>
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {managedPatients?.map((p) => (
              <Card key={p.id} className="border-none shadow-sm hover:shadow-md transition-all overflow-hidden group">
                <CardHeader className="flex flex-row items-center gap-4 pb-4">
                  <div className="h-14 w-14 rounded-2xl overflow-hidden bg-muted flex items-center justify-center">
                    {p.pictureUrl ? (
                      <img src={p.pictureUrl} alt={p.name} className="h-full w-full object-cover" />
                    ) : (
                      <UserCircle className="h-8 w-8 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-lg truncate group-hover:text-secondary transition-colors">{p.name}</CardTitle>
                    <CardDescription className="font-mono text-xs">ID: {p.id}</CardDescription>
                  </div>
                </CardHeader>
                <CardContent className="pt-2 bg-muted/20">
                   <Button asChild variant="outline" size="sm" className="w-full bg-white hover:bg-secondary hover:text-white transition-all">
                      <Link href={`/patients/${p.id}`}>
                        View Schedule <ArrowRight className="ml-2 h-4 w-4" />
                      </Link>
                   </Button>
                </CardContent>
              </Card>
            ))}
            {managedPatients?.length === 0 && (
              <div className="col-span-full py-24 text-center bg-white rounded-3xl border-2 border-dashed border-muted shadow-inner">
                <Users className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-20" />
                <h3 className="text-xl font-bold text-primary/60">No patients yet</h3>
                <p className="text-muted-foreground max-w-xs mx-auto">Register patients to start managing their medication timings.</p>
                <Button asChild className="mt-6 bg-primary" variant="outline">
                   <Link href="/patients/add">Get Started</Link>
                </Button>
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
        <div className="flex items-center gap-4">
           <div className="h-20 w-20 rounded-3xl overflow-hidden bg-white shadow-sm flex items-center justify-center p-1">
              {patientProfile?.pictureUrl ? (
                <img src={patientProfile.pictureUrl} alt={patientProfile.name} className="h-full w-full object-cover rounded-2xl" />
              ) : (
                <UserCircle className="h-12 w-12 text-primary" />
              )}
           </div>
           <div>
             <h1 className="text-3xl font-headline font-bold text-primary">Welcome, {patientProfile?.name || "Patient"}</h1>
             <p className="text-muted-foreground">Your unique access ID: <span className="font-mono font-bold text-secondary">{targetPatientId}</span></p>
           </div>
        </div>

        <Card className="border-none shadow-md overflow-hidden bg-white rounded-3xl">
          <CardHeader className="bg-accent/50 border-b border-accent">
            <CardTitle className="flex items-center gap-2 text-primary">
              <Clock className="h-6 w-6 text-secondary" />
              Daily Medication Schedule
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {patientMeds?.length === 0 ? (
              <div className="p-20 text-center text-muted-foreground">
                <Pill className="h-16 w-16 mx-auto mb-4 opacity-10" />
                <p className="text-lg">Your medication list is currently empty.</p>
                <p className="text-sm">Please contact your doctor if this is unexpected.</p>
              </div>
            ) : (
              <div className="divide-y divide-muted/50">
                {patientMeds?.sort((a,b) => a.scheduledTimes[0].localeCompare(b.scheduledTimes[0])).map((med) => (
                  <div key={med.id} className="flex items-center p-6 hover:bg-accent/30 transition-all group">
                    <div className="h-14 w-14 rounded-2xl bg-white shadow-sm flex items-center justify-center text-secondary mr-6 group-hover:scale-110 transition-transform">
                      <Pill className="h-7 w-7" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-bold text-xl text-primary">{med.medicineName}</h4>
                      <p className="text-muted-foreground text-sm flex items-center gap-2">
                        <span className="bg-secondary/10 text-secondary px-2 py-0.5 rounded-md font-medium">{med.dosage}</span>
                        <span>•</span>
                        <span>{med.frequency}</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center justify-end text-2xl font-bold text-primary">
                        <Clock className="h-5 w-5 mr-2 text-secondary" />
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
