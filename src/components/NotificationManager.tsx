
"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import * as Tone from "tone"
import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase } from "@/firebase"
import { useToast } from "@/hooks/use-toast"
import { Pill, Hash, BellRing, VolumeX } from "lucide-react"
import { collection, query, where, doc } from "firebase/firestore"
import { Button } from "@/components/ui/button"

export function NotificationManager() {
  const { user, isUserLoading } = useUser()
  const db = useFirestore()
  const { toast, dismiss } = useToast()
  
  // State for patient ID from storage
  const [patientSessionId, setPatientSessionId] = useState<string | null>(null)
  
  // Track notified IDs to prevent repeated triggers for the same med in the same minute
  const notifiedMinuteRef = useRef<string | null>(null)
  const notifiedIdsRef = useRef<Set<string>>(new Set())
  
  const activeLoopRef = useRef<Tone.Loop | null>(null)
  const activeSynthRef = useRef<Tone.PolySynth | null>(null)
  const currentToastId = useRef<string | null>(null)

  useEffect(() => {
    if (typeof window !== "undefined") {
      setPatientSessionId(localStorage.getItem("mediremind_patient_id"))
    }
  }, [])

  // Global gesture listener to unlock the Web Audio context
  useEffect(() => {
    const unlockAudio = async () => {
      if (Tone.getContext().state !== "running") {
        try {
          await Tone.start()
        } catch (e) {
          console.error("Failed to start Tone.js:", e)
        }
      }
    };
    window.addEventListener("mousedown", unlockAudio)
    window.addEventListener("keydown", unlockAudio)
    return () => {
      window.removeEventListener("mousedown", unlockAudio)
      window.removeEventListener("keydown", unlockAudio)
    }
  }, [])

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
    if (currentToastId.current) {
      dismiss(currentToastId.current)
      currentToastId.current = null
    }
  }, [dismiss])

  const playNotificationSound = useCallback(async () => {
    try {
      if (Tone.getContext().state !== "running") {
        await Tone.start()
      }
      
      if (activeLoopRef.current) {
        activeLoopRef.current.stop()
        activeLoopRef.current.dispose()
      }
      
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

      // Clear notified IDs if the minute has passed
      if (notifiedMinuteRef.current !== currentHHMM) {
        notifiedIdsRef.current.clear()
        notifiedMinuteRef.current = currentHHMM
      }

      const dueMeds = meds.filter((m) => {
        if (!m.scheduledTimes || !Array.isArray(m.scheduledTimes)) return false
        return m.scheduledTimes.includes(currentHHMM)
      })

      if (dueMeds.length > 0) {
        // Find meds that haven't triggered an alert yet this minute
        const newMedsToNotify = dueMeds.filter(m => !notifiedIdsRef.current.has(m.id))
        
        if (newMedsToNotify.length > 0) {
          newMedsToNotify.forEach(m => notifiedIdsRef.current.add(m.id))
          
          // Only play sound and show toast if not already showing one for this batch
          playNotificationSound()
          
          if (currentToastId.current) {
            dismiss(currentToastId.current)
          }

          const { id } = toast({
            title: "MEDICATION ALERT",
            description: (
              <div className="space-y-4 mt-2 w-full min-w-[320px] animate-in fade-in duration-500">
                <div className="flex items-center gap-2 text-primary font-bold bg-primary/10 px-3 py-2 rounded-xl border border-primary/20 shadow-sm">
                  <BellRing className="h-4 w-4 text-secondary animate-pulse" /> 
                  Scheduled Time: {currentHHMM}
                </div>
                
                <div className="grid gap-3 max-h-[300px] overflow-y-auto pr-1">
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
                
                <div className="pt-2">
                  <Button 
                    onClick={stopCurrentSound} 
                    className="w-full h-12 bg-primary text-white hover:bg-primary/90 font-bold shadow-lg flex items-center justify-center gap-2 rounded-xl"
                  >
                    <VolumeX className="h-5 w-5" />
                    STOP ALERT & SOUND
                  </Button>
                </div>

                <div className="text-[10px] text-muted-foreground italic border-t pt-2 font-semibold flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-secondary animate-ping" />
                  Alarm active until stopped manually
                </div>
              </div>
            ),
            duration: 3600000, // Stay for 1 hour or until manual stop
          })
          currentToastId.current = id
        }
      }
    }, 1000)

    return () => clearInterval(checkInterval)
  }, [meds, toast, playNotificationSound, stopCurrentSound, dismiss])

  return null
}
