"use client"

import { useEffect, useRef, useState } from "react"
import * as Tone from "tonal" // Note: Tone.js is actually 'tone' in package.json, using imported 'tone' below
import * as ToneJS from "tone"
import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase } from "@/firebase"
import { toast } from "@/hooks/use-toast"
import { Pill, Hash, BellRing } from "lucide-react"
import { collection, query, where, doc } from "firebase/firestore"

export function NotificationManager() {
  const { user, isUserLoading } = useUser()
  const db = useFirestore()
  const lastNotifiedMinute = useRef<string | null>(null)
  const [audioStarted, setAudioStarted] = useState(false)

  // Start Tone.js on first user interaction
  useEffect(() => {
    const handleGesture = async () => {
      if (!audioStarted) {
        await ToneJS.start()
        setAudioStarted(true)
        window.removeEventListener("click", handleGesture)
      }
    }
    window.addEventListener("click", handleGesture)
    return () => window.removeEventListener("click", handleGesture)
  }, [audioStarted])

  // Determine the correct patient ID to listen for (if patient)
  const patientSessionId = typeof window !== "undefined" ? localStorage.getItem("mediremind_patient_id") : null
  
  // Check if current user is an HI
  const hiRef = useMemoFirebase(() => user ? doc(db, "hospitalIncharges", user.uid) : null, [user, db])
  const { data: hiProfile } = useDoc(hiRef)

  const medsQuery = useMemoFirebase(() => {
    if (!db || !user || isUserLoading) return null
    
    // If staff, monitor all patients they manage
    if (hiProfile) {
      return query(
        collection(db, "medicineSchedules"), 
        where("hospitalInchargeId", "==", user.uid), 
        where("isActive", "==", true)
      )
    }
    
    // If patient, monitor their own schedule
    const targetId = patientSessionId || user.uid
    if (targetId) {
      return query(
        collection(db, "medicineSchedules"), 
        where("patientId", "==", targetId), 
        where("isActive", "==", true)
      )
    }
    
    return null
  }, [user, isUserLoading, hiProfile, patientSessionId, db])

  const { data: meds } = useCollection(medsQuery)

  useEffect(() => {
    if (!meds || meds.length === 0) return

    const checkInterval = setInterval(() => {
      const now = new Date()
      const currentHHMM = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`

      if (lastNotifiedMinute.current !== currentHHMM) {
        const medsToTake = meds.filter((m) => m.scheduledTimes.includes(currentHHMM))

        if (medsToTake.length > 0) {
          lastNotifiedMinute.current = currentHHMM
          playNotificationSound()
          
          toast({
            title: hiProfile ? "Staff Alert: Patient Meds Due" : "Time for Your Medication!",
            description: (
              <div className="space-y-3 mt-3">
                <div className="flex items-center gap-2 text-sm font-medium border-b pb-2 text-primary">
                  <BellRing className="h-4 w-4" /> Scheduled for {currentHHMM}
                </div>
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
                         <Hash className="h-3 w-3" /> {m.tabletCount || 1} unit(s)
                       </span>
                    </span>
                  </div>
                ))}
              </div>
            ),
            duration: 15000,
          })
        }
      }
    }, 1000)

    return () => clearInterval(checkInterval)
  }, [meds, hiProfile])

  const playNotificationSound = async () => {
    try {
      const synth = new ToneJS.PolySynth().toDestination()
      const now = ToneJS.now()
      // Pleasant "Ding-Dong" chime pattern
      synth.triggerAttackRelease(["E5", "C5"], "8n", now)
      synth.triggerAttackRelease(["G5", "E5"], "8n", now + 0.3)
    } catch (e) {
      // Fail silently (browser blocks autoplay)
    }
  }

  return null
}
