"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useUser, useFirestore } from "@/firebase"
import { collection, doc, getDoc, setDoc } from "firebase/firestore"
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
      // Manage Duplicate Entries Check
      const patientRef = doc(db, "patients", formData.id)
      const existingDoc = await getDoc(patientRef)
      
      if (existingDoc.exists()) {
        toast({
          variant: "destructive",
          title: "Duplicate Patient ID",
          description: "A patient with this ID already exists in the system.",
        })
        setLoading(false)
        return
      }

      // Create Patient Record with Hospital Incharge details
      await setDoc(patientRef, {
        id: formData.id,
        name: formData.name,
        pictureUrl: formData.pictureUrl || `https://picsum.photos/seed/${formData.id}/200`,
        hospitalInchargeId: user.uid,
        dateRegistered: new Date().toISOString()
      })

      toast({
        title: "Success",
        description: "Patient registered successfully.",
      })
      router.push("/dashboard")
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto">
        <Card className="border-none shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="h-6 w-6 text-primary" />
              Register New Patient
            </CardTitle>
            <CardDescription>Establish a new patient record with a unique ID.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="id">Unique Patient ID</Label>
                <Input
                  id="id"
                  placeholder="e.g. P-1001"
                  value={formData.id}
                  onChange={(e) => setFormData({ ...formData, id: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  placeholder="Jane Doe"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pic">Profile Picture URL (Optional)</Label>
                <Input
                  id="pic"
                  placeholder="https://images.unsplash.com/..."
                  value={formData.pictureUrl}
                  onChange={(e) => setFormData({ ...formData, pictureUrl: e.target.value })}
                />
              </div>

              <div className="p-4 bg-accent rounded-lg flex gap-3 text-sm text-secondary">
                <ShieldAlert className="h-5 w-5 shrink-0" />
                <p>Ensure the ID is unique. This ID will be used by the patient to log in and view their specific schedule.</p>
              </div>

              <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={() => router.back()}>Cancel</Button>
                <Button type="submit" disabled={loading} className="bg-primary">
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
