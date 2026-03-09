"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth, useFirestore } from "@/firebase"
import { signInWithEmailAndPassword, signInAnonymously } from "firebase/auth"
import { doc, getDoc } from "firebase/firestore"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Pill, ShieldCheck, User, Loader2 } from "lucide-react"
import { toast } from "@/hooks/use-toast"

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [patientId, setPatientId] = useState("")
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const auth = useAuth()
  const db = useFirestore()

  const handleHILogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await signInWithEmailAndPassword(auth, email, password)
      router.push("/dashboard")
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Login Failed",
        description: error.message || "Invalid credentials",
      })
    } finally {
      setLoading(false)
    }
  }

  const handlePatientLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!patientId) return
    
    setLoading(true)
    try {
      // For MVP, we verify the ID exists in Firestore first
      const patientDoc = await getDoc(doc(db, "patients", patientId))
      if (patientDoc.exists()) {
        // Log in anonymously to satisfy security rules that require auth
        await signInAnonymously(auth)
        router.push("/dashboard")
      } else {
        throw new Error("Patient ID not found. Please contact your Hospital Incharge.")
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Access Denied",
        description: error.message,
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md shadow-lg border-none">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="p-3 bg-primary rounded-2xl">
              <Pill className="h-8 w-8 text-white" />
            </div>
          </div>
          <CardTitle className="text-3xl font-headline font-bold text-primary">MediRemind</CardTitle>
          <CardDescription>Secure Healthcare Portal</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="patient" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="patient">Patient</TabsTrigger>
              <TabsTrigger value="staff">Staff</TabsTrigger>
            </TabsList>
            
            <TabsContent value="patient">
              <form onSubmit={handlePatientLogin} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Patient ID</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Enter your unique ID"
                      value={patientId}
                      onChange={(e) => setPatientId(e.target.value)}
                      required
                      className="pl-10 bg-muted/30"
                    />
                  </div>
                </div>
                <Button type="submit" disabled={loading} className="w-full h-12 text-lg mt-4 bg-primary hover:bg-primary/90">
                  {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Access My Schedule"}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="staff">
              <form onSubmit={handleHILogin} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Email Address</label>
                  <Input
                    type="email"
                    placeholder="staff@hospital.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="bg-muted/30"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Password</label>
                  <Input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="bg-muted/30"
                  />
                </div>
                <Button type="submit" disabled={loading} className="w-full h-12 text-lg mt-4 bg-secondary text-secondary-foreground hover:bg-secondary/90">
                   {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Staff Login"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}
