"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import * as Tone from "tone"
import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase } from "@/firebase"
import { useToast } from "@/hooks/use-toast"
import { Pill, Hash, BellRing, VolumeX, AlertCircle } from "lucide-react"
import { collection, query, where, doc } from "firebase/firestore"
import { ToastAction } from "@/components/ui/toast"

export function NotificationManager() {
  const { user, isUserLoading } = useUser()
  const db = useFirestore()
  const { toast, dismiss } = useToast()
  
  // Track specific medication IDs and the minute to prevent duplicate alerts
  const notifiedMinuteRef = useRef<string | null>(null)
  const notifiedIdsRef = useRef<Set<string>>(new Set())
  
  const [audioStarted, setAudioStarted] = useState(false)
  const activeLoopRef = useRef<Tone.Loop | null>(null)
  const activeSynthRef = useRef<Tone.PolySynth | null>(null)
  const currentToastId = useRef<string | null>(null)

  // Global gesture listener to unlock the Web Audio context
  useEffect(() => {
    const unlockAudio = async () => {
      if (Tone.getContext().state !== "running") {
        try {
          await Tone.start()
          setAudioStarted(true)
        } catch (e) {
          console.error("Failed to start Tone.js:", e)
        }
        // Keep listening but mark as started
      }
    };
    window.addEventListener("mousedown", unlockAudio)
    window.addEventListener("keydown", unlockAudio)
    return () => {
      window.removeEventListener("mousedown", unlockAudio)
      window.removeEventListener("keydown", unlockAudio)
    }
  }, [])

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
    if (currentToastId.current) {
      dismiss(currentToastId.current)
      currentToastId.current = null
    }
  }, [dismiss])

  const playNotificationSound = useCallback(async () => {
    // Ensure Tone is started
    if (Tone.getContext().state !== "running") {
      await Tone.start()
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
    } catch (e) { 
      console.error("Audio Playback Error:", e) 
    }
  }, [])

  useEffect(() => {
    if (!meds) return

    const checkInterval = setInterval(() => {
      const now = new Date()
      const currentHHMM = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`

      // Reset the notified set if the minute has changed
      if (notifiedMinuteRef.current !== currentHHMM) {
        notifiedIdsRef.current.clear()
        notifiedMinuteRef.current = currentHHMM
      }

      // Find medications due at this exact minute
      const dueMeds = meds.filter((m) => {
        if (!m.scheduledTimes || !Array.isArray(m.scheduledTimes)) return false
        return m.scheduledTimes.includes(currentHHMM)
      })

      if (dueMeds.length > 0) {
        // Check if any of these are "new" notifications (not yet notified in this minute)
        const newMedsToNotify = dueMeds.filter(m => !notifiedIdsRef.current.has(m.id))
        
        if (newMedsToNotify.length > 0) {
          // Mark as notified
          newMedsToNotify.forEach(m => notifiedIdsRef.current.add(m.id))
          
          // Trigger the alert (sound + toast)
          playNotificationSound()
          
          // Dismiss any stale medication toast
          if (currentToastId.current) {
            dismiss(currentToastId.current)
          }

          const { id } = toast({
            title: "MEDICATION ALERT",
            description: (
              <div className="space-y-4 mt-2 w-full min-w-[300px] animate-in fade-in duration-500">
                <div className="flex items-center gap-2 text-primary font-bold bg-primary/10 px-3 py-2 rounded-xl border border-primary/20 shadow-sm">
                  <BellRing className="h-4 w-4 text-secondary animate-pulse" /> 
                  Scheduled Time: {currentHHMM}
                </div>
                
                <div className="grid gap-3 max-h-[350px] overflow-y-auto pr-1">
                  {dueMeds.map((m) => (
                    <div key={m.id} className="flex flex-col border-l-4 border-secondary pl-4 py-3 bg-white dark:bg-card rounded-r-xl shadow-sm border border-muted/50 group hover:border-secondary transition-colors">
                      <div className="font-bold text-base text-primary flex items-center gap-2">
                        <Pill className="h-4 w-4 text-secondary group-hover:scale-110 transition-transform" /> 
                        <span className="truncate">{m.medicineName}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground font-bold uppercase">
                         <span className="bg-secondary/15 text-secondary px-2 py-0.5 rounded-md border border-secondary/10">{m.dosage}</span>
                         <span className="text-muted-foreground/30">•</span>
                         <span className="flex items-center gap-1 text-primary"><Hash className="h-3 w-3" /> {m.tabletCount} unit(s)</span>
                      </div>
                    </div>
                  ))}
                </div>
                
                <div className="text-[10px] text-muted-foreground italic border-t pt-3 font-semibold flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-secondary animate-ping" />
                  Sound playing until manually stopped
                </div>
              </div>
            ),
            action: (
              <ToastAction 
                altText="Stop Sound" 
                onClick={stopCurrentSound} 
                className="bg-primary text-white hover:bg-primary/90 font-bold border-none shadow-md h-12 px-6"
              >
                <VolumeX className="h-5 w-5 mr-2" /> Stop Sound
              </ToastAction>
            ),
            duration: 3600000, // Stay on screen for 1 hour unless stopped
          })
          currentToastId.current = id
        }
      }
    }, 1000)

    return () => clearInterval(checkInterval)
  }, [meds, toast, playNotificationSound, stopCurrentSound, dismiss])

  return null
}