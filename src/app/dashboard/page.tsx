"use client"

import { useMemoFirebase, useUser, useCollection, useDoc, useFirestore } from "@/firebase"
import { AppLayout } from "@/components/layout/AppLayout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { collection, query, where, doc, getDocs, deleteDoc } from "firebase/firestore"
import { Pill, Clock, Plus, ArrowRight, Loader2, UserCircle, Hash, Trash2, BellRing, ShieldCheck, UtensilsCrossed } from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"
import { toast } from "@/hooks/use-toast"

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

  const targetPatientId = user ? (hiProfile ? null : (patientSessionId || user.uid)) : null
  
  const patientProfileRef = useMemoFirebase(() => (targetPatientId && db && user) ? doc(db, "patients", targetPatientId) : null, [targetPatientId, db, user])
  const { data: patientProfile, isLoading: isPatientProfileLoading } = useDoc(patientProfileRef)

  const inchargeRef = useMemoFirebase(() => (patientProfile?.hospitalInchargeId && db) ? doc(db, "hospitalIncharges", patientProfile.hospitalInchargeId) : null, [patientProfile?.hospitalInchargeId, db])
  const { data: assignedIncharge } = useDoc(inchargeRef)

  const medsQuery = useMemoFirebase(() => {
    if (!targetPatientId || hiProfile || !db || !user) return null
    return query(collection(db, "medicineSchedules"), where("patientId", "==", targetPatientId))
  }, [targetPatientId, hiProfile, db, user])
  const { data: patientMeds } = useCollection(medsQuery)

  const handlePreviewAlert = () => {
    window.dispatchEvent(new CustomEvent("mediremind-trigger-demo"))
  }

  const handleClearDemos = async () => {
    if (!db) return
    try {
      const q = query(collection(db, "medicineSchedules"), where("isDemo", "==", true))
      const snapshot = await getDocs(q)
      const deletePromises = snapshot.docs.map(d => deleteDoc(d.ref))
      await Promise.all(deletePromises)
      toast({ title: "Demos Cleared", description: "All test data removed from database." })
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
        <div className="flex justify-end gap-2">
          <Button 
            onClick={handlePreviewAlert} 
            variant="outline"
            className="rounded-xl border-secondary/30 bg-secondary/5 text-secondary hover:bg-secondary hover:text-white transition-all gap-2 h-10"
          >
            <BellRing className="h-4 w-4" /> Preview Notification Alert
          </Button>
          <Button 
            variant="ghost" 
            onClick={handleClearDemos} 
            className="text-muted-foreground text-xs hover:text-destructive h-10"
          >
            <Trash2 className="h-3 w-3 mr-1" /> Clear DB Demos
          </Button>
        </div>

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
                <Card key={p.id} className="border-none shadow-sm hover:shadow-md transition-all group overflow-hidden rounded-2xl bg-card">
                  <CardHeader className="flex flex-row items-center gap-4 pb-4">
                    <div className="h-14 w-14 rounded-2xl overflow-hidden bg-muted flex items-center justify-center border shadow-sm">
                      {p.pictureUrl ? <img src={p.pictureUrl} alt={p.name} className="h-full w-full object-cover" /> : <UserCircle className="h-8 w-8 text-muted-foreground" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-lg truncate group-hover:text-secondary transition-colors text-foreground">{p.name}</CardTitle>
                      <CardDescription className="font-mono text-xs">ID: {p.id}</CardDescription>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-2 bg-muted/20">
                     <Button asChild variant="outline" size="sm" className="w-full bg-card hover:bg-secondary hover:text-white transition-all rounded-xl border-secondary/20">
                        <Link href={`/patients/${p.id}`}>Manage Schedule <ArrowRight className="ml-2 h-4 w-4" /></Link>
                     </Button>
                  </CardContent>
                </Card>
              ))}
              {managedPatients?.length === 0 && (
                <div className="col-span-full p-20 text-center text-muted-foreground border-2 border-dashed rounded-3xl bg-card/50">
                  <UserCircle className="h-12 w-12 mx-auto mb-4 opacity-20" />
                  <p>No patients registered yet. Click "Add New Patient" to get started.</p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-col lg:flex-row gap-6">
              <div className="flex-1 space-y-6">
                <div className="flex items-center gap-4">
                  <div className="h-24 w-24 rounded-3xl overflow-hidden bg-card shadow-md flex items-center justify-center p-1 border">
                      {patientProfile?.pictureUrl ? <img src={patientProfile.pictureUrl} alt={patientProfile.name} className="h-full w-full object-cover rounded-2xl" /> : <UserCircle className="h-16 w-16 text-primary" />}
                  </div>
                  <div>
                    <h1 className="text-3xl font-headline font-bold text-primary">Welcome, {patientProfile?.name || "Patient"}</h1>
                    <p className="text-muted-foreground font-medium flex items-center gap-2">
                      Access ID: <span className="font-mono font-bold text-secondary">{targetPatientId || "..."}</span>
                    </p>
                  </div>
                </div>

                <Card className="border-none shadow-sm bg-accent/30 rounded-3xl md:hidden">
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className="h-12 w-12 rounded-2xl bg-card shadow-sm flex items-center justify-center border text-secondary">
                      <ShieldCheck className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Your Care Manager</p>
                      <h4 className="font-bold text-primary">{assignedIncharge?.name || "Assigning Staff..."}</h4>
                    </div>
                  </CardContent>
                </Card>
                
                <Card className="border-none shadow-md overflow-hidden bg-card rounded-3xl">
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
                            <div className="h-14 w-14 rounded-2xl bg-card shadow-sm flex items-center justify-center text-secondary mr-6 group-hover:scale-110 transition-transform border">
                              <Pill className="h-7 w-7" />
                            </div>
                            <div className="flex-1">
                              <h4 className="font-bold text-xl text-primary">{med.medicineName}</h4>
                              <p className="text-muted-foreground text-sm flex items-center gap-3">
                                <span className="bg-secondary/10 text-secondary px-2 py-0.5 rounded-md font-bold">{med.dosage}</span>
                                <span>•</span>
                                <span className="flex items-center gap-1 font-bold text-primary"><Hash className="h-3 w-3" /> {med.tabletCount || 1} unit(s)</span>
                                <span>•</span>
                                <span className="flex items-center gap-1 text-secondary font-bold uppercase text-[10px]">
                                  <UtensilsCrossed className="h-3 w-3" /> {med.foodInstruction || "after"} food
                                </span>
                              </p>
                            </div>
                            <div className="flex flex-col items-end">
                              {med.scheduledTimes?.map((time: string, idx: number) => (
                                <div key={idx} className="text-right font-bold text-xl text-primary flex items-center">
                                  <Clock className="h-4 w-4 mr-2 text-secondary" />
                                  {time}
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              <div className="hidden lg:block w-80 shrink-0">
                <Card className="border-none shadow-md bg-card rounded-3xl sticky top-24">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg text-primary flex items-center gap-2">
                      <ShieldCheck className="h-5 w-5 text-secondary" />
                      Assigned Incharge
                    </CardTitle>
                    <CardDescription>The staff member managing your records.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6 pt-0">
                    <div className="flex flex-col items-center text-center py-4 bg-accent/20 rounded-2xl border border-secondary/10">
                      <div className="h-20 w-20 rounded-full overflow-hidden bg-card shadow-sm border-2 border-secondary mb-3 flex items-center justify-center">
                         <UserCircle className="h-12 w-12 text-secondary" />
                      </div>
                      <h4 className="font-bold text-xl text-primary">{assignedIncharge?.name || "Staff Name"}</h4>
                      <p className="text-sm text-secondary font-medium italic">"{assignedIncharge?.email || "Staff Email"}"</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  )
}
