"use client"

import { useMemoFirebase, useDoc, useCollection, useFirestore, useUser } from "@/firebase"
import { AppLayout } from "@/components/layout/AppLayout"
import { useParams, useRouter } from "next/navigation"
import { doc, collection, query, where, addDoc, deleteDoc, updateDoc } from "firebase/firestore"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Pill, Clock, Plus, Trash2, Loader2, ArrowLeft, UserCircle, Edit3, Hash } from "lucide-react"
import { useState, useEffect } from "react"
import { toast } from "@/hooks/use-toast"

export default function PatientDetailHI() {
  const { id } = useParams()
  const { user } = useUser()
  const db = useFirestore()
  const router = useRouter()
  
  const [isAdding, setIsAdding] = useState(false)
  const [newMed, setNewMed] = useState({ name: "", dosage: "", time: "08:00", tabletCount: "1" })
  
  const [isEditingProfile, setIsEditingProfile] = useState(false)
  const [editForm, setEditForm] = useState({ name: "", pictureUrl: "" })

  const patientRef = useMemoFirebase(() => (id && user && db) ? doc(db, "patients", id as string) : null, [id, user, db])
  const { data: patient, isLoading: isPatientLoading } = useDoc(patientRef)

  useEffect(() => {
    if (patient) {
      setEditForm({ name: patient.name, pictureUrl: patient.pictureUrl || "" })
    }
  }, [patient])

  const medsQuery = useMemoFirebase(() => {
    if (!id || !db || !user) return null
    return query(collection(db, "medicineSchedules"), where("patientId", "==", id))
  }, [id, db, user])
  const { data: meds } = useCollection(medsQuery)

  const handleUpdateProfile = async () => {
    if (!patientRef || !editForm.name) return
    try {
      await updateDoc(patientRef, {
        name: editForm.name,
        pictureUrl: editForm.pictureUrl
      })
      toast({ title: "Profile Updated" })
      setIsEditingProfile(false)
    } catch (e: any) {
      toast({ variant: "destructive", title: "Update Failed", description: e.message })
    }
  }

  const handleAddMed = async () => {
    if (!user || !id || !db) return
    if (!newMed.name || !newMed.dosage || !newMed.tabletCount) {
      toast({ variant: "destructive", title: "Validation Error", description: "Please fill all required fields." })
      return
    }

    try {
      await addDoc(collection(db, "medicineSchedules"), {
        patientId: id,
        hospitalInchargeId: user.uid,
        medicineName: newMed.name,
        dosage: newMed.dosage,
        tabletCount: Number(newMed.tabletCount),
        scheduledTimes: [newMed.time],
        frequency: "daily",
        startDate: new Date().toISOString().split('T')[0],
        isActive: true,
        lastModifiedDate: new Date().toISOString()
      })
      toast({ title: "Medication Added" })
      setIsAdding(false)
      setNewMed({ name: "", dosage: "", time: "08:00", tabletCount: "1" })
    } catch (e: any) {
      toast({ variant: "destructive", title: "Failed to add", description: e.message })
    }
  }

  const handleDeleteMed = async (medId: string) => {
    if (!db) return
    try {
      await deleteDoc(doc(db, "medicineSchedules", medId))
      toast({ title: "Medication Removed" })
    } catch (e: any) {
      toast({ variant: "destructive", title: "Failed to remove", description: e.message })
    }
  }

  if (isPatientLoading) return <AppLayout><Loader2 className="animate-spin mx-auto mt-20" /></AppLayout>
  if (!patient) return <AppLayout>Patient not found.</AppLayout>

  return (
    <AppLayout>
      <div className="space-y-6">
        <Button variant="ghost" onClick={() => router.push("/dashboard")} className="mb-2">
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to Dashboard
        </Button>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="h-20 w-20 rounded-2xl overflow-hidden bg-muted flex items-center justify-center border-4 border-white shadow-sm">
              {patient.pictureUrl ? (
                <img src={patient.pictureUrl} alt={patient.name} className="h-full w-full object-cover" />
              ) : (
                <UserCircle className="h-10 w-10 text-muted-foreground" />
              )}
            </div>
            <div>
              <h1 className="text-3xl font-headline font-bold text-primary">{patient.name}</h1>
              <p className="text-muted-foreground font-mono text-sm">Access ID: {patient.id}</p>
            </div>
            <Dialog open={isEditingProfile} onOpenChange={setIsEditingProfile}>
              <DialogTrigger asChild>
                <Button variant="outline" size="icon" className="h-8 w-8 rounded-full">
                  <Edit3 className="h-4 w-4" />
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Edit Patient Details</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="space-y-2">
                    <Label>Full Name</Label>
                    <Input 
                      value={editForm.name} 
                      onChange={e => setEditForm({...editForm, name: e.target.value})} 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Profile Picture URL</Label>
                    <Input 
                      value={editForm.pictureUrl} 
                      onChange={e => setEditForm({...editForm, pictureUrl: e.target.value})} 
                      placeholder="https://..."
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsEditingProfile(false)}>Cancel</Button>
                  <Button onClick={handleUpdateProfile} className="bg-primary">Save Changes</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          <Dialog open={isAdding} onOpenChange={setIsAdding}>
            <DialogTrigger asChild>
              <Button className="bg-secondary text-secondary-foreground hover:bg-secondary/90 h-12 px-6">
                <Plus className="h-5 w-5 mr-2" /> Add Dose
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Schedule New Medication</DialogTitle>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="space-y-2">
                  <Label>Medicine Name</Label>
                  <Input 
                    value={newMed.name} 
                    onChange={e => setNewMed({...newMed, name: e.target.value})} 
                    placeholder="e.g. Aspirin"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Dosage</Label>
                    <Input 
                      value={newMed.dosage} 
                      onChange={e => setNewMed({...newMed, dosage: e.target.value})} 
                      placeholder="e.g. 100mg"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Units / Dose</Label>
                    <Input 
                      type="number"
                      min="1"
                      value={newMed.tabletCount} 
                      onChange={e => setNewMed({...newMed, tabletCount: e.target.value})} 
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Time</Label>
                  <Input 
                    type="time" 
                    value={newMed.time} 
                    onChange={e => setNewMed({...newMed, time: e.target.value})} 
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsAdding(false)}>Cancel</Button>
                <Button onClick={handleAddMed} className="bg-primary">Save Schedule</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid gap-4">
          <h3 className="text-xl font-bold text-primary flex items-center gap-2">
            <Pill className="h-5 w-5 text-secondary" />
            Current Medication List
          </h3>
          {meds?.length === 0 ? (
            <Card className="border-none shadow-sm p-12 text-center text-muted-foreground bg-white/50">
              <p>No medications scheduled for this patient.</p>
            </Card>
          ) : (
            meds?.map(med => (
              <Card key={med.id} className="border-none shadow-sm flex items-center p-6 group hover:bg-accent/20 transition-all">
                <div className="h-12 w-12 rounded-xl bg-white shadow-sm flex items-center justify-center text-secondary mr-6 group-hover:scale-110 transition-transform">
                  <Pill className="h-6 w-6" />
                </div>
                <div className="flex-1">
                  <h4 className="font-bold text-xl text-primary">{med.medicineName}</h4>
                  <p className="text-muted-foreground text-sm flex items-center gap-3">
                    <span className="flex items-center gap-1 font-bold text-secondary">
                      <Hash className="h-3 w-3" /> {med.tabletCount || 1} unit(s)
                    </span>
                    <span>•</span>
                    <span>{med.dosage}</span>
                  </p>
                </div>
                <div className="flex items-center gap-6">
                  <div className="flex items-center text-2xl font-bold text-primary">
                    <Clock className="h-5 w-5 mr-2 text-secondary" />
                    {med.scheduledTimes[0]}
                  </div>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="opacity-0 group-hover:opacity-100 text-destructive hover:bg-destructive/10 transition-opacity"
                    onClick={() => handleDeleteMed(med.id)}
                  >
                    <Trash2 className="h-5 w-5" />
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>
      </div>
    </AppLayout>
  )
}
