
"use client"

import { useMemoFirebase, useUser, useCollection, useDoc, useFirestore } from "@/firebase"
import { AppLayout } from "@/components/layout/AppLayout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { collection, query, where, doc, addDoc, getDocs, deleteDoc, writeBatch } from "firebase/firestore"
import { Pill, Clock, Users, Plus, ArrowRight, Loader2, UserCircle, Hash, BellRing, Info, Trash2, Volume2 } from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"
import { toast } from "@/hooks/use-toast"
import * as Tone from "tone"

export default function DashboardPage() {
  const { user, isUserLoading } = useUser()
  const db = useFirestore()
  const [patientSessionId, setPatientSessionId] = useState<string | null>(null)
  const [isDemoLoading, setIsDemoLoading] = useState(false)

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

  const handleTestAudio = async () => {
    try {
      await Tone.start()
      const synth = new Tone.Synth().toDestination()
      synth.triggerAttackRelease("C4", "8n")
      toast({ title: "Audio Unlocked", description: "You should hear a brief beep. Notifications will now sound." })
    } catch (e) {
      toast({ variant: "destructive", title: "Audio Error", description: "Browser blocked the audio." })
    }
  }

  const handleAddDemoMed = async () => {
    if (!db || !user) {
      toast({ variant: "destructive", title: "Error", description: "Authentication required." })
      return
    }
    
    // Explicitly start Tone context on user interaction
    try {
      if (Tone.getContext().state !== "running") {
        await Tone.start()
      }
    } catch (e) {
      console.error("Tone start failed", e)
    }
    
    setIsDemoLoading(true)
    const now = new Date()
    const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`
    
    const patientId = targetPatientId || user.uid
    const staffId = hiProfile ? user.uid : (patientProfile?.hospitalInchargeId || user.uid)

    try {
      // Add 2 medicines for the CURRENT minute
      const medA = {
        patientId: patientId,
        hospitalInchargeId: staffId,
        medicineName: "Demo Medication A (Tablet)",
        dosage: "500mg",
        tabletCount: 1,
        scheduledTimes: [hhmm],
        frequency: "demo",
        startDate: new Date().toISOString().split('T')[0],
        isActive: true,
        lastModifiedDate: new Date().toISOString()
      }
      
      const medB = {
        patientId: patientId,
        hospitalInchargeId: staffId,
        medicineName: "Demo Medication B (Capsule)",
        dosage: "100mg",
        tabletCount: 2,
        scheduledTimes: [hhmm],
        frequency: "demo",
        startDate: new Date().toISOString().split('T')[0],
        isActive: true,
        lastModifiedDate: new Date().toISOString()
      }

      await addDoc(collection(db, "medicineSchedules"), medA)
      await addDoc(collection(db, "medicineSchedules"), medB)

    } catch (e: any) {
      toast({ variant: "destructive", title: "Demo Failed", description: "Could not add demo medicines." })
    } finally {
      setIsDemoLoading(false)
    }
  }

  const handleClearDemoMeds = async () => {
    if (!db || !user) return
    setIsDemoLoading(true)
    try {
      const q = query(collection(db, "medicineSchedules"), where("frequency", "==", "demo"))
      const snapshot = await getDocs(q)
      const batch = writeBatch(db)
      snapshot.docs.forEach((doc) => batch.delete(doc.ref))
      await batch.commit()
      toast({ title: "Demo Cleared", description: "All test medications removed." })
    } catch (e: any) {
      toast({ variant: "destructive", title: "Clear Failed", description: e.message })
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

  if (hiProfile) {
    return (
      <AppLayout>
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-headline font-bold text-primary">Staff Dashboard</h1>
              <p className="text-muted-foreground">Managing {managedPatients?.length || 0} registered patients.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={handleTestAudio} variant="outline" className="h-12">
                 <Volume2 className="h-4 w-4 mr-2" /> Test Audio
              </Button>
              <Button onClick={handleClearDemoMeds} disabled={isDemoLoading} variant="ghost" className="text-destructive hover:bg-destructive/10 h-12">
                 <Trash2 className="h-4 w-4 mr-2" /> Clear Demos
              </Button>
              <Button onClick={handleAddDemoMed} disabled={isDemoLoading} variant="outline" className="border-secondary text-secondary hover:bg-secondary/10 h-12 px-6">
                 {isDemoLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <BellRing className="h-4 w-4 mr-2" />} Demo: Notify 2 Meds Now
              </Button>
              <Button asChild className="bg-secondary text-secondary-foreground hover:bg-secondary/90 shadow-sm h-12">
                <Link href="/patients/add"><Plus className="h-5 w-5 mr-2" /> Add New Patient</Link>
              </Button>
            </div>
          </div>
          
          <div className="p-4 bg-primary/5 rounded-2xl border border-primary/10 flex items-start gap-3 text-sm text-primary/80">
            <Info className="h-5 w-5 shrink-0 text-secondary" />
            <p>Click <b>"Demo: Notify 2 Meds Now"</b> to instantly schedule two test medications for the current minute. The alert chime will play and the medication list will display until you click "Stop Sound". Use "Test Audio" if you don't hear anything.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {managedPatients?.map((p) => (
              <Card key={p.id} className="border-none shadow-sm hover:shadow-md transition-all group overflow-hidden">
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
                   <Button asChild variant="outline" size="sm" className="w-full bg-white hover:bg-secondary hover:text-white transition-all">
                      <Link href={`/patients/${p.id}`}>Manage Schedule <ArrowRight className="ml-2 h-4 w-4" /></Link>
                   </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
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
          <div className="flex gap-2">
            <Button onClick={handleTestAudio} variant="outline" className="h-12">
               <Volume2 className="h-4 w-4 mr-2" /> Test Audio
            </Button>
            <Button onClick={handleClearDemoMeds} disabled={isDemoLoading} variant="ghost" className="text-destructive hover:bg-destructive/10 h-12">
               <Trash2 className="h-4 w-4 mr-2" /> Clear Demos
            </Button>
            <Button onClick={handleAddDemoMed} disabled={isDemoLoading} className="bg-accent text-accent-foreground border border-secondary/20 hover:bg-secondary hover:text-white transition-all shadow-sm h-12 px-6">
              {isDemoLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <BellRing className="h-4 w-4 mr-2" />}
              Demo: Notify 2 Meds Now
            </Button>
          </div>
        </div>
        
        <div className="p-4 bg-primary/5 rounded-2xl border border-primary/10 flex items-start gap-3 text-sm text-primary/80 shadow-sm">
          <Info className="h-5 w-5 shrink-0 text-secondary" />
          <p>Click <b>"Demo: Notify 2 Meds Now"</b> to instantly test the medicine alerts for the current minute. The notification and chime will stay active until you click "Stop Sound".</p>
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
    </AppLayout>
  )
}
