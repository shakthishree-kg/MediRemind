
"use client"

import { useMemoFirebase, useDoc, useCollection, useFirestore, useUser } from "@/firebase"
import { AppLayout } from "@/components/layout/AppLayout"
import { useParams, useRouter } from "next/navigation"
import { doc, collection, query, where, addDoc, deleteDoc, updateDoc } from "firebase/firestore"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Pill, Clock, Plus, Trash2, Loader2, ArrowLeft, UserCircle, Edit3, Hash, Phone, Calendar, MapPin, User as UserIcon, Droplets, HeartPulse } from "lucide-react"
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
  const [editForm, setEditForm] = useState({ 
    name: "", 
    pictureUrl: "",
    contactNumber: "",
    dateOfBirth: "",
    address: "",
    guardianName: "",
    bloodGroup: "",
    patientType: ""
  })

  const patientRef = useMemoFirebase(() => (id && user && db) ? doc(db, "patients", id as string) : null, [id, user, db])
  const { data: patient, isLoading: isPatientLoading } = useDoc(patientRef)

  useEffect(() => {
    if (patient) {
      setEditForm({ 
        name: patient.name, 
        pictureUrl: patient.pictureUrl || "",
        contactNumber: patient.contactNumber || "",
        dateOfBirth: patient.dateOfBirth || "",
        address: patient.address || "",
        guardianName: patient.guardianName || "",
        bloodGroup: patient.bloodGroup || "",
        patientType: patient.patientType || "Outpatient"
      })
    }
  }, [patient])

  const medsQuery = useMemoFirebase(() => {
    if (!id || !db || !user) return null
    return query(collection(db, "medicineSchedules"), where("patientId", "==", id))
  }, [id, db, user])
  const { data: meds } = useCollection(medsQuery)

  const calculateAge = (dob: string) => {
    if (!dob) return "N/A"
    const birthDate = new Date(dob)
    const today = new Date()
    let age = today.getFullYear() - birthDate.getFullYear()
    const m = today.getMonth() - birthDate.getMonth()
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--
    }
    return age
  }

  const handleUpdateProfile = async () => {
    if (!patientRef || !editForm.name) return
    try {
      await updateDoc(patientRef, {
        name: editForm.name,
        pictureUrl: editForm.pictureUrl,
        contactNumber: editForm.contactNumber,
        dateOfBirth: editForm.dateOfBirth,
        address: editForm.address,
        guardianName: editForm.guardianName,
        bloodGroup: editForm.bloodGroup,
        patientType: editForm.patientType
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
      <div className="space-y-6 pb-12">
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
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-muted-foreground font-mono text-sm">Access ID: {patient.id}</span>
                <span className="bg-secondary/10 text-secondary px-2 py-0.5 rounded text-xs font-bold">{patient.patientType || "Outpatient"}</span>
              </div>
            </div>
            <Dialog open={isEditingProfile} onOpenChange={setIsEditingProfile}>
              <DialogTrigger asChild>
                <Button variant="outline" size="icon" className="h-8 w-8 rounded-full">
                  <Edit3 className="h-4 w-4" />
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Edit Patient Details</DialogTitle>
                </DialogHeader>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
                  <div className="space-y-2">
                    <Label>Full Name</Label>
                    <Input 
                      value={editForm.name} 
                      onChange={e => setEditForm({...editForm, name: e.target.value})} 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Patient Category</Label>
                    <Select value={editForm.patientType} onValueChange={(val) => setEditForm({...editForm, patientType: val})}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select Category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Inpatient">Inpatient</SelectItem>
                        <SelectItem value="Outpatient">Outpatient</SelectItem>
                        <SelectItem value="Emergency">Emergency</SelectItem>
                        <SelectItem value="Chronic Care">Chronic Care</SelectItem>
                        <SelectItem value="Pediatric">Pediatric</SelectItem>
                        <SelectItem value="Geriatric">Geriatric</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Phone Number</Label>
                    <Input 
                      value={editForm.contactNumber} 
                      onChange={e => setEditForm({...editForm, contactNumber: e.target.value})} 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Date of Birth</Label>
                    <Input 
                      type="date"
                      value={editForm.dateOfBirth} 
                      onChange={e => setEditForm({...editForm, dateOfBirth: e.target.value})} 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Guardian Name</Label>
                    <Input 
                      value={editForm.guardianName} 
                      onChange={e => setEditForm({...editForm, guardianName: e.target.value})} 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Blood Group</Label>
                    <Select value={editForm.bloodGroup} onValueChange={(val) => setEditForm({...editForm, bloodGroup: val})}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="A+">A+</SelectItem>
                        <SelectItem value="A-">A-</SelectItem>
                        <SelectItem value="B+">B+</SelectItem>
                        <SelectItem value="B-">B-</SelectItem>
                        <SelectItem value="O+">O+</SelectItem>
                        <SelectItem value="O-">O-</SelectItem>
                        <SelectItem value="AB+">AB+</SelectItem>
                        <SelectItem value="AB-">AB-</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2 col-span-full">
                    <Label>Residential Address</Label>
                    <Textarea 
                      value={editForm.address} 
                      onChange={e => setEditForm({...editForm, address: e.target.value})} 
                    />
                  </div>
                  <div className="space-y-2 col-span-full">
                    <Label>Profile Picture URL (PNG/JPG Support)</Label>
                    <Input 
                      value={editForm.pictureUrl} 
                      onChange={e => setEditForm({...editForm, pictureUrl: e.target.value})} 
                      placeholder="https://..."
                    />
                    {editForm.pictureUrl && (
                      <div className="mt-2 h-20 w-20 rounded-lg overflow-hidden border">
                         <img src={editForm.pictureUrl} alt="Preview" className="h-full w-full object-cover" />
                      </div>
                    )}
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

        {/* Patient Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border-none shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2 text-primary">
                <UserIcon className="h-5 w-5 text-secondary" /> Personal Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between text-sm py-1 border-b">
                <span className="text-muted-foreground">Category</span>
                <span className="font-bold text-primary">{patient.patientType || "Outpatient"}</span>
              </div>
              <div className="flex justify-between text-sm py-1 border-b">
                <span className="text-muted-foreground">DOB / Age</span>
                <span className="font-medium">{patient.dateOfBirth || "N/A"} ({calculateAge(patient.dateOfBirth)} yrs)</span>
              </div>
              <div className="flex justify-between text-sm py-1 border-b">
                <span className="text-muted-foreground">Blood Group</span>
                <span className="font-bold text-secondary">{patient.bloodGroup || "N/A"}</span>
              </div>
              <div className="flex justify-between text-sm py-1">
                <span className="text-muted-foreground">Guardian</span>
                <span className="font-medium">{patient.guardianName || "N/A"}</span>
              </div>
            </CardContent>
          </Card>
          <Card className="border-none shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2 text-primary">
                <Phone className="h-5 w-5 text-secondary" /> Contact Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between text-sm py-1 border-b">
                <span className="text-muted-foreground">Phone</span>
                <span className="font-medium">{patient.contactNumber || "N/A"}</span>
              </div>
              <div className="space-y-1 py-1">
                <span className="text-sm text-muted-foreground flex items-center gap-1">
                  <MapPin className="h-3 w-3" /> Address
                </span>
                <p className="text-sm font-medium">{patient.address || "N/A"}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 pt-4">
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
