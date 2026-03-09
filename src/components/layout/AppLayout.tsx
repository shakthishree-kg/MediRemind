"use client"

import { useEffect, useState } from "react"
import { useRouter, usePathname } from "next/navigation"
import { storage, Patient } from "@/lib/storage"
import { SidebarProvider, Sidebar, SidebarContent, SidebarHeader, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar"
import { Pill, LayoutDashboard, List, User, BrainCircuit, LogOut } from "lucide-react"
import { NotificationManager } from "@/components/NotificationManager"
import Link from "next/link"

export function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [user, setUser] = useState<Patient | null>(null)

  useEffect(() => {
    const loggedUser = storage.getUser()
    if (!loggedUser) {
      router.push("/login")
    } else {
      setUser(loggedUser)
    }
  }, [router])

  const handleLogout = () => {
    storage.clearUser()
    router.push("/login")
  }

  if (!user) return null

  return (
    <SidebarProvider>
      <NotificationManager />
      <Sidebar variant="sidebar" className="bg-white border-r">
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
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={pathname === "/medications"} tooltip="Medications">
                <Link href="/medications" className="flex items-center gap-3">
                  <List className="h-5 w-5" />
                  <span className="font-medium">All Medications</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={pathname === "/profile"} tooltip="Profile">
                <Link href="/profile" className="flex items-center gap-3">
                  <User className="h-5 w-5" />
                  <span className="font-medium">Patient Profile</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={pathname === "/ai-assistant"} tooltip="AI Assistant">
                <Link href="/ai-assistant" className="flex items-center gap-3">
                  <BrainCircuit className="h-5 w-5" />
                  <span className="font-medium">Drug Info (AI)</span>
                </Link>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarContent>
          <div className="mt-auto p-4">
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 w-full p-2 text-muted-foreground hover:text-destructive transition-colors"
            >
              <LogOut className="h-5 w-5" />
              <span className="font-medium">Logout</span>
            </button>
          </div>
        </SidebarContent>
      </Sidebar>
      <SidebarInset className="bg-background">
        <header className="flex h-16 items-center border-b px-6 bg-white/50 backdrop-blur-md sticky top-0 z-10">
          <SidebarTrigger />
          <div className="ml-4 font-headline font-semibold text-lg text-primary capitalize">
            {pathname.split("/")[1] || "Dashboard"}
          </div>
          <div className="ml-auto flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-medium text-foreground">{user.name}</p>
              <p className="text-xs text-muted-foreground">ID: {user.id}</p>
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