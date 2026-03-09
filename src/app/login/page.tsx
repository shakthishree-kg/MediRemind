
"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth, useFirestore, useUser } from "@/firebase"
import { signInWithEmailAndPassword, signInAnonymously, createUserWithEmailAndPassword, signOut } from "firebase/auth"
import { doc, getDoc, setDoc } from "firebase/firestore"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Pill, User, Loader2, Mail, Lock, UserCircle, Eye, EyeOff, AlertCircle, CheckCircle2 } from "lucide-react"
import { toast } from "@/hooks/use-toast"

// Moved outside to ensure stable reference and prevent focus loss during state changes
const PasswordInput = ({ 
  value, 
  onChange, 
  placeholder, 
  showPassword, 
  setShowPassword, 
  showHint = false,
  autoComplete = "current-password"
}: { 
  value: string, 
  onChange: (v: string) => void, 
  placeholder: string, 
  showPassword: boolean,
  setShowPassword: (v: boolean) => void,
  showHint?: boolean,
  autoComplete?: string
}) => (
  <div className="space-y-1">
    <div className="relative">
      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
      <Input
        type={showPassword ? "text" : "password"}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        autoComplete={autoComplete}
        className="pl-10 pr-10 h-12 bg-muted/30 border-none focus-visible:ring-primary"
      />
      <button
        type="button"
        onClick={() => setShowPassword(!showPassword)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors"
      >
        {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
      </button>
    </div>
    {showHint && (
      <p className="text-[10px] text-muted-foreground flex items-center gap-1 mt-1 px-1">
        <AlertCircle className="h-3 w-3" /> Password allows letters, numbers & special characters. Min 6 chars.
      </p>
    )}
  </div>
)

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [name, setName] = useState("")
  const [patientId, setPatientId] = useState("")
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [staffTab, setStaffTab] = useState("login")
  const [isRedirecting, setIsRedirecting] = useState(false)
  const router = useRouter()
  const auth = useAuth()
  const db = useFirestore()
  const { user, isUserLoading } = useUser()

  useEffect(() => {
    // Only auto-redirect if NOT in the middle of a registration flow and user is logged in
    // This prevents the 'automatic entry' after registration
    if (!isUserLoading && user && staffTab !== "register" && !isRedirecting) {
      setIsRedirecting(true)
      router.push("/dashboard")
    }
  }, [user, isUserLoading, router, staffTab, isRedirecting])

  const handleHILogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await signInWithEmailAndPassword(auth, email, password)
      // Redirection handled by useEffect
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
    
    if (password.length < 6) {
      toast({
        variant: "destructive",
        title: "Constraint Error",
        description: "Password must be at least 6 characters long.",
      })
      return
    }

    setLoading(true)
    try {
      // Create the user
      const userCredential = await createUserWithEmailAndPassword(auth, email, password)
      
      // Save profile details
      await setDoc(doc(db, "hospitalIncharges", userCredential.user.uid), {
        id: userCredential.user.uid,
        name: name,
        email: email,
        dateCreated: new Date().toISOString()
      })

      // Sign out immediately as requested - user must log in manually to avoid 'automatic entry'
      await signOut(auth)
      
      toast({ 
        title: "Account Created!", 
        description: "Please switch to the 'Login' tab to sign in.",
        action: <CheckCircle2 className="h-5 w-5 text-secondary" />
      })
      
      // Reset registration form and switch to login tab
      setName("")
      setEmail("")
      setPassword("")
      setStaffTab("login")
      
    } catch (error: any) {
      let message = error.message;
      if (error.code === 'auth/email-already-in-use') {
        message = "This email is already registered. Please switch to the Login tab.";
      }
      toast({
        variant: "destructive",
        title: "Registration Failed",
        description: message,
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

  if (isUserLoading && !isRedirecting) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md shadow-lg border-none overflow-hidden">
        <CardHeader className="text-center bg-white dark:bg-card pb-8">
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
              <TabsTrigger value="patient">Patient</TabsTrigger>
              <TabsTrigger value="staff">Hospital Staff</TabsTrigger>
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
                      autoComplete="off"
                      className="pl-10 h-12 bg-muted/30 border-none"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground font-medium bg-accent/50 p-2 rounded-md mt-2">
                    Enter the unique ID provided by your hospital staff.
                  </p>
                </div>
                <Button type="submit" disabled={loading} className="w-full h-12 text-lg mt-4 bg-primary shadow-sm">
                  {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "View My Schedule"}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="staff">
              <Tabs value={staffTab} onValueChange={setStaffTab} className="w-full">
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
                          autoComplete="email"
                          className="pl-10 h-12 bg-muted/30 border-none"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-primary/80">Password</label>
                      <PasswordInput 
                        value={password} 
                        onChange={setPassword} 
                        placeholder="••••••••" 
                        showPassword={showPassword}
                        setShowPassword={setShowPassword}
                        autoComplete="current-password"
                      />
                    </div>
                    <Button type="submit" disabled={loading} className="w-full h-12 text-lg mt-4 bg-secondary text-secondary-foreground shadow-sm">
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
                          autoComplete="off"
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
                          autoComplete="off"
                          className="pl-10 h-12 bg-muted/30 border-none"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-primary/80">Create Password</label>
                      <PasswordInput 
                        value={password} 
                        onChange={setPassword} 
                        placeholder="••••••••" 
                        showPassword={showPassword}
                        setShowPassword={setShowPassword}
                        showHint={true} 
                        autoComplete="new-password"
                      />
                    </div>
                    <Button type="submit" disabled={loading} className="w-full h-12 text-lg mt-4 bg-secondary text-secondary-foreground shadow-sm">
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
