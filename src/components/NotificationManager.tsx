
"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import * as Tone from "tone"
import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase } from "@/firebase"
import { useToast } from "@/hooks/use-toast"
import { Pill, Hash, BellRing, VolumeX } from "lucide-react"
import { collection, query, where, doc } from "firebase/firestore"
import { ToastAction } from "@/components/ui/toast"

export function NotificationManager() {
  const { user, isUserLoading } = useUser()
  const db = useFirestore()
  const { toast, dismiss } = useToast()
  const lastNotifiedMinute = useRef<string | null>(null)
  const [audioStarted, setAudioStarted] = useState(false)
  const [isAlarmActive, setIsAlarmActive] = useState(false)
  const activeLoopRef = useRef<Tone.Loop | null>(null)
  const activeSynthRef = useRef<Tone.PolySynth | null>(null)
  const currentToastId = useRef<string | null>(null)

  // Handle user interaction to enable audio context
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

  const stopCurrentSound = useCallback(() => {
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
    setIsAlarmActive(false)
    if (currentToastId.current) {
      dismiss(currentToastId.current)
      currentToastId.current = null
    }
  }, [dismiss])

  const playNotificationSound = useCallback(async () => {
    if (!audioStarted) return
    
    // Stop any existing sound first
    if (activeLoopRef.current) {
      activeLoopRef.current.stop()
      activeLoopRef.current.dispose()
    }
    
    try {
      const synth = new Tone.PolySynth(Tone.Synth).toDestination()
      activeSynthRef.current = synth
      
      const loop = new Tone.Loop((time) => {
        // A simple, clear 4-note melodic sequence
        synth.triggerAttackRelease(["E5", "G5"], "8n", time)
        synth.triggerAttackRelease(["C5", "E5"], "8n", time + 0.5)
      }, "2n").start(0)
      
      Tone.getTransport().start()
      activeLoopRef.current = loop
      setIsAlarmActive(true)
    } catch (e) { 
      console.error("Audio playback failed", e) 
    }
  }, [audioStarted])

  useEffect(() => {
    if (!meds || meds.length === 0) return

    const checkInterval = setInterval(() => {
      const now = new Date()
      const currentHHMM = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`

      // Trigger if it's a new minute and we haven't notified for this minute yet
      if (lastNotifiedMinute.current !== currentHHMM) {
        const medsToTake = meds.filter((m) => {
          if (!m.scheduledTimes || !Array.isArray(m.scheduledTimes)) return false
          return m.scheduledTimes.includes(currentHHMM)
        })

        if (medsToTake.length > 0) {
          lastNotifiedMinute.current = currentHHMM
          playNotificationSound()
          
          const { id } = toast({
            title: "Medicine Alert!",
            description: (
              <div className="space-y-4 mt-2 w-full max-w-[340px] animate-in fade-in zoom-in duration-300">
                <div className="flex items-center gap-2 text-xs font-bold text-primary bg-primary/10 px-3 py-1.5 rounded-full w-fit border border-primary/20 shadow-sm">
                  <BellRing className="h-4 w-4 text-secondary animate-pulse" /> Due Now: {currentHHMM}
                </div>
                
                <div className="grid gap-2.5 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
                  {medsToTake.map((m) => (
                    <div key={m.id} className="flex flex-col border-l-4 border-secondary pl-4 py-2.5 bg-white dark:bg-card rounded-r-lg shadow-sm border border-muted hover:shadow-md transition-shadow">
                      <div className="font-bold text-base text-primary flex items-center gap-2">
                        <Pill className="h-4 w-4 text-secondary" /> 
                        <span className="truncate">{m.medicineName || "Medicine"}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1.5 text-xs text-muted-foreground font-bold uppercase tracking-tight">
                         <span className="bg-secondary/15 text-secondary-foreground px-2 py-0.5 rounded border border-secondary/10">{m.dosage || "N/A"}</span>
                         <span className="text-muted-foreground/30">•</span>
                         <span className="flex items-center gap-1 text-primary/90"><Hash className="h-3 w-3" /> {m.tabletCount || 1} unit(s)</span>
                      </div>
                    </div>
                  ))}
                </div>
                
                <div className="text-[11px] text-muted-foreground italic border-t pt-3 font-semibold flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-secondary animate-ping" />
                  Sound playing until you click "Stop Sound"
                </div>
              </div>
            ),
            action: (
              <ToastAction altText="Stop Sound" onClick={stopCurrentSound} className="bg-primary text-white hover:bg-primary/90 font-bold border-none shadow-md hover:scale-105 transition-transform h-12 px-6">
                <VolumeX className="h-5 w-5 mr-2" /> Stop Sound
              </ToastAction>
            ),
            // Indefinite duration for alarm behavior
            duration: 3600000, 
          })
          currentToastId.current = id
        }
      }
    }, 1000)

    return () => {
      clearInterval(checkInterval)
      // We explicitly DO NOT call stopCurrentSound() here because 
      // we want the sound to continue even if the meds list re-fetches.
    }
  }, [meds, toast, playNotificationSound, stopCurrentSound])

  return null
}
