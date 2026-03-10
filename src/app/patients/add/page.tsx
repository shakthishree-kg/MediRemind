
"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useUser, useFirestore } from "@/firebase"
import { doc, getDoc, setDoc } from "firebase/firestore"
import { AppLayout } from "@/components/layout/AppLayout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Loader2, UserPlus, ShieldAlert, Upload, Image as ImageIcon } from "lucide-react"
import { toast } from "@/hooks/use-toast"

export default function AddPatientPage() {
  const { user } = useUser()
  const db = useFirestore()
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  
  const [formData, setFormData] = useState({
    id: "",
    name: "",
    contactNumber: "",
    dateOfBirth: "",
    address: "",
    guardianName: "",
    bloodGroup: "",
    patientType: "Outpatient",
    pictureUrl: ""
  })

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.size > 1024 * 1024) { // 1MB limit for Base64 storage
        toast({
          variant: "destructive",
          title: "File too large",
          description: "Please select an image smaller than 1MB."
        })
        return
      }
      const reader = new FileReader()
      reader.onloadend = () => {
        setFormData({ ...formData, pictureUrl: reader.result as string })
      }
      reader.readAsDataURL(file)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    
    if (formData.contactNumber.length !== 10) {
      toast({
        variant: "destructive",
        title: "Invalid Phone Number",
        description: "Phone number must be exactly 10 digits.",
      })
      return
    }

    setLoading(true)
    try {
      const patientRef = doc(db, "patients", formData.id.trim())
      const existingDoc = await getDoc(patientRef)
      
      if (existingDoc.exists()) {
        toast({
          variant: "destructive",
          title: "ID Already Assigned",
          description: "This Patient ID is already registered in the system.",
        })
        setLoading(false)
        return
      }

      await setDoc(patientRef, {
        id: formData.id.trim(),
        name: formData.name.trim(),
        contactNumber: formData.contactNumber,
        dateOfBirth: formData.dateOfBirth,
        address: formData.address.trim(),
        guardianName: formData.guardianName.trim(),
        bloodGroup: formData.bloodGroup,
        patientType: formData.patientType.trim(),
        pictureUrl: formData.pictureUrl || `https://picsum.photos/seed/${formData.id}/200`,
        hospitalInchargeId: user.uid,
        dateRegistered: new Date().toISOString()
      })

      toast({
        title: "Patient Registered",
        description: `Successfully added ${formData.name} to your dashboard.`,
      })
      router.push("/dashboard")
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Registration Failed",
        description: error.message || "An error occurred while creating the patient record.",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto pb-10">
        <Card className="border-none shadow-sm bg-white dark:bg-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-primary font-headline">
              <UserPlus className="h-6 w-6 text-secondary" />
              Register New Patient
            </CardTitle>
            <CardDescription>Establish a new patient record with complete medical and contact details.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="patient-id">Unique Patient Access ID</Label>
                  <Input
                    id="patient-id"
                    placeholder="e.g. P-1001"
                    value={formData.id}
                    onChange={(e) => setFormData({ ...formData, id: e.target.value })}
                    required
                    className="h-12 bg-muted/20"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="patient-name">Full Name</Label>
                  <Input
                    id="patient-name"
                    placeholder="Jane Doe"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    className="h-12 bg-muted/20"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="patient-type">Patient Category (Manual Type)</Label>
                  <Input
                    id="patient-type"
                    placeholder="e.g. Inpatient, Cardiac Ward..."
                    value={formData.patientType}
                    onChange={(e) => setFormData({ ...formData, patientType: e.target.value })}
                    required
                    className="h-12 bg-muted/20"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="patient-blood">Blood Group</Label>
                  <Select onValueChange={(val) => setFormData({...formData, bloodGroup: val})}>
                    <SelectTrigger className="h-12 bg-muted/20">
                      <SelectValue placeholder="Select Blood Group" />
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
                <div className="space-y-2">
                  <Label htmlFor="patient-phone">Phone Number (10 Digits)</Label>
                  <Input
                    id="patient-phone"
                    placeholder="1234567890"
                    type="tel"
                    value={formData.contactNumber}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 10)
                      setFormData({ ...formData, contactNumber: val })
                    }}
                    required
                    className="h-12 bg-muted/20"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="patient-dob">Date of Birth</Label>
                  <Input
                    id="patient-dob"
                    type="date"
                    value={formData.dateOfBirth}
                    onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                    className="h-12 bg-muted/20"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="patient-guardian">Guardian Name</Label>
                  <Input
                    id="patient-guardian"
                    placeholder="John Doe"
                    value={formData.guardianName}
                    onChange={(e) => setFormData({ ...formData, guardianName: e.target.value })}
                    className="h-12 bg-muted/20"
                  />
                </div>
                <div className="col-span-full space-y-2">
                  <Label htmlFor="patient-address">Residential Address</Label>
                  <Textarea
                    id="patient-address"
                    placeholder="123 Health Street, Medical City..."
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="bg-muted/20 min-h-[80px]"
                  />
                </div>
                <div className="col-span-full space-y-2">
                  <Label>Profile Picture (Upload from Library)</Label>
                  <div className="flex items-center gap-4">
                    <div className="h-24 w-24 rounded-2xl overflow-hidden bg-muted border-2 border-dashed flex items-center justify-center shrink-0">
                      {formData.pictureUrl ? (
                        <img src={formData.pictureUrl} alt="Preview" className="h-full w-full object-cover" />
                      ) : (
                        <ImageIcon className="h-8 w-8 text-muted-foreground/50" />
                      )}
                    </div>
                    <div className="flex-1">
                      <Input
                        type="file"
                        accept="image/png, image/jpeg"
                        onChange={handleFileChange}
                        className="hidden"
                        id="picture-upload"
                      />
                      <Label
                        htmlFor="picture-upload"
                        className="flex items-center gap-2 w-fit px-4 py-2 bg-accent rounded-lg cursor-pointer hover:bg-accent/80 transition-colors border border-secondary/20 font-bold text-secondary"
                      >
                        <Upload className="h-4 w-4" /> Choose PNG/JPG
                      </Label>
                      <p className="text-[10px] text-muted-foreground mt-2">Max size: 1MB. Supported: PNG, JPG.</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-accent rounded-xl flex gap-3 text-sm text-secondary-foreground border border-secondary/20">
                <ShieldAlert className="h-5 w-5 shrink-0 text-secondary" />
                <p>Ensure the ID is unique. The patient will use this ID and their full name to securely access their schedule and profile.</p>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="outline" onClick={() => router.back()} className="h-12 px-6">
                  Cancel
                </Button>
                <Button type="submit" disabled={loading} className="bg-primary hover:bg-primary/90 h-12 px-8">
                  {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  Register Patient
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  )
}
