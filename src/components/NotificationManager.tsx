"use client"

import { useEffect, useState } from "react"
import * as Tone from "tone"
import { storage, Medication } from "@/lib/storage"
import { toast } from "@/hooks/use-toast"
import { Pill, BellRing } from "lucide-react"

export function NotificationManager() {
  const [meds, setMeds] = useState<Medication[]>([])

  useEffect(() => {
    const loadMeds = () => setMeds(storage.getMedications())
    loadMeds()
    const intervalId = setInterval(loadMeds, 10000) // Check storage changes every 10s

    const checkInterval = setInterval(() => {
      const now = new Date()
      const currentHHMM = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`
      const seconds = now.getSeconds()

      // Only trigger at the start of the minute
      if (seconds === 0) {
        const medsToTake = storage.getMedications().filter((m) => m.time === currentHHMM)

        if (medsToTake.length > 0) {
          playNotificationSound()
          medsToTake.forEach((m) => {
            toast({
              title: "Time for Medication!",
              description: `Please take ${m.dosage} of ${m.name}.`,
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

    return () => {
      clearInterval(intervalId)
      clearInterval(checkInterval)
    }
  }, [])

  const playNotificationSound = async () => {
    await Tone.start()
    const synth = new Tone.PolySynth().toDestination()
    const now = Tone.now()
    synth.triggerAttackRelease(["C4", "E4", "G4"], "8n", now)
    synth.triggerAttackRelease(["C4", "E4", "G4"], "8n", now + 0.2)
  }

  return null
}