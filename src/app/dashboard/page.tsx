"use client"

import { useMemoFirebase, useUser, useCollection, useDoc, useFirestore } from "@/firebase"
import { AppLayout } from "@/components/layout/AppLayout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { collection, query, where, doc, addDoc } from "firebase/firestore"
import { Pill, Clock, Users, Plus, ArrowRight, Loader2, UserCircle, Hash, BellRing, Info } from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"
import { toast } from "@/hooks/use-toast"

export default function DashboardPage() {
  const { user, isUserLoading } = useUser()
  const db = useFirestore()
  const [patientSessionId, setPatientSessionId] = useState<string | null>(null)
  const [isDemoLoading, setIsDemoLoading] = useState(false)

  // Retrieve patient ID from local storage if logged in via name/ID flow
  useEffect(() => {
    if (typeof window !== "undefined") {
      setPatientSessionId(localStorage.getItem("mediremind_patient_id"))
    }
  }, [])
  
  // Check if current user is an HI
  const hiRef = useMemoFirebase(() => user ? doc(db, "hospitalIncharges", user.uid) : null, [user, db])
  const { data: hiProfile, isLoading: isHiLoading } = useDoc(hiRef)

  // If HI, list patients they manage
  const patientsQuery = useMemoFirebase(() => {
    if (!user || !hiProfile || !db) return null
    return query(collection(db, "patients"), where("hospitalInchargeId", "==", user.uid))
  }, [user, hiProfile, db])
  const { data: managedPatients, isLoading: isPatientsLoading } = useCollection(patientsQuery)

  // Determine which patient ID to use for the view (logged in UID or session ID)
  const targetPatientId = hiProfile ? null : (patientSessionId || user?.uid)
  
  const patientProfileRef = useMemoFirebase(() => (targetPatientId && db && user) ? doc(db, "patients", targetPatientId) : null, [targetPatientId, db, user])
  const { data: patientProfile, isLoading: isPatientProfileLoading } = useDoc(patientProfileRef)

  const medsQuery = useMemoFirebase(() => {
    if (!user || !targetPatientId || hiProfile || !db) return null
    return query(collection(db, "medicineSchedules"), where("patientId", "==", targetPatientId))
  }, [user, targetPatientId, hiProfile, db])
  const { data: patientMeds } = useCollection(medsQuery)

  const handleAddDemoMed = async () => {
    if (!db || !user || !targetPatientId) {
      toast({ variant: "destructive", title: "Error", description: "You must be logged in as a patient to use the Demo button." })
      return
    }
    
    setIsDemoLoading(true)
    const now = new Date()
    const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`
    
    try {
      await addDoc(collection(db, "medicineSchedules"), {
        patientId: targetPatientId,
        hospitalInchargeId: patientProfile?.hospitalInchargeId || "demo-staff",
        medicineName: "Demo Vitamin C",
        dosage: "1000mg",
        tabletCount: 2,
        scheduledTimes: [hhmm],
        frequency: "daily",
        startDate: new Date().toISOString().split('T')[0],
        isActive: true,
        lastModifiedDate: new Date().toISOString()
      })
      toast({ 
        title: "Demo Medicine Added!", 
        description: `Scheduled for ${hhmm}. The alert chime will play within 60 seconds.`,
      })
    } catch (e: any) {
      toast({ variant: "destructive", title: "Demo Failed", description: e.message })
    } finally {
      setIsDemoLoading(false)
    }
  }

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
              <h1 className="text-3xl font-headline font-bold text-primary">Staff Dashboard: {hiProfile.name}</h1>
              <p className="text-muted-foreground">Managing {managedPatients?.length || 0} registered patients.</p>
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
                    <CardDescription className="font-mono text-xs">Access ID: {p.id}</CardDescription>
                  </div>
                </CardHeader>
                <CardContent className="pt-2 bg-muted/20">
                   <Button asChild variant="outline" size="sm" className="w-full bg-white hover:bg-secondary hover:text-white transition-all">
                      <Link href={`/patients/${p.id}`}>
                        Manage Schedule <ArrowRight className="ml-2 h-4 w-4" />
                      </Link>
                   </Button>
                </CardContent>
              </Card>
            ))}
            {managedPatients?.length === 0 && (
              <div className="col-span-full py-24 text-center bg-white rounded-3xl border-2 border-dashed border-muted shadow-inner">
                <Users className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-20" />
                <h3 className="text-xl font-bold text-primary/60">No patients registered</h3>
                <p className="text-muted-foreground max-w-xs mx-auto">Register patients to start managing their medication schedules.</p>
                <Button asChild className="mt-6 bg-primary" variant="outline">
                   <Link href="/patients/add">Register First Patient</Link>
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
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
              <p className="text-muted-foreground">Your Access ID: <span className="font-mono font-bold text-secondary">{targetPatientId}</span></p>
            </div>
          </div>
          
          <Button 
            onClick={handleAddDemoMed} 
            disabled={isDemoLoading}
            className="bg-accent text-accent-foreground border border-secondary/20 hover:bg-secondary hover:text-white transition-all shadow-sm"
          >
            {isDemoLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <BellRing className="h-4 w-4 mr-2" />}
            Demo: Notify Me Now
          </Button>
        </div>

        <div className="p-4 bg-primary/5 rounded-2xl border border-primary/10 flex items-start gap-3 text-sm text-primary/80">
          <Info className="h-5 w-5 shrink-0 text-secondary" />
          <p>Click the <b>"Demo: Notify Me Now"</b> button above to schedule a test vitamin for the current minute and hear the notification chime.</p>
        </div>

        <Card className="border-none shadow-md overflow-hidden bg-white rounded-3xl">
          <CardHeader className="bg-accent/50 border-b border-accent">
            <CardTitle className="flex items-center gap-2 text-primary">
              <Clock className="h-6 w-6 text-secondary" />
              Your Medication Schedule
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {patientMeds?.length === 0 ? (
              <div className="p-20 text-center text-muted-foreground">
                <Pill className="h-16 w-16 mx-auto mb-4 opacity-10" />
                <p className="text-lg">No medications found in your record.</p>
                <p className="text-sm">Please check with your hospital staff if you believe this is an error.</p>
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
                      <p className="text-muted-foreground text-sm flex items-center gap-3">
                        <span className="bg-secondary/10 text-secondary px-2 py-0.5 rounded-md font-medium">{med.dosage}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1 font-bold text-secondary">
                          <Hash className="h-3 w-3" /> {med.tabletCount || 1} unit(s)
                        </span>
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