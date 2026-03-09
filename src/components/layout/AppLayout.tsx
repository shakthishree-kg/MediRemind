"use client"

import { useEffect, useState } from "react"
import { useRouter, usePathname } from "next/navigation"
import { useUser, useFirestore, useDoc, useMemoFirebase } from "@/firebase"
import { SidebarProvider, Sidebar, SidebarContent, SidebarHeader, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar"
import { Pill, LayoutDashboard, User, BrainCircuit, LogOut, Loader2, Sun, Moon, Users, Clock as ClockIcon } from "lucide-react"
import { NotificationManager } from "@/components/NotificationManager"
import { doc } from "firebase/firestore"
import Link from "next/link"
import { getAuth, signOut } from "firebase/auth"
import { Button } from "@/components/ui/button"

export function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const { user, isUserLoading } = useUser()
  const db = useFirestore()
  const [theme, setTheme] = useState<"light" | "dark" | "light">("light")
  const [currentTime, setCurrentTime] = useState<string>("")

  // Clock effect to display current time on every page
  useEffect(() => {
    const updateClock = () => {
      const now = new Date()
      setCurrentTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }))
    }
    updateClock()
    const timer = setInterval(updateClock, 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") as "light" | "dark" | null
    if (savedTheme) {
      setTheme(savedTheme)
      document.documentElement.classList.toggle("dark", savedTheme === "dark")
    } else if (typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      setTheme("dark")
      document.documentElement.classList.add("dark")
    }
  }, [])

  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light"
    setTheme(newTheme)
    localStorage.setItem("theme", newTheme)
    document.documentElement.classList.toggle("dark", newTheme === "dark")
  }

  // Properly memoized Firestore references
  const hiRef = useMemoFirebase(() => user ? doc(db, "hospitalIncharges", user.uid) : null, [user, db])
  const { data: hiProfile } = useDoc(hiRef)

  const patientRef = useMemoFirebase(() => user && !hiProfile ? doc(db, "patients", user.uid) : null, [user, hiProfile, db])
  const { data: patientProfile } = useDoc(patientRef)

  const displayName = hiProfile?.name || patientProfile?.name || user?.email || "User"
  const displayId = hiProfile ? "Staff" : (patientProfile?.id || user?.uid?.slice(0, 8))

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push("/login")
    }
  }, [user, isUserLoading, router])

  const handleLogout = async () => {
    const auth = getAuth()
    await signOut(auth)
    router.push("/login")
  }

  if (isUserLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!user) return null

  return (
    <SidebarProvider>
      <NotificationManager />
      <Sidebar variant="sidebar" className="bg-white dark:bg-card border-r">
        <SidebarHeader className="p-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary rounded-lg">
              <Pill className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-headline font-bold text-primary">MediRemind</span>
          </div>
        </SidebarHeader>
        <SidebarContent className="px-4">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={pathname === "/dashboard"} tooltip="Dashboard">
                <Link href="/dashboard" className="flex items-center gap-3">
                  <LayoutDashboard className="h-5 w-5" />
                  <span className="font-medium">Dashboard</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            
            {hiProfile && (
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={pathname === "/staff"} tooltip="Staff Directory">
                  <Link href="/staff" className="flex items-center gap-3">
                    <Users className="h-5 w-5" />
                    <span className="font-medium">Staff Directory</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            )}

            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={pathname === "/profile"} tooltip="Profile">
                <Link href="/profile" className="flex items-center gap-3">
                  <User className="h-5 w-5" />
                  <span className="font-medium">Profile</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={pathname === "/ai-assistant"} tooltip="AI Assistant">
                <Link href="/ai-assistant" className="flex items-center gap-3">
                  <BrainCircuit className="h-5 w-5" />
                  <span className="font-medium">Drug Info (AI)</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarContent>
        <div className="mt-auto p-4 space-y-2">
          <Button
            variant="ghost"
            className="w-full justify-start gap-3 text-muted-foreground hover:bg-muted"
            onClick={toggleTheme}
          >
            {theme === "light" ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
            <span className="font-medium">{theme === "light" ? "Dark Mode" : "Light Mode"}</span>
          </Button>
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full p-2 text-muted-foreground hover:text-destructive transition-colors"
          >
            <LogOut className="h-5 w-5" />
            <span className="font-medium">Logout</span>
          </button>
        </div>
      </Sidebar>
      <SidebarInset className="bg-background">
        <header className="flex h-16 items-center border-b px-6 bg-white/50 dark:bg-card/50 backdrop-blur-md sticky top-0 z-10">
          <SidebarTrigger />
          <div className="ml-4 font-headline font-semibold text-lg text-primary capitalize">
            {pathname.split("/")[1]?.replace(/-/g, " ") || "Dashboard"}
          </div>

          <div className="mx-auto flex items-center gap-2 px-4 py-1.5 bg-accent/50 rounded-full border border-primary/10 shadow-sm animate-in fade-in duration-500">
             <ClockIcon className="h-4 w-4 text-primary animate-pulse" />
             <span className="font-mono text-sm font-bold text-primary tracking-wider">
               {currentTime || "Initializing..."}
             </span>
          </div>

          <div className="ml-auto flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium text-foreground">{displayName}</p>
              <p className="text-xs text-muted-foreground">ID: {displayId}</p>
            </div>
          </div>
        </header>
        <main className="p-6">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}