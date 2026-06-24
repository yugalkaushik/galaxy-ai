"use client"

import { type ReactNode } from "react"
import { useWorkflowStore } from "@/stores/workflow-store"

interface NodeWrapperProps {
  nodeId: string
  selected: boolean | undefined
  children: ReactNode
}

export default function NodeWrapper({ nodeId, selected, children }: NodeWrapperProps) {
  const executingNodeIds = useWorkflowStore((s) => s.executingNodeIds)
  const isExecuting = executingNodeIds.has(nodeId)

  return (
    <div
      className={`
        bg-white rounded-xl border border-[#e5e7eb] shadow-sm min-w-[280px] max-w-[320px]
        ${selected ? "ring-2 ring-[#6366f1] ring-offset-1" : ""}
        ${isExecuting ? "animate-pulse-glow" : ""}
      `}
    >
      {children}
    </div>
  )
}
