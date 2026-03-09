"use client"

import { useUser, useFirestore, useDoc, useCollection, useMemoFirebase } from "@/firebase"
import { AppLayout } from "@/components/layout/AppLayout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Mail, Phone, ShieldCheck, Loader2, Hospital } from "lucide-react"
import { doc, collection, query, where } from "firebase/firestore"

export default function ProfilePage() {
  const { user, isUserLoading } = useUser()
  const db = useFirestore()

  const hiRef = useMemoFirebase(() => user ? doc(db, "hospitalIncharges", user.uid) : null, [user, db])
  const { data: hiProfile, isLoading: isHiLoading } = useDoc(hiRef)

  const patientRef = useMemoFirebase(() => user && !hiProfile ? doc(db, "patients", user.uid) : null, [user, hiProfile, db])
  const { data: patientProfile, isLoading: isPatientLoading } = useDoc(patientRef)

  const medsQuery = useMemoFirebase(() => {
    if (!user) return null
    return query(collection(db, "medicineSchedules"), where("patientId", "==", user.uid))
  }, [user, db])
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

  const profileData = hiProfile || patientProfile
  if (!profileData) return <AppLayout>Profile not found.</AppLayout>

  const initials = profileData.name.split(" ").map(n => n[0]).join("").toUpperCase()
  const isHI = !!hiProfile

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <Card className="border-none shadow-sm bg-white overflow-hidden">
          <div className="h-32 bg-primary relative">
            <div className="absolute -bottom-12 left-8 border-4 border-white rounded-full">
              <Avatar className="h-24 w-24">
                <AvatarImage src={isHI ? `https://picsum.photos/seed/${user?.uid}/200` : patientProfile?.pictureUrl} data-ai-hint="profile avatar" />
                <AvatarFallback className="text-2xl bg-secondary text-secondary-foreground">{initials}</AvatarFallback>
              </Avatar>
            </div>
          </div>
          <CardContent className="pt-16 pb-8 px-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-headline font-bold text-primary">{profileData.name}</h1>
                <p className="text-muted-foreground flex items-center gap-1">
                   <ShieldCheck className="h-4 w-4" /> {isHI ? "Staff ID" : "Patient ID"}: {profileData.id || user?.uid}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle className="text-xl text-primary font-headline">Contact Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3 text-muted-foreground">
                <Mail className="h-5 w-5 text-secondary" />
                <span>{hiProfile?.email || `patient_${patientProfile?.id}@mediremind.com`}</span>
              </div>
              {!isHI && (
                <div className="flex items-center gap-3 text-muted-foreground">
                  <Phone className="h-5 w-5 text-secondary" />
                  <span>{patientProfile?.contactNumber || "No contact info"}</span>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle className="text-xl text-primary font-headline">Account Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                <span className="text-muted-foreground">Role</span>
                <span className="font-bold text-primary">{isHI ? "Hospital Incharge" : "Patient"}</span>
              </div>
              {!isHI && (
                <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                  <span className="text-muted-foreground">Active Meds</span>
                  <span className="font-bold text-primary">{meds?.length || 0} Items</span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  )
}
