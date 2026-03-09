"use client"

import { useEffect, useRef } from "react"
import * as Tone from "tone"
import { useUser, useFirestore, useCollection, useMemoFirebase } from "@/firebase"
import { toast } from "@/hooks/use-toast"
import { Pill, Hash } from "lucide-react"
import { collection, query, where } from "firebase/firestore"

export function NotificationManager() {
  const { user } = useUser()
  const db = useFirestore()
  const lastNotifiedMinute = useRef<string | null>(null)

  // Determine the correct patient ID to listen for
  const patientSessionId = typeof window !== "undefined" ? localStorage.getItem("mediremind_patient_id") : null
  const targetId = patientSessionId || user?.uid

  const medsQuery = useMemoFirebase(() => {
    if (!targetId || !db) return null
    return query(collection(db, "medicineSchedules"), where("patientId", "==", targetId), where("isActive", "==", true))
  }, [targetId, db])

  const { data: meds } = useCollection(medsQuery)

  useEffect(() => {
    if (!meds || meds.length === 0) return

    const checkInterval = setInterval(() => {
      // Get current system time in HH:mm format
      const now = new Date()
      const currentHHMM = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`

      // Only trigger once per minute to avoid multiple alerts
      if (lastNotifiedMinute.current !== currentHHMM) {
        const medsToTake = meds.filter((m) => m.scheduledTimes.includes(currentHHMM))

        if (medsToTake.length > 0) {
          lastNotifiedMinute.current = currentHHMM
          playNotificationSound()
          
          // Show consolidated medication list in a single notification
          toast({
            title: "Time for Medication!",
            description: (
              <div className="space-y-3 mt-3">
                <p className="text-sm font-medium border-b pb-1">Scheduled at {currentHHMM}:</p>
                {medsToTake.map((m, idx) => (
                  <div key={idx} className="flex flex-col border-l-4 border-secondary pl-3 py-1 bg-secondary/5 rounded-r-md">
                    <span className="font-bold text-primary flex items-center gap-2">
                      <Pill className="h-4 w-4" />
                      {m.medicineName}
                    </span>
                    <span className="text-xs text-muted-foreground flex items-center gap-2 mt-0.5">
                       <span className="bg-primary/10 text-primary px-1.5 py-0.5 rounded font-medium">{m.dosage}</span>
                       <span>•</span>
                       <span className="flex items-center gap-0.5 text-secondary font-bold">
                         <Hash className="h-3 w-3" /> {m.tabletCount || 1} tablets
                       </span>
                    </span>
                  </div>
                ))}
              </div>
            ),
            duration: 10000, // Show for 10 seconds
          })
        }
      }
    }, 1000)

    return () => clearInterval(checkInterval)
  }, [meds])

  const playNotificationSound = async () => {
    try {
      // Audio context setup for pleasant chime
      if (Tone.getContext().state !== "running") {
        await Tone.start()
      }
      
      const synth = new Tone.PolySynth().toDestination()
      const now = Tone.now()
      
      // Pleasant "Ding-Dong" chime pattern
      synth.triggerAttackRelease(["E5", "C5"], "8n", now)
      synth.triggerAttackRelease(["G5", "E5"], "8n", now + 0.3)
      
    } catch (e) {
      // Fail silently if browser blocks sound auto-play
    }
  }

  return null
}