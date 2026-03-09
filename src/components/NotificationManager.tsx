"use client"

import { useEffect, useRef, useState } from "react"
import * as Tone from "tone"
import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase } from "@/firebase"
import { toast } from "@/hooks/use-toast"
import { Pill, Hash, BellRing, VolumeX } from "lucide-react"
import { collection, query, where, doc } from "firebase/firestore"
import { ToastAction } from "@/components/ui/toast"

export function NotificationManager() {
  const { user, isUserLoading } = useUser()
  const db = useFirestore()
  const lastNotifiedMinute = useRef<string | null>(null)
  const [audioStarted, setAudioStarted] = useState(false)
  const activeLoopRef = useRef<Tone.Loop | null>(null)

  // Start Tone.js on first user interaction to satisfy browser policy
  useEffect(() => {
    const handleGesture = async () => {
      if (!audioStarted) {
        await Tone.start()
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

  const stopCurrentSound = () => {
    if (activeLoopRef.current) {
      activeLoopRef.current.stop()
      activeLoopRef.current.dispose()
      activeLoopRef.current = null
    }
  }

  useEffect(() => {
    if (!meds || meds.length === 0) return

    const checkInterval = setInterval(() => {
      const now = new Date()
      const currentHHMM = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`

      if (lastNotifiedMinute.current !== currentHHMM) {
        const medsToTake = meds.filter((m) => m.scheduledTimes.includes(currentHHMM))

        if (medsToTake.length > 0) {
          lastNotifiedMinute.current = currentHHMM
          playNotificationSound(30) // Play for 30 seconds
          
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
            action: (
              <ToastAction altText="Stop Sound" onClick={stopCurrentSound} className="bg-secondary text-secondary-foreground">
                <VolumeX className="h-4 w-4 mr-1" /> Stop Alert
              </ToastAction>
            ),
            duration: 30000, // Show toast for 30 seconds to match audio
          })
        }
      }
    }, 1000)

    return () => clearInterval(checkInterval)
  }, [meds, hiProfile])

  const playNotificationSound = async (durationSeconds: number) => {
    if (!audioStarted) return
    
    // Stop any existing sound first
    stopCurrentSound()
    
    try {
      const synth = new Tone.PolySynth(Tone.Synth).toDestination()
      
      // Create a repeating loop of the "Ding-Dong" chime
      const loop = new Tone.Loop((time) => {
        synth.triggerAttackRelease(["E5", "C5"], "8n", time)
        synth.triggerAttackRelease(["G5", "E5"], "8n", time + 0.5)
      }, "2n").start(0)

      Tone.getTransport().start()
      activeLoopRef.current = loop

      // Stop the loop after the specified duration automatically if not stopped manually
      setTimeout(() => {
        if (activeLoopRef.current === loop) {
          stopCurrentSound()
        }
      }, durationSeconds * 1000)

    } catch (e) {
      console.error("Audio playback failed", e)
    }
  }

  return null
}