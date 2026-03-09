
"use client"

import { useEffect, useRef, useState } from "react"
import * as Tone from "tone"
import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase } from "@/firebase"
import { useToast } from "@/hooks/use-toast"
import { Pill, Hash, BellRing, VolumeX } from "lucide-react"
import { collection, query, where, doc } from "firebase/firestore"
import { ToastAction } from "@/components/ui/toast"

export function NotificationManager() {
  const { user, isUserLoading } = useUser()
  const db = useFirestore()
  const { toast } = useToast()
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
          playNotificationSound()
          
          toast({
            title: "Medicine Alert!",
            description: (
              <div className="space-y-3 mt-2 w-full max-w-[320px]">
                <div className="flex items-center gap-2 text-xs font-bold text-primary bg-primary/10 px-2 py-1 rounded-md w-fit">
                  <BellRing className="h-3.5 w-3.5 text-secondary" /> Due Now: {currentHHMM}
                </div>
                <div className="grid gap-2 max-h-[240px] overflow-y-auto pr-1">
                  {medsToTake.map((m) => (
                    <div key={m.id} className="flex flex-col border-l-4 border-secondary pl-3 py-2 bg-muted/40 rounded-r-sm shadow-sm">
                      <div className="font-bold text-sm text-primary flex items-center gap-2">
                        <Pill className="h-3.5 w-3.5 text-secondary" /> 
                        <span className="truncate">{m.medicineName || "Medicine"}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-[11px] text-muted-foreground font-semibold">
                         <span className="bg-secondary/20 text-secondary-foreground px-1.5 py-0.5 rounded border border-secondary/10">{m.dosage || "N/A"}</span>
                         <span>•</span>
                         <span className="flex items-center gap-1 text-primary/80"><Hash className="h-2.5 w-2.5" /> {m.tabletCount || 1} unit(s)</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="text-[10px] text-muted-foreground italic border-t pt-2 font-medium">
                  Sound will play and alert will stay until you click "Stop Sound".
                </div>
              </div>
            ),
            action: (
              <ToastAction altText="Stop Sound" onClick={stopCurrentSound} className="bg-primary text-white hover:bg-primary/90 font-bold border-none">
                <VolumeX className="h-4 w-4 mr-1" /> Stop Sound
              </ToastAction>
            ),
            duration: 3600000, // 1 hour duration ensures it stays until user clicks Stop
          })
        }
      }
    }, 1000)

    return () => {
      clearInterval(checkInterval)
      stopCurrentSound()
    }
  }, [meds, toast])

  const playNotificationSound = async () => {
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
    } catch (e) { 
      console.error("Audio playback failed", e) 
    }
  }

  return null
}
