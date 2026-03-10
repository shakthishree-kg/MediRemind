
"use client"

import { useMemoFirebase, useUser, useCollection, useDoc, useFirestore } from "@/firebase"
import { AppLayout } from "@/components/layout/AppLayout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { collection, query, where, doc, addDoc, getDocs, deleteDoc } from "firebase/firestore"
import { Pill, Clock, Plus, ArrowRight, Loader2, UserCircle, Hash, Volume2, Trash2, Zap } from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"
import { toast } from "@/hooks/use-toast"
import * as Tone from "tone"

export default function DashboardPage() {
  const { user, isUserLoading } = useUser()
  const db = useFirestore()
  const [patientSessionId, setPatientSessionId] = useState<string | null>(null)

  useEffect(() => {
    if (typeof window !== "undefined") {
      setPatientSessionId(localStorage.getItem("mediremind_patient_id"))
    }
  }, [])
  
  const hiRef = useMemoFirebase(() => user ? doc(db, "hospitalIncharges", user.uid) : null, [user, db])
  const { data: hiProfile, isLoading: isHiLoading } = useDoc(hiRef)

  const patientsQuery = useMemoFirebase(() => {
    if (!user || !hiProfile || !db) return null
    return query(collection(db, "patients"), where("hospitalInchargeId", "==", user.uid))
  }, [user, hiProfile, db])
  const { data: managedPatients, isLoading: isPatientsLoading } = useCollection(patientsQuery)

  const targetPatientId = hiProfile ? null : (patientSessionId || user?.uid)
  
  const patientProfileRef = useMemoFirebase(() => (targetPatientId && db) ? doc(db, "patients", targetPatientId) : null, [targetPatientId, db])
  const { data: patientProfile, isLoading: isPatientProfileLoading } = useDoc(patientProfileRef)

  const medsQuery = useMemoFirebase(() => {
    if (!targetPatientId || hiProfile || !db) return null
    return query(collection(db, "medicineSchedules"), where("patientId", "==", targetPatientId))
  }, [targetPatientId, hiProfile, db])
  const { data: patientMeds } = useCollection(medsQuery)

  const handleTriggerDemo = async () => {
    if (!user || !db) return
    
    // Unlock audio context
    await Tone.start()
    
    const now = new Date()
    const currentHHMM = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`
    const pid = targetPatientId || "demo-patient"

    try {
      // Add two demo medications for the current minute
      const demoMeds = [
        { name: "Demo Vitamin C", dosage: "500mg", count: 1 },
        { name: "Demo Ibuprofen", dosage: "200mg", count: 2 }
      ]

      for (const med of demoMeds) {
        await addDoc(collection(db, "medicineSchedules"), {
          patientId: pid,
          hospitalInchargeId: user.uid,
          medicineName: med.name,
          dosage: med.dosage,
          tabletCount: med.count,
          scheduledTimes: [currentHHMM],
          frequency: "daily",
          startDate: new Date().toISOString().split('T')[0],
          isActive: true,
          lastModifiedDate: new Date().toISOString(),
          isDemo: true
        })
      }

      toast({
        title: "Demo Started",
        description: `Alarm will trigger at ${currentHHMM} with 2 medicines.`,
      })
    } catch (e: any) {
      toast({ variant: "destructive", title: "Demo Failed", description: e.message })
    }
  }

  const handleClearDemos = async () => {
    if (!db) return
    try {
      const q = query(collection(db, "medicineSchedules"), where("isDemo", "==", true))
      const snapshot = await getDocs(q)
      const deletePromises = snapshot.docs.map(d => deleteDoc(d.ref))
      await Promise.all(deletePromises)
      toast({ title: "Demos Cleared", description: "All test data removed." })
    } catch (e: any) {
      toast({ variant: "destructive", title: "Clear Failed", description: e.message })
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

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Demo Controls Section */}
        <Card className="border-none shadow-sm bg-accent/30 rounded-3xl overflow-hidden border border-secondary/20">
          <CardContent className="p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-secondary rounded-xl">
                <Zap className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="font-bold text-primary">Demo Mode</p>
                <p className="text-xs text-muted-foreground">Test the alarm sound and medication list alerts.</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleTriggerDemo} className="bg-primary hover:bg-primary/90 rounded-xl h-10 px-4 gap-2">
                <Volume2 className="h-4 w-4" /> Trigger Alarm Now
              </Button>
              <Button variant="outline" onClick={handleClearDemos} className="bg-white hover:bg-destructive/10 text-destructive border-destructive/20 rounded-xl h-10 px-4 gap-2">
                <Trash2 className="h-4 w-4" /> Clear Demos
              </Button>
            </div>
          </CardContent>
        </Card>

        {hiProfile ? (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-headline font-bold text-primary">Staff Dashboard</h1>
                <p className="text-muted-foreground">Managing {managedPatients?.length || 0} registered patients.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button asChild className="bg-secondary text-secondary-foreground hover:bg-secondary/90 shadow-sm h-12 px-6 rounded-xl">
                  <Link href="/patients/add"><Plus className="h-5 w-5 mr-2" /> Add New Patient</Link>
                </Button>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {managedPatients?.map((p) => (
                <Card key={p.id} className="border-none shadow-sm hover:shadow-md transition-all group overflow-hidden rounded-2xl">
                  <CardHeader className="flex flex-row items-center gap-4 pb-4">
                    <div className="h-14 w-14 rounded-2xl overflow-hidden bg-muted flex items-center justify-center border shadow-sm">
                      {p.pictureUrl ? <img src={p.pictureUrl} alt={p.name} className="h-full w-full object-cover" /> : <UserCircle className="h-8 w-8 text-muted-foreground" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-lg truncate group-hover:text-secondary transition-colors">{p.name}</CardTitle>
                      <CardDescription className="font-mono text-xs">ID: {p.id}</CardDescription>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-2 bg-muted/20">
                     <Button asChild variant="outline" size="sm" className="w-full bg-white hover:bg-secondary hover:text-white transition-all rounded-xl">
                        <Link href={`/patients/${p.id}`}>Manage Schedule <ArrowRight className="ml-2 h-4 w-4" /></Link>
                     </Button>
                  </CardContent>
                </Card>
              ))}
              {managedPatients?.length === 0 && (
                <div className="col-span-full p-20 text-center text-muted-foreground border-2 border-dashed rounded-3xl">
                  <UserCircle className="h-12 w-12 mx-auto mb-4 opacity-20" />
                  <p>No patients registered yet. Click "Add New Patient" to get started.</p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="h-20 w-20 rounded-3xl overflow-hidden bg-white shadow-sm flex items-center justify-center p-1 border">
                    {patientProfile?.pictureUrl ? <img src={patientProfile.pictureUrl} alt={patientProfile.name} className="h-full w-full object-cover rounded-2xl" /> : <UserCircle className="h-12 w-12 text-primary" />}
                </div>
                <div>
                  <h1 className="text-3xl font-headline font-bold text-primary">Welcome, {patientProfile?.name || "Patient"}</h1>
                  <p className="text-muted-foreground font-medium">Access ID: <span className="font-mono font-bold text-secondary">{targetPatientId}</span></p>
                </div>
              </div>
            </div>
            
            <Card className="border-none shadow-md overflow-hidden bg-white rounded-3xl">
              <CardHeader className="bg-accent/50 border-b border-accent">
                <CardTitle className="flex items-center gap-2 text-primary">
                  <Clock className="h-6 w-6 text-secondary" />
                  Your Medication Schedule
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {(!patientMeds || patientMeds.length === 0) ? (
                  <div className="p-20 text-center text-muted-foreground">
                    <Pill className="h-16 w-16 mx-auto mb-4 opacity-10" />
                    <p className="text-lg">No medications found in your record.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-muted/50">
                    {patientMeds.sort((a,b) => (a.scheduledTimes?.[0] || "").localeCompare(b.scheduledTimes?.[0] || "")).map((med) => (
                      <div key={med.id} className="flex items-center p-6 hover:bg-accent/30 transition-all group">
                        <div className="h-14 w-14 rounded-2xl bg-white shadow-sm flex items-center justify-center text-secondary mr-6 group-hover:scale-110 transition-transform border">
                          <Pill className="h-7 w-7" />
                        </div>
                        <div className="flex-1">
                          <h4 className="font-bold text-xl text-primary">{med.medicineName}</h4>
                          <p className="text-muted-foreground text-sm flex items-center gap-3">
                            <span className="bg-secondary/10 text-secondary px-2 py-0.5 rounded-md font-bold">{med.dosage}</span>
                            <span>•</span>
                            <span className="flex items-center gap-1 font-bold text-primary"><Hash className="h-3 w-3" /> {med.tabletCount || 1} unit(s)</span>
                          </p>
                        </div>
                        <div className="text-right font-bold text-2xl text-primary flex items-center">
                          <Clock className="h-5 w-5 mr-2 text-secondary" />
                          {med.scheduledTimes?.[0]}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </AppLayout>
  )
}
