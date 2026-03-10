"use client"

import { useUser, useFirestore, useDoc, useCollection, useMemoFirebase } from "@/firebase"
import { AppLayout } from "@/components/layout/AppLayout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Mail, Phone, ShieldCheck, Loader2, Pill, Clock, Hash, Calendar } from "lucide-react"
import { doc, collection, query, where } from "firebase/firestore"
import { useEffect, useState } from "react"

export default function ProfilePage() {
  const { user, isUserLoading } = useUser()
  const db = useFirestore()
  const [patientSessionId, setPatientSessionId] = useState<string | null>(null)

  useEffect(() => {
    if (typeof window !== "undefined") {
      setPatientSessionId(localStorage.getItem("mediremind_patient_id"))
    }
  }, [])

  // Check if current user is a Hospital Incharge (HI)
  const hiRef = useMemoFirebase(() => user ? doc(db, "hospitalIncharges", user.uid) : null, [user, db])
  const { data: hiProfile, isLoading: isHiLoading } = useDoc(hiRef)

  // Determine target patient ID: only compute if user is authenticated to prevent early fetch errors
  const targetPatientId = user ? (hiProfile ? null : (patientSessionId || user.uid)) : null

  // Fetch patient profile if applicable
  const patientRef = useMemoFirebase(() => (targetPatientId && db && user) ? doc(db, "patients", targetPatientId) : null, [targetPatientId, db, user])
  const { data: patientProfile, isLoading: isPatientLoading } = useDoc(patientRef)

  // Fetch medication schedules for the identified patient
  const medsQuery = useMemoFirebase(() => {
    if (!targetPatientId || hiProfile || !db || !user) return null
    return query(collection(db, "medicineSchedules"), where("patientId", "==", targetPatientId))
  }, [targetPatientId, hiProfile, db, user])
  const { data: meds } = useCollection(medsQuery)

  if (isUserLoading || isHiLoading || isPatientLoading) {
    return (
      <AppLayout>
        <div className="flex justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    )
  }

  const isHI = !!hiProfile
  const profileData = hiProfile || patientProfile

  if (!profileData) {
    return (
      <AppLayout>
        <div className="max-w-2xl mx-auto mt-20">
          <Card className="border-none shadow-sm p-12 text-center text-muted-foreground bg-white rounded-3xl">
            <ShieldCheck className="h-12 w-12 mx-auto mb-4 opacity-20" />
            <p className="text-lg">No profile information found.</p>
            <p className="text-sm mt-2">Please ensure you are logged in correctly to view your details.</p>
          </Card>
        </div>
      </AppLayout>
    )
  }

  const initials = profileData.name.split(" ").map(n => n[0]).join("").toUpperCase()

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Profile Header Card */}
        <Card className="border-none shadow-sm bg-white overflow-hidden rounded-3xl">
          <div className="h-32 bg-primary relative">
            <div className="absolute -bottom-12 left-8 border-4 border-white rounded-full shadow-lg">
              <Avatar className="h-24 w-24">
                <AvatarImage src={isHI ? `https://picsum.photos/seed/${user?.uid}/200` : patientProfile?.pictureUrl} data-ai-hint="profile avatar" />
                <AvatarFallback className="text-2xl bg-secondary text-secondary-foreground font-bold">{initials}</AvatarFallback>
              </Avatar>
            </div>
          </div>
          <CardContent className="pt-16 pb-8 px-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-headline font-bold text-primary">{profileData.name}</h1>
                <p className="text-muted-foreground flex items-center gap-2 mt-1">
                   <ShieldCheck className="h-4 w-4 text-secondary" /> 
                   <span className="font-semibold">{isHI ? "Hospital Staff" : "Patient"}</span>
                   <span className="text-muted-foreground/30">|</span>
                   <span className="font-mono text-sm">ID: {isHI ? (user?.uid.slice(0, 8)) : (patientProfile?.id)}</span>
                </p>
              </div>
              {!isHI && (
                <div className="flex items-center gap-2 bg-accent px-4 py-2 rounded-2xl border border-secondary/20">
                  <div className="h-2 w-2 rounded-full bg-secondary animate-pulse" />
                  <span className="text-sm font-bold text-secondary-foreground">Active Care Plan</span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Info Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border-none shadow-sm bg-white rounded-3xl">
            <CardHeader>
              <CardTitle className="text-xl text-primary font-headline flex items-center gap-2">
                <Mail className="h-5 w-5 text-secondary" />
                Contact Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-muted/20 rounded-xl">
                <span className="text-sm text-muted-foreground">Primary Contact</span>
                <span className="font-medium text-primary text-sm truncate max-w-[200px]">
                  {hiProfile?.email || (patientProfile ? `patient_${patientProfile.id}@mediremind.com` : 'N/A')}
                </span>
              </div>
              {!isHI && patientProfile?.contactNumber && (
                <div className="flex items-center justify-between p-3 bg-muted/20 rounded-xl">
                  <span className="text-sm text-muted-foreground">Phone</span>
                  <span className="font-medium text-primary">{patientProfile.contactNumber}</span>
                </div>
              )}
              {!isHI && patientProfile?.dateRegistered && (
                <div className="flex items-center justify-between p-3 bg-muted/20 rounded-xl">
                  <span className="text-sm text-muted-foreground">Registered On</span>
                  <span className="font-medium text-primary">{new Date(patientProfile.dateRegistered).toLocaleDateString()}</span>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm bg-white rounded-3xl">
            <CardHeader>
              <CardTitle className="text-xl text-primary font-headline flex items-center gap-2">
                <Calendar className="h-5 w-5 text-secondary" />
                Account Overview
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-muted/20 rounded-xl">
                <span className="text-sm text-muted-foreground">Access Level</span>
                <span className="font-bold text-primary">{isHI ? "Administrative" : "Patient Restricted"}</span>
              </div>
              {!isHI && (
                <div className="flex items-center justify-between p-3 bg-muted/20 rounded-xl">
                  <span className="text-sm text-muted-foreground">Medications Scheduled</span>
                  <span className="font-bold text-secondary bg-secondary/10 px-3 py-0.5 rounded-full">{meds?.length || 0}</span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Patient-Specific Medications List */}
        {!isHI && (
          <Card className="border-none shadow-md bg-white rounded-3xl overflow-hidden">
            <CardHeader className="bg-accent/30 border-b border-accent">
              <CardTitle className="text-xl text-primary font-headline flex items-center gap-2">
                <Pill className="h-6 w-6 text-secondary" />
                Your Prescription Details
              </CardTitle>
              <CardDescription>All medications listed below were added and verified by hospital staff.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {(!meds || meds.length === 0) ? (
                <div className="p-16 text-center text-muted-foreground">
                  <Pill className="h-12 w-12 mx-auto mb-4 opacity-10" />
                  <p>No medications are currently scheduled in your profile.</p>
                </div>
              ) : (
                <div className="divide-y divide-muted/30">
                  {meds.map((med) => (
                    <div key={med.id} className="flex items-center p-6 hover:bg-accent/10 transition-colors group">
                      <div className="h-12 w-12 rounded-xl bg-white shadow-sm flex items-center justify-center text-secondary mr-6 border group-hover:scale-110 transition-transform">
                        <Pill className="h-6 w-6" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-bold text-lg text-primary">{med.medicineName}</h4>
                        <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground mt-1 font-medium">
                          <span className="bg-secondary/10 text-secondary px-2 py-0.5 rounded-md font-bold">{med.dosage}</span>
                          <span className="flex items-center gap-1"><Hash className="h-3 w-3" /> {med.tabletCount || 1} units</span>
                          <span>•</span>
                          <span className="italic">{med.frequency}</span>
                        </div>
                      </div>
                      <div className="text-right ml-4">
                        <div className="flex items-center justify-end text-xl font-bold text-primary whitespace-nowrap">
                          <Clock className="h-4 w-4 mr-2 text-secondary" />
                          {med.scheduledTimes?.[0]}
                        </div>
                        <p className="text-[10px] text-muted-foreground uppercase tracking-widest mt-1">Dose Time</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  )
}
