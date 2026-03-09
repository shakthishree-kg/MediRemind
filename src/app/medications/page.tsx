"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { AppLayout } from "@/components/layout/AppLayout"
import { Loader2 } from "lucide-react"

export default function MedicationsRedirect() {
  const router = useRouter()

  useEffect(() => {
    // Redirect to dashboard where Firestore-managed meds are displayed
    router.replace("/dashboard")
  }, [router])

  return (
    <AppLayout>
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    </AppLayout>
  )
}
