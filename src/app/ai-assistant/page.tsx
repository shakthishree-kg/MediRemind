"use client"

import { useState } from "react"
import { AppLayout } from "@/components/layout/AppLayout"
import { getDrugInformation } from "@/ai/flows/ai-drug-info-assistant"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { BrainCircuit, Search, Loader2, Info } from "lucide-react"

export default function AIAssistantPage() {
  const [query, setQuery] = useState("")
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<string | null>(null)

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!query) return
    
    setLoading(true)
    setResult(null)
    try {
      const response = await getDrugInformation({ medicineName: query })
      setResult(response.info)
    } catch (error) {
      setResult("Sorry, I couldn't find information about that medicine right now.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-headline font-bold text-primary flex items-center gap-3">
            <BrainCircuit className="h-8 w-8 text-secondary" />
            AI Drug Info Assistant
          </h1>
          <p className="text-muted-foreground mt-2">
            Ask our AI assistant for brief factual information about any medicine.
          </p>
        </div>

        <Card className="border-none shadow-sm overflow-hidden">
          <CardContent className="p-6">
            <form onSubmit={handleSearch} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  placeholder="Enter medicine name (e.g. Ibuprofen, Metformin...)"
                  className="pl-10 h-12 bg-muted/30 border-none focus-visible:ring-primary"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={loading} className="h-12 px-6 bg-primary hover:bg-primary/90">
                {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Query AI"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {result && (
          <Card className="border-none shadow-md bg-white animate-in fade-in slide-in-from-bottom-4 duration-500">
            <CardHeader className="border-b pb-4">
              <CardTitle className="text-lg flex items-center gap-2 text-primary font-headline">
                <Info className="h-5 w-5 text-secondary" />
                Information for: <span className="text-secondary underline">{query}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <p className="text-lg leading-relaxed text-foreground/80 italic">
                "{result}"
              </p>
              <p className="mt-6 text-xs text-muted-foreground border-t pt-4">
                Disclaimer: This information is AI-generated for general reference only. 
                Always consult your doctor or pharmacist for professional medical advice.
              </p>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 opacity-70">
           <div className="p-4 bg-accent rounded-xl border border-secondary/20 flex items-start gap-3">
              <div className="p-2 bg-secondary rounded-lg text-white">
                <Info className="h-4 w-4" />
              </div>
              <p className="text-sm">Try searching for common medications like <b>Metformin</b> or <b>Atorvastatin</b>.</p>
           </div>
           <div className="p-4 bg-accent rounded-xl border border-secondary/20 flex items-start gap-3">
              <div className="p-2 bg-secondary rounded-lg text-white">
                <BrainCircuit className="h-4 w-4" />
              </div>
              <p className="text-sm">Our AI provides concise, 2-3 sentence factual summaries for quick reading.</p>
           </div>
        </div>
      </div>
    </AppLayout>
  )
}