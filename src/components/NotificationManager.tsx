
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

  const medsQuery = useMemoFirebase(() => {
    if (!user) return null
    return query(collection(db, "medicineSchedules"), where("patientId", "==", user.uid), where("isActive", "==", true))
  }, [user, db])

  const { data: meds } = useCollection(medsQuery)

  useEffect(() => {
    if (!meds || meds.length === 0) return

    const checkInterval = setInterval(() => {
      // Get current system time
      const now = new Date()
      const currentHHMM = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`

      // Only trigger once per minute to avoid multiple alerts for the same dose
      if (lastNotifiedMinute.current !== currentHHMM) {
        const medsToTake = meds.filter((m) => m.scheduledTimes.includes(currentHHMM))

        if (medsToTake.length > 0) {
          lastNotifiedMinute.current = currentHHMM
          playNotificationSound()
          
          // Construct combined notification message
          toast({
            title: "Time for Medication!",
            description: (
              <div className="space-y-2 mt-2">
                {medsToTake.map((m, idx) => (
                  <div key={idx} className="flex flex-col border-l-2 border-secondary pl-2 py-1">
                    <span className="font-bold text-primary">{m.medicineName}</span>
                    <span className="text-xs text-muted-foreground flex items-center gap-2">
                       <span>{m.dosage}</span>
                       <span>•</span>
                       <span className="flex items-center gap-0.5"><Hash className="h-3 w-3" /> {m.tabletCount || 1} tablets</span>
                    </span>
                  </div>
                ))}
              </div>
            ),
            action: (
              <div className="flex items-center gap-2 text-secondary">
                <Pill className="h-5 w-5" />
              </div>
            ),
          })
        }
      }
    }, 1000)

    return () => clearInterval(checkInterval)
  }, [meds])

  const playNotificationSound = async () => {
    try {
      // Browsers require a user gesture to start AudioContext
      if (Tone.getContext().state !== "running") {
        await Tone.start()
      }
      
      const synth = new Tone.PolySynth().toDestination()
      const now = Tone.now()
      
      // A pleasant "ding-dong" chime perfectly synced with your device
      synth.triggerAttackRelease(["E5", "C5"], "8n", now)
      synth.triggerAttackRelease(["G5", "E5"], "8n", now + 0.3)
      
    } catch (e) {
      // Fail silently if browser blocks sound due to no user interaction yet
    }
  }

  return null
}
