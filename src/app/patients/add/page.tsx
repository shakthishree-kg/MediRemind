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
import { Loader2, UserPlus, ShieldAlert } from "lucide-react"
import { toast } from "@/hooks/use-toast"

export default function AddPatientPage() {
  const { user } = useUser()
  const db = useFirestore()
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  
  const [formData, setFormData] = useState({
    id: "",
    name: "",
    pictureUrl: ""
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    
    setLoading(true)
    try {
      // Critical check for duplicates before creation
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

      // Create Patient Record with Hospital Incharge details
      await setDoc(patientRef, {
        id: formData.id.trim(),
        name: formData.name.trim(),
        pictureUrl: formData.pictureUrl.trim() || `https://picsum.photos/seed/${formData.id}/200`,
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
      <div className="max-w-2xl mx-auto">
        <Card className="border-none shadow-sm bg-white dark:bg-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-primary font-headline">
              <UserPlus className="h-6 w-6 text-secondary" />
              Register New Patient
            </CardTitle>
            <CardDescription>Establish a new patient record with a unique Access ID.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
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
                <Label htmlFor="patient-pic">Profile Picture URL (Optional)</Label>
                <Input
                  id="patient-pic"
                  placeholder="https://images.unsplash.com/..."
                  value={formData.pictureUrl}
                  onChange={(e) => setFormData({ ...formData, pictureUrl: e.target.value })}
                  className="h-12 bg-muted/20"
                />
              </div>

              <div className="p-4 bg-accent rounded-xl flex gap-3 text-sm text-secondary-foreground border border-secondary/20">
                <ShieldAlert className="h-5 w-5 shrink-0 text-secondary" />
                <p>Ensure the ID is unique. The patient will use this ID to securely access their medication schedule.</p>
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