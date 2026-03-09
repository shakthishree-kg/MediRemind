"use client"

import { useEffect, useState } from "react"
import { storage, Patient } from "@/lib/storage"
import { AppLayout } from "@/components/layout/AppLayout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { User, Mail, Phone, Calendar, MapPin, ShieldCheck } from "lucide-react"

export default function ProfilePage() {
  const [user, setUser] = useState<Patient | null>(null)

  useEffect(() => {
    setUser(storage.getUser())
  }, [])

  if (!user) return null

  const initials = user.name.split(" ").map(n => n[0]).join("").toUpperCase()

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <Card className="border-none shadow-sm bg-white overflow-hidden">
          <div className="h-32 bg-primary relative">
            <div className="absolute -bottom-12 left-8 border-4 border-white rounded-full">
              <Avatar className="h-24 w-24">
                <AvatarImage src={`https://picsum.photos/seed/${user.id}/200`} data-ai-hint="profile avatar" />
                <AvatarFallback className="text-2xl bg-secondary text-secondary-foreground">{initials}</AvatarFallback>
              </Avatar>
            </div>
          </div>
          <CardContent className="pt-16 pb-8 px-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-headline font-bold text-primary">{user.name}</h1>
                <p className="text-muted-foreground flex items-center gap-1">
                   <ShieldCheck className="h-4 w-4" /> Patient ID: {user.id}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle className="text-xl text-primary font-headline">Contact Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3 text-muted-foreground">
                <Mail className="h-5 w-5 text-secondary" />
                <span>patient_{user.id}@mediremind.com</span>
              </div>
              <div className="flex items-center gap-3 text-muted-foreground">
                <Phone className="h-5 w-5 text-secondary" />
                <span>+1 (555) 000-{user.id.slice(-4)}</span>
              </div>
              <div className="flex items-center gap-3 text-muted-foreground">
                <MapPin className="h-5 w-5 text-secondary" />
                <span>123 Medical Drive, Healthcare City</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle className="text-xl text-primary font-headline">Patient Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                <span className="text-muted-foreground">Blood Type</span>
                <span className="font-bold text-primary">A+ Positive</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                <span className="text-muted-foreground">Active Meds</span>
                <span className="font-bold text-primary">{storage.getMedications().length} Items</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                <span className="text-muted-foreground">Member Since</span>
                <span className="font-bold text-primary">June 2024</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  )
}