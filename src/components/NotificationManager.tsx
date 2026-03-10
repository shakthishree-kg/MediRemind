
"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import * as Tone from "tone"
import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase } from "@/firebase"
import { useToast } from "@/hooks/use-toast"
import { Pill, Hash, BellRing, VolumeX, UtensilsCrossed } from "lucide-react"
import { collection, query, where, doc } from "firebase/firestore"
import { Button } from "@/components/ui/button"

export function NotificationManager() {
  const { user, isUserLoading } = useUser()
  const db = useFirestore()
  const { toast, dismiss } = useToast()
  
  const [patientSessionId, setPatientSessionId] = useState<string | null>(null)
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

  const showMedicationToast = useCallback((medList: any[], timeLabel: string) => {
    if (currentToastId.current) {
      dismiss(currentToastId.current)
    }

    const { id } = toast({
      title: "MEDICATION ALERT",
      description: (
        <div className="space-y-4 mt-2 w-full min-w-[320px] animate-in fade-in duration-500">
          <div className="flex items-center gap-2 text-primary font-bold bg-primary/10 px-3 py-2 rounded-xl border border-primary/20 shadow-sm">
            <BellRing className="h-4 w-4 text-secondary animate-pulse" /> 
            Scheduled Time: {timeLabel}
          </div>
          
          <div className="grid gap-3 max-h-[300px] overflow-y-auto pr-1">
            {medList.map((m) => (
              <div key={m.id || Math.random()} className="flex flex-col border-l-4 border-secondary pl-4 py-3 bg-white dark:bg-card rounded-r-xl shadow-sm border border-muted/50 group hover:border-secondary transition-colors">
                <div className="font-bold text-base text-primary flex items-center gap-2">
                  <Pill className="h-4 w-4 text-secondary group-hover:scale-110 transition-transform" /> 
                  <span className="truncate">{m.medicineName}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 mt-2 text-[10px] text-muted-foreground font-bold uppercase">
                   <span className="bg-secondary/15 text-secondary px-2 py-0.5 rounded-md border border-secondary/10">{m.dosage}</span>
                   <span className="text-muted-foreground/30">•</span>
                   <span className="flex items-center gap-1 text-primary"><Hash className="h-3 w-3" /> {m.tabletCount} unit(s)</span>
                   <span className="text-muted-foreground/30">•</span>
                   <span className="flex items-center gap-1 text-secondary">
                     <UtensilsCrossed className="h-3 w-3" /> {m.foodInstruction || "after"} food
                   </span>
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
        </div>
      ),
      duration: 3600000, 
    })
    currentToastId.current = id
  }, [toast, dismiss, stopCurrentSound])

  useEffect(() => {
    const handleTriggerDemo = async () => {
      await Tone.start()
      playNotificationSound()
      const demoMeds = [
        { medicineName: "Preview Medicine A", dosage: "500mg", tabletCount: 1, foodInstruction: "before" },
        { medicineName: "Preview Medicine B", dosage: "200mg", tabletCount: 2, foodInstruction: "after" }
      ]
      showMedicationToast(demoMeds, "NOW (Demo)")
    }

    window.addEventListener("mediremind-trigger-demo", handleTriggerDemo)
    return () => window.removeEventListener("mediremind-trigger-demo", handleTriggerDemo)
  }, [playNotificationSound, showMedicationToast])

  useEffect(() => {
    if (!meds) return

    const checkInterval = setInterval(() => {
      const now = new Date()
      const currentHHMM = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`

      if (notifiedMinuteRef.current !== currentHHMM) {
        notifiedIdsRef.current.clear()
        notifiedMinuteRef.current = currentHHMM
      }

      const dueMeds = meds.filter((m) => {
        if (!m.scheduledTimes || !Array.isArray(m.scheduledTimes)) return false
        return m.scheduledTimes.includes(currentHHMM)
      })

      if (dueMeds.length > 0) {
        const newMedsToNotify = dueMeds.filter(m => !notifiedIdsRef.current.has(m.id))
        
        if (newMedsToNotify.length > 0) {
          newMedsToNotify.forEach(m => notifiedIdsRef.current.add(m.id))
          playNotificationSound()
          showMedicationToast(dueMeds, currentHHMM)
        }
      }
    }, 1000)

    return () => clearInterval(checkInterval)
  }, [meds, playNotificationSound, showMedicationToast])

  return null
}
