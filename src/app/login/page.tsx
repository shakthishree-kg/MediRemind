
"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth, useFirestore, useUser } from "@/firebase"
import { signInWithEmailAndPassword, signInAnonymously, createUserWithEmailAndPassword } from "firebase/auth"
import { doc, getDoc, setDoc } from "firebase/firestore"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Pill, ShieldCheck, User, Loader2, Mail, Lock, UserCircle } from "lucide-react"
import { toast } from "@/hooks/use-toast"

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [name, setName] = useState("")
  const [patientId, setPatientId] = useState("")
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const auth = useAuth()
  const db = useFirestore()
  const { user, isUserLoading } = useUser()

  // If user is already logged in, redirect to dashboard
  useEffect(() => {
    if (!isUserLoading && user) {
      router.push("/dashboard")
    }
  }, [user, isUserLoading, router])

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

  const handleHIRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password)
      // Create the profile document required by security rules
      await setDoc(doc(db, "hospitalIncharges", userCredential.user.uid), {
        id: userCredential.user.uid,
        name: name,
        email: email,
        dateCreated: new Date().toISOString()
      })
      toast({ title: "Account Created", description: "Welcome to MediRemind Staff Portal." })
      router.push("/dashboard")
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Registration Failed",
        description: error.message,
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
      const patientDoc = await getDoc(doc(db, "patients", patientId))
      if (patientDoc.exists()) {
        await signInAnonymously(auth)
        // Store patient ID in local storage for session reference since anonymous auth doesn't map to patient doc ID directly
        localStorage.setItem("mediremind_patient_id", patientId)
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

  if (isUserLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md shadow-lg border-none overflow-hidden">
        <CardHeader className="text-center bg-white pb-8">
          <div className="flex justify-center mb-4">
            <div className="p-3 bg-primary rounded-2xl shadow-inner">
              <Pill className="h-8 w-8 text-white" />
            </div>
          </div>
          <CardTitle className="text-3xl font-headline font-bold text-primary">MediRemind</CardTitle>
          <CardDescription>Secure Healthcare Portal</CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <Tabs defaultValue="patient" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-8 bg-muted/50 p-1">
              <TabsTrigger value="patient" className="data-[state=active]:bg-white">Patient</TabsTrigger>
              <TabsTrigger value="staff" className="data-[state=active]:bg-white">Hospital Staff</TabsTrigger>
            </TabsList>
            
            <TabsContent value="patient">
              <form onSubmit={handlePatientLogin} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-primary/80">Patient Access ID</label>
                  <div className="relative">
                    <UserCircle className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                      placeholder="e.g. P-1001"
                      value={patientId}
                      onChange={(e) => setPatientId(e.target.value)}
                      required
                      className="pl-10 h-12 bg-muted/30 border-none focus-visible:ring-primary"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">Enter the unique ID provided by your hospital.</p>
                </div>
                <Button type="submit" disabled={loading} className="w-full h-12 text-lg mt-4 bg-primary hover:bg-primary/90 transition-all shadow-sm">
                  {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "View My Schedule"}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="staff">
              <Tabs defaultValue="login" className="w-full">
                <TabsList className="flex justify-center gap-4 mb-4 bg-transparent">
                  <TabsTrigger value="login" className="px-8 border-b-2 border-transparent data-[state=active]:border-secondary data-[state=active]:bg-transparent rounded-none">Login</TabsTrigger>
                  <TabsTrigger value="register" className="px-8 border-b-2 border-transparent data-[state=active]:border-secondary data-[state=active]:bg-transparent rounded-none">Register</TabsTrigger>
                </TabsList>

                <TabsContent value="login">
                  <form onSubmit={handleHILogin} className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-primary/80">Staff Email</label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        <Input
                          type="email"
                          placeholder="staff@hospital.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                          className="pl-10 h-12 bg-muted/30 border-none"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-primary/80">Password</label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        <Input
                          type="password"
                          placeholder="••••••••"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required
                          className="pl-10 h-12 bg-muted/30 border-none"
                        />
                      </div>
                    </div>
                    <Button type="submit" disabled={loading} className="w-full h-12 text-lg mt-4 bg-secondary text-secondary-foreground hover:bg-secondary/90 transition-all shadow-sm">
                       {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Staff Sign In"}
                    </Button>
                  </form>
                </TabsContent>

                <TabsContent value="register">
                  <form onSubmit={handleHIRegister} className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-primary/80">Full Name</label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        <Input
                          placeholder="Dr. Smith"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          required
                          className="pl-10 h-12 bg-muted/30 border-none"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-primary/80">Work Email</label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        <Input
                          type="email"
                          placeholder="staff@hospital.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                          className="pl-10 h-12 bg-muted/30 border-none"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-primary/80">Create Password</label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        <Input
                          type="password"
                          placeholder="••••••••"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required
                          className="pl-10 h-12 bg-muted/30 border-none"
                        />
                      </div>
                    </div>
                    <Button type="submit" disabled={loading} className="w-full h-12 text-lg mt-4 bg-secondary text-secondary-foreground hover:bg-secondary/90 transition-all shadow-sm">
                       {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Create Staff Account"}
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}
