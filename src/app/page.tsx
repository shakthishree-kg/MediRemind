"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { storage } from "@/lib/storage"

export default function Home() {
  const router = useRouter()

  useEffect(() => {
    const user = storage.getUser()
    if (user) {
      router.push("/dashboard")
    } else {
      router.push("/login")
    }
  }, [router])

  return null
}