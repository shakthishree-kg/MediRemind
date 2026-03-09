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
  
  // Track specific medication IDs already notified in the current minute
  const notifiedIdsRef = useRef<Set<string>>(new Set())
  const lastCheckedMinute = useRef<string | null>(null)
  
  const [audioStarted, setAudioStarted] = useState(false)
  const [isAlarmActive, setIsAlarmActive] = useState(false)
  const activeLoopRef = useRef<Tone.Loop | null>(null)
  const activeSynthRef = useRef<Tone.PolySynth | null>(null)
  const currentToastId = useRef<string | null>(null)

  // Audio Context handling for global gestures
  useEffect(() => {
    const handleGesture = async () => {
      if (!audioStarted) {
        try {
          await Tone.start()
          setAudioStarted(true)
        } catch (e) {
          console.error("Audio Start Error", e)
        }
        window.removeEventListener("mousedown", handleGesture)
      }
    }
    window.addEventListener("mousedown", handleGesture)
    return () => window.removeEventListener("mousedown", handleGesture)
  }, [audioStarted])

  const patientSessionId = typeof window !== "undefined" ? localStorage.getItem("mediremind_patient_id") : null
  const hiRef = useMemoFirebase(() => user ? doc(db, "hospitalIncharges", user.uid) : null, [user, db])
  const { data: hiProfile } = useDoc(hiRef)

  const medsQuery = useMemoFirebase(() => {
    if (!db || !user || isUserLoading) return null
    // If staff, monitor all active meds assigned by them
    if (hiProfile) {
      return query(collection(db, "medicineSchedules"), where("hospitalInchargeId", "==", user.uid), where("isActive", "==", true))
    }
    // If patient, monitor their own meds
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
    // Ensure Tone is started
    if (Tone.getContext().state !== "running") {
      await Tone.start()
      setAudioStarted(true)
    }
    
    // Stop any existing sound
    if (activeLoopRef.current) {
      activeLoopRef.current.stop()
      activeLoopRef.current.dispose()
    }
    
    try {
      const synth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: "triangle" },
        envelope: { attack: 0.1, decay: 0.2, sustain: 0.5, release: 1 }
      }).toDestination()
      activeSynthRef.current = synth
      
      const loop = new Tone.Loop((time) => {
        synth.triggerAttackRelease(["E5", "G5"], "8n", time)
        synth.triggerAttackRelease(["C5", "E5"], "8n", time + 0.4)
      }, "1.5n").start(0)
      
      Tone.getTransport().start()
      activeLoopRef.current = loop
      setIsAlarmActive(true)
    } catch (e) { 
      console.error("Audio Loop Error", e) 
    }
  }, [])

  useEffect(() => {
    if (!meds || meds.length === 0) return

    const checkInterval = setInterval(() => {
      const now = new Date()
      const currentHHMM = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`

      // Clear notified list if the minute has changed
      if (lastCheckedMinute.current !== currentHHMM) {
        notifiedIdsRef.current.clear()
        lastCheckedMinute.current = currentHHMM
      }

      // Find meds scheduled for NOW that haven't been notified yet
      const medsToNotify = meds.filter((m) => {
        if (!m.scheduledTimes || !Array.isArray(m.scheduledTimes)) return false
        const isScheduledNow = m.scheduledTimes.includes(currentHHMM)
        const notYetNotified = !notifiedIdsRef.current.has(m.id)
        return isScheduledNow && notYetNotified
      })

      if (medsToNotify.length > 0) {
        // Mark these as notified immediately
        medsToNotify.forEach(m => notifiedIdsRef.current.add(m.id))
        
        // Use all meds due for this minute for the display (including already notified ones)
        const allMedsThisMinute = meds.filter(m => m.scheduledTimes?.includes(currentHHMM))
        
        playNotificationSound()
        
        // Dismiss existing toast to refresh the list if needed
        if (currentToastId.current) {
          dismiss(currentToastId.current)
        }

        const { id } = toast({
          title: "Medicine Alert!",
          description: (
            <div className="space-y-4 mt-2 w-full max-w-[340px] animate-in fade-in zoom-in duration-300">
              <div className="flex items-center gap-2 text-xs font-bold text-primary bg-primary/10 px-3 py-1.5 rounded-full w-fit border border-primary/20 shadow-sm">
                <BellRing className="h-4 w-4 text-secondary animate-pulse" /> Scheduled Time: {currentHHMM}
              </div>
              
              <div className="grid gap-2.5 max-h-[300px] overflow-y-auto pr-1">
                {allMedsThisMinute.map((m) => (
                  <div key={m.id} className="flex flex-col border-l-4 border-secondary pl-4 py-2.5 bg-white dark:bg-card rounded-r-lg shadow-sm border border-muted">
                    <div className="font-bold text-base text-primary flex items-center gap-2">
                      <Pill className="h-4 w-4 text-secondary" /> 
                      <span className="truncate">{m.medicineName || "Medicine"}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-1.5 text-xs text-muted-foreground font-bold uppercase">
                       <span className="bg-secondary/15 text-secondary px-2 py-0.5 rounded">{m.dosage || "N/A"}</span>
                       <span className="text-muted-foreground/30">•</span>
                       <span className="flex items-center gap-1 text-primary"><Hash className="h-3 w-3" /> {m.tabletCount || 1} unit(s)</span>
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="text-[11px] text-muted-foreground italic border-t pt-3 font-semibold flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-secondary animate-ping" />
                Chime playing until you click Stop Sound
              </div>
            </div>
          ),
          action: (
            <ToastAction altText="Stop Sound" onClick={stopCurrentSound} className="bg-primary text-white hover:bg-primary/90 font-bold border-none shadow-md h-12 px-6">
              <VolumeX className="h-5 w-5 mr-2" /> Stop Sound
            </ToastAction>
          ),
          duration: 3600000, // Persistent for 1 hour
        })
        currentToastId.current = id
      }
    }, 1000)

    return () => clearInterval(checkInterval)
  }, [meds, toast, playNotificationSound, stopCurrentSound, dismiss])

  return null
}