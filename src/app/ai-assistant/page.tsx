"use client"

import { useState } from "react"
import { AppLayout } from "@/components/layout/AppLayout"
import { getDrugInformation } from "@/ai/flows/ai-drug-info-assistant"
import { Card, CardContent, CardHeader, CardTitle } from "lucide-react"
import { Card as ShadCard, CardContent as ShadCardContent, CardHeader as ShadCardHeader, CardTitle as ShadCardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { BrainCircuit, Search, Loader2, Info, Sparkles } from "lucide-react"

const SAMPLES = ["Ibuprofen", "Metformin", "Atorvastatin", "Amlodipine", "Levothyroxine"]

export default function AIAssistantPage() {
  const [query, setQuery] = useState("")
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<string | null>(null)
  const [searchedMedicine, setSearchedMedicine] = useState("")

  const handleSearch = async (e?: React.FormEvent, sampleQuery?: string) => {
    if (e) e.preventDefault()
    const medicineToSearch = sampleQuery || query
    if (!medicineToSearch) return
    
    setLoading(true)
    setResult(null)
    setSearchedMedicine(medicineToSearch)
    if (!sampleQuery) setQuery(medicineToSearch)

    try {
      const response = await getDrugInformation({ medicineName: medicineToSearch })
      setResult(response.info)
    } catch (error) {
      setResult("I apologize, but I encountered an error while retrieving information. Please ensure you have a valid internet connection and try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-headline font-bold text-primary flex items-center gap-3">
            <BrainCircuit className="h-8 w-8 text-secondary" />
            AI Drug Info Assistant
          </h1>
          <p className="text-muted-foreground">
            Enter a medication name to get a brief, factual summary of its uses and purpose.
          </p>
        </div>

        <ShadCard className="border-none shadow-sm overflow-hidden bg-white rounded-3xl">
          <ShadCardContent className="p-6">
            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  placeholder="Enter medicine name (e.g. Paracetamol...)"
                  className="pl-10 h-12 bg-muted/30 border-none focus-visible:ring-primary text-lg"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={loading} className="h-12 px-8 bg-primary hover:bg-primary/90 rounded-xl font-bold shadow-md">
                {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <><Sparkles className="h-4 w-4 mr-2" /> Ask AI</>}
              </Button>
            </form>
            
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider mr-1">Quick Samples:</span>
              {SAMPLES.map((sample) => (
                <button
                  key={sample}
                  onClick={() => {
                    setQuery(sample)
                    handleSearch(undefined, sample)
                  }}
                  className="text-xs bg-secondary/10 hover:bg-secondary/20 text-secondary px-3 py-1.5 rounded-full border border-secondary/20 transition-colors font-medium"
                >
                  {sample}
                </button>
              ))}
            </div>
          </ShadCardContent>
        </ShadCard>

        {loading && (
          <div className="flex flex-col items-center justify-center py-12 space-y-4 animate-pulse">
            <div className="p-4 bg-accent rounded-full">
              <BrainCircuit className="h-12 w-12 text-secondary animate-bounce" />
            </div>
            <p className="text-primary font-bold">Consulting medical database...</p>
          </div>
        )}

        {result && !loading && (
          <ShadCard className="border-none shadow-xl bg-white animate-in fade-in slide-in-from-bottom-4 duration-500 rounded-3xl overflow-hidden border-t-4 border-secondary">
            <ShadCardHeader className="bg-accent/30 pb-4">
              <ShadCardTitle className="text-xl flex items-center gap-2 text-primary font-headline">
                <Info className="h-6 w-6 text-secondary" />
                Info: <span className="text-secondary underline decoration-secondary/30">{searchedMedicine}</span>
              </ShadCardTitle>
            </ShadCardHeader>
            <ShadCardContent className="pt-6 space-y-6">
              <div className="p-4 bg-muted/10 rounded-2xl border border-muted/50">
                <p className="text-lg leading-relaxed text-foreground/90 font-medium italic">
                  "{result}"
                </p>
              </div>
              
              <div className="flex items-start gap-3 p-4 bg-destructive/5 rounded-2xl border border-destructive/10">
                <Info className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
                <p className="text-xs text-destructive-foreground/80 leading-tight">
                  <b>Medical Disclaimer:</b> This information is generated by AI for general educational purposes only. It is NOT a substitute for professional medical advice, diagnosis, or treatment. Always seek the advice of your physician or other qualified health provider with any questions you may have regarding a medical condition or medication.
                </p>
              </div>
            </ShadCardContent>
          </ShadCard>
        )}

        {!result && !loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-5 bg-white rounded-3xl border border-muted shadow-sm flex items-start gap-4">
              <div className="p-3 bg-secondary/10 rounded-2xl text-secondary">
                <Sparkles className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-primary">Concise Answers</h4>
                <p className="text-sm text-muted-foreground">Get 2-3 sentence summaries focusing on purpose and common uses.</p>
              </div>
            </div>
            <div className="p-5 bg-white rounded-3xl border border-muted shadow-sm flex items-start gap-4">
              <div className="p-3 bg-primary/10 rounded-2xl text-primary">
                <BrainCircuit className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-primary">Smart Search</h4>
                <p className="text-sm text-muted-foreground">Works best with generic names or common brand names.</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  )
}
