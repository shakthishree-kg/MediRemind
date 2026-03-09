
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
  const activeSynthRef = useRef<Tone.PolySynth | null>(null)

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

  const patientSessionId = typeof window !== "undefined" ? localStorage.getItem("mediremind_patient_id") : null
  const hiRef = useMemoFirebase(() => user ? doc(db, "hospitalIncharges", user.uid) : null, [user, db])
  const { data: hiProfile } = useDoc(hiRef)

  const medsQuery = useMemoFirebase(() => {
    if (!db || !user || isUserLoading) return null
    if (hiProfile) {
      return query(collection(db, "medicineSchedules"), where("hospitalInchargeId", "==", user.uid), where("isActive", "==", true))
    }
    const targetId = patientSessionId || user.uid
    return targetId ? query(collection(db, "medicineSchedules"), where("patientId", "==", targetId), where("isActive", "==", true)) : null
  }, [user, isUserLoading, hiProfile, patientSessionId, db])

  const { data: meds } = useCollection(medsQuery)

  const stopCurrentSound = () => {
    if (activeLoopRef.current) {
      activeLoopRef.current.stop()
      activeLoopRef.current.dispose()
      activeLoopRef.current = null
    }
    if (activeSynthRef.current) {
      activeSynthRef.current.releaseAll()
      activeSynthRef.current.dispose()
      activeSynthRef.current = null
    }
    Tone.getTransport().stop()
  }

  useEffect(() => {
    if (!meds || meds.length === 0) return

    const checkInterval = setInterval(() => {
      const now = new Date()
      const currentHHMM = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`

      if (lastNotifiedMinute.current !== currentHHMM) {
        const medsToTake = meds.filter((m) => {
          if (!m.scheduledTimes || !Array.isArray(m.scheduledTimes)) return false
          return m.scheduledTimes.includes(currentHHMM)
        })

        if (medsToTake.length > 0) {
          lastNotifiedMinute.current = currentHHMM
          playNotificationSound(30)
          
          toast({
            title: "Medicine Alert!",
            description: (
              <div className="space-y-4 mt-4 w-full">
                <div className="flex items-center gap-2 text-sm font-bold text-primary bg-primary/10 px-3 py-1.5 rounded-lg w-fit">
                  <BellRing className="h-4 w-4 text-secondary" /> Due Now: {currentHHMM}
                </div>
                <div className="flex flex-col gap-2">
                  {medsToTake.map((m) => (
                    <div key={m.id} className="flex flex-col border-l-4 border-secondary pl-3 py-2 bg-muted/30 rounded-r-md shadow-sm">
                      <div className="font-bold text-primary flex items-center gap-2">
                        <Pill className="h-4 w-4 text-secondary" /> 
                        <span>{m.medicineName || "Unknown Medicine"}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground font-semibold">
                         <span className="bg-secondary/15 text-secondary px-2 py-0.5 rounded">{m.dosage || "N/A"}</span>
                         <span>•</span>
                         <span className="flex items-center gap-1 text-primary/80"><Hash className="h-3 w-3" /> {m.tabletCount || 1} unit(s)</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="text-[10px] text-muted-foreground italic pt-1 border-t">
                  Chime will play for 30 seconds.
                </div>
              </div>
            ),
            action: (
              <ToastAction altText="Stop Sound" onClick={stopCurrentSound} className="bg-primary text-white hover:bg-primary/90">
                <VolumeX className="h-4 w-4 mr-1" /> Stop Sound
              </ToastAction>
            ),
            duration: 30000,
          })
        }
      }
    }, 1000)

    return () => clearInterval(checkInterval)
  }, [meds])

  const playNotificationSound = async (durationSeconds: number) => {
    if (!audioStarted) return
    stopCurrentSound()
    try {
      const synth = new Tone.PolySynth(Tone.Synth).toDestination()
      activeSynthRef.current = synth
      
      const loop = new Tone.Loop((time) => {
        synth.triggerAttackRelease(["E5", "G5"], "8n", time)
        synth.triggerAttackRelease(["C5", "E5"], "8n", time + 0.5)
      }, "2n").start(0)
      
      Tone.getTransport().start()
      activeLoopRef.current = loop
      
      setTimeout(() => { 
        if (activeLoopRef.current === loop) stopCurrentSound() 
      }, durationSeconds * 1000)
    } catch (e) { 
      console.error("Audio playback failed", e) 
    }
  }

  return null
}
