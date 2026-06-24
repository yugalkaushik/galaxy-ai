"use client"

import { useEffect, useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { useCanvasStore } from "@/stores/canvas-store"
import {
  ArrowLeft,
  Calculator,
  Wallet,
  Play,
  Clock,
} from "lucide-react"

interface TopBarProps {
  workflowId: string
}

export default function TopBar({ workflowId }: TopBarProps) {
  const router = useRouter()
  const [name, setName] = useState("Untitled")
  const toggleSidebar = useCanvasStore((s) => s.toggleSidebar)

  useEffect(() => {
    let cancelled = false
    fetch(`/api/workflows/${workflowId}`)
      .then((res) => {
        if (!res.ok) throw new Error("not found")
        return res.json()
      })
      .then((data: { name?: string }) => {
        if (!cancelled && data.name) setName(data.name)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [workflowId])

  const handleRun = useCallback(async () => {
    await fetch("/api/execute", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workflowId }),
    }).catch(() => {})
  }, [workflowId])

  return (
    <div className="absolute top-4 left-4 right-4 z-40 flex items-center justify-between pointer-events-none">
      <div className="flex items-center gap-2 pointer-events-auto ml-14">
        <div className="bg-white border border-[#e5e7eb] rounded-xl shadow-sm flex items-center p-1">
          <button
            onClick={() => router.push("/dashboard")}
            className="w-8 h-8 rounded-xl bg-white border border-[#e5e7eb] flex items-center justify-center hover:bg-[#e5e7eb] transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4 text-[#111827]" />
          </button>
          <span className="text-sm text-[#111827] px-3">{name}</span>
        </div>
      </div>

      <div className="flex items-center gap-2 pointer-events-auto">
        <div className="bg-white border border-[#e5e7eb] rounded-xl h-8 px-3.5 shadow-sm flex items-center gap-1.5">
          <Calculator className="w-3.5 h-3.5 text-[#6b7280]" />
          <span className="text-xs text-[#6b7280]">Est</span>
          <span className="text-xs text-[#111827] font-medium">1.72 M</span>
        </div>

        <div className="bg-white border border-[#e5e7eb] rounded-xl h-8 px-3.5 shadow-sm flex items-center gap-1.5">
          <Wallet className="w-3.5 h-3.5 text-[#6b7280]" />
          <span className="text-xs text-[#6b7280]">Bal</span>
          <span className="text-xs text-[#111827] font-medium">0.00</span>
        </div>

        <button
          onClick={handleRun}
          className="w-8 h-8 rounded-xl bg-[#6366f1] hover:bg-[#4f46e5] text-white shadow-sm flex items-center justify-center transition-colors"
        >
          <Play className="w-4 h-4 fill-white" />
        </button>

        <button
          onClick={toggleSidebar}
          className="w-8 h-8 rounded-xl bg-white border border-[#e5e7eb] shadow-sm flex items-center justify-center hover:bg-[#f3f4f6] transition-colors"
        >
          <Clock className="w-4 h-4 text-[#111827]" />
        </button>
      </div>
    </div>
  )
}
