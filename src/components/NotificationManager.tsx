
"use client"

import { useEffect, useRef } from "react"
import * as Tone from "tone"
import { useUser, useFirestore, useCollection, useMemoFirebase } from "@/firebase"
import { toast } from "@/hooks/use-toast"
import { Pill } from "lucide-react"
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
          
          medsToTake.forEach((m) => {
            toast({
              title: "Time for Medication!",
              description: `Please take ${m.dosage} of ${m.medicineName}.`,
              action: (
                <div className="flex items-center gap-2 text-secondary">
                  <Pill className="h-4 w-4" />
                </div>
              ),
            })
          })
        }
      }
    }, 1000) // Check every second to be precise

    return () => clearInterval(checkInterval)
  }, [meds])

  const playNotificationSound = async () => {
    try {
      // Initialize Tone if it hasn't started (requires user gesture elsewhere in app)
      if (Tone.getContext().state !== "running") {
        await Tone.start()
      }
      
      const synth = new Tone.PolySynth().toDestination()
      const now = Tone.now()
      
      // A pleasant "ding-dong" chime
      synth.triggerAttackRelease(["E5", "C5"], "8n", now)
      synth.triggerAttackRelease(["G5", "E5"], "8n", now + 0.3)
      
    } catch (e) {
      console.warn("Audio playback failed. This is usually due to browser autoplay policies.", e)
    }
  }

  return null
}
