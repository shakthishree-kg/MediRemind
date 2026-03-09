"use client"

import { useEffect, useState } from "react"
import { storage, Medication } from "@/lib/storage"
import { AppLayout } from "@/components/layout/AppLayout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Plus, Trash2, Pill, Clock, Scale } from "lucide-react"

export default function MedicationsPage() {
  const [meds, setMeds] = useState<Medication[]>([])
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [newMed, setNewMed] = useState({ name: "", dosage: "", time: "08:00" })

  useEffect(() => {
    setMeds(storage.getMedications())
  }, [])

  const handleAdd = () => {
    if (newMed.name && newMed.dosage && newMed.time) {
      const med: Medication = {
        id: crypto.randomUUID(),
        ...newMed
      }
      storage.saveMedication(med)
      setMeds(storage.getMedications())
      setNewMed({ name: "", dosage: "", time: "08:00" })
      setIsAddOpen(false)
    }
  }

  const handleDelete = (id: string) => {
    storage.deleteMedication(id)
    setMeds(storage.getMedications())
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-headline font-bold text-primary">All Medications</h1>
            <p className="text-muted-foreground">Manage and track your full list of medicines.</p>
          </div>
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button className="bg-secondary text-secondary-foreground hover:bg-secondary/90">
                <Plus className="h-5 w-5 mr-2" />
                Add Medicine
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle className="text-2xl font-headline font-bold text-primary">Add New Medicine</DialogTitle>
              </DialogHeader>
              <div className="grid gap-6 py-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Medicine Name</label>
                  <Input
                    placeholder="e.g. Paracetamol"
                    value={newMed.name}
                    onChange={(e) => setNewMed({ ...newMed, name: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Dosage</label>
                    <Input
                      placeholder="e.g. 500mg"
                      value={newMed.dosage}
                      onChange={(e) => setNewMed({ ...newMed, dosage: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Time</label>
                    <Input
                      type="time"
                      value={newMed.time}
                      onChange={(e) => setNewMed({ ...newMed, time: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
                <Button type="button" onClick={handleAdd} className="bg-primary">Save Medication</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {meds.length === 0 ? (
            <div className="col-span-full py-20 text-center">
              <Pill className="h-16 w-16 mx-auto mb-4 opacity-10" />
              <p className="text-muted-foreground text-lg">No medications added yet.</p>
            </div>
          ) : (
            meds.map((med) => (
              <Card key={med.id} className="border-none shadow-sm hover:shadow-md transition-shadow relative group">
                <CardHeader>
                  <div className="flex items-center justify-between mb-2">
                    <div className="p-2 bg-accent rounded-lg text-secondary">
                      <Pill className="h-5 w-5" />
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => handleDelete(med.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <CardTitle className="text-xl text-primary">{med.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center text-sm text-muted-foreground">
                      <Scale className="h-4 w-4 mr-2 text-secondary" />
                      Dosage: <span className="font-medium text-foreground ml-1">{med.dosage}</span>
                    </div>
                    <div className="flex items-center text-sm text-muted-foreground">
                      <Clock className="h-4 w-4 mr-2 text-secondary" />
                      Scheduled: <span className="font-medium text-foreground ml-1">{med.time}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </AppLayout>
  )
}