"use client"

import { useEffect } from "react"
import * as Tone from "tone"
import { useUser, useFirestore, useCollection, useMemoFirebase } from "@/firebase"
import { toast } from "@/hooks/use-toast"
import { Pill } from "lucide-react"
import { collection, query, where } from "firebase/firestore"

export function NotificationManager() {
  const { user } = useUser()
  const db = useFirestore()

  const medsQuery = useMemoFirebase(() => {
    if (!user) return null
    return query(collection(db, "medicineSchedules"), where("patientId", "==", user.uid), where("isActive", "==", true))
  }, [user, db])

  const { data: meds } = useCollection(medsQuery)

  useEffect(() => {
    if (!meds) return

    const checkInterval = setInterval(() => {
      const now = new Date()
      const currentHHMM = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`
      const seconds = now.getSeconds()

      // Only trigger at the start of the minute
      if (seconds === 0) {
        const medsToTake = meds.filter((m) => m.scheduledTimes.includes(currentHHMM))

        if (medsToTake.length > 0) {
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
    }, 1000)

    return () => clearInterval(checkInterval)
  }, [meds])

  const playNotificationSound = async () => {
    try {
      await Tone.start()
      const synth = new Tone.PolySynth().toDestination()
      const now = Tone.now()
      synth.triggerAttackRelease(["C4", "E4", "G4"], "8n", now)
      synth.triggerAttackRelease(["C4", "E4", "G4"], "8n", now + 0.2)
    } catch (e) {
      console.warn("Audio playback failed", e)
    }
  }

  return null
}
