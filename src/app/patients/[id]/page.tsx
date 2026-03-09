"use client"

import { useMemoFirebase, useDoc, useCollection, useFirestore, useUser } from "@/firebase"
import { AppLayout } from "@/components/layout/AppLayout"
import { useParams, useRouter } from "next/navigation"
import { doc, collection, query, where, addDoc, deleteDoc } from "firebase/firestore"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Pill, Clock, Plus, Trash2, Loader2, ArrowLeft } from "lucide-react"
import { useState } from "react"
import { toast } from "@/hooks/use-toast"

export default function PatientDetailHI() {
  const { id } = useParams()
  const { user } = useUser()
  const db = useFirestore()
  const router = useRouter()
  const [isAdding, setIsAdding] = useState(false)
  const [newMed, setNewMed] = useState({ name: "", dosage: "", time: "08:00" })

  const patientRef = useMemoFirebase(() => id ? doc(db, "patients", id as string) : null, [id, db])
  const { data: patient, isLoading: isPatientLoading } = useDoc(patientRef)

  const medsQuery = useMemoFirebase(() => {
    if (!id) return null
    return query(collection(db, "medicineSchedules"), where("patientId", "==", id))
  }, [id, db])
  const { data: meds } = useCollection(medsQuery)

  const handleAddMed = async () => {
    if (!user || !id) return
    try {
      await addDoc(collection(db, "medicineSchedules"), {
        patientId: id,
        hospitalInchargeId: user.uid,
        medicineName: newMed.name,
        dosage: newMed.dosage,
        scheduledTimes: [newMed.time],
        frequency: "daily",
        startDate: new Date().toISOString().split('T')[0],
        isActive: true,
        lastModifiedDate: new Date().toISOString()
      })
      toast({ title: "Medication Added" })
      setIsAdding(false)
      setNewMed({ name: "", dosage: "", time: "08:00" })
    } catch (e: any) {
      toast({ variant: "destructive", title: "Failed to add", description: e.message })
    }
  }

  const handleDeleteMed = async (medId: string) => {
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

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-full overflow-hidden bg-muted">
              <img src={patient.pictureUrl} alt={patient.name} />
            </div>
            <div>
              <h1 className="text-3xl font-headline font-bold text-primary">{patient.name}</h1>
              <p className="text-muted-foreground">Managing schedule for Patient ID: {patient.id}</p>
            </div>
          </div>

          <Dialog open={isAdding} onOpenChange={setIsAdding}>
            <DialogTrigger asChild>
              <Button className="bg-secondary text-secondary-foreground">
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
                    <Label>Time</Label>
                    <Input 
                      type="time" 
                      value={newMed.time} 
                      onChange={e => setNewMed({...newMed, time: e.target.value})} 
                    />
                  </div>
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
          {meds?.length === 0 ? (
            <Card className="border-none shadow-sm p-12 text-center text-muted-foreground">
              <p>No medications scheduled for this patient.</p>
            </Card>
          ) : (
            meds?.map(med => (
              <Card key={med.id} className="border-none shadow-sm flex items-center p-4 group">
                <div className="h-10 w-10 rounded-lg bg-accent flex items-center justify-center text-secondary mr-4">
                  <Pill className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <h4 className="font-bold text-primary">{med.medicineName}</h4>
                  <p className="text-sm text-muted-foreground">{med.dosage}</p>
                </div>
                <div className="flex items-center gap-6">
                  <div className="flex items-center text-lg font-bold text-primary">
                    <Clock className="h-4 w-4 mr-1 text-secondary" />
                    {med.scheduledTimes[0]}
                  </div>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="opacity-0 group-hover:opacity-100 text-destructive hover:bg-destructive/10"
                    onClick={() => handleDeleteMed(med.id)}
                  >
                    <Trash2 className="h-4 w-4" />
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
