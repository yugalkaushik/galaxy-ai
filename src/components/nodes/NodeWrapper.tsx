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
        bg-[#17171c] border rounded-xl min-w-[320px]
        ${selected ? "border-purple" : "border-[#2a2a35]"}
        ${isExecuting ? "animate-pulse-glow" : ""}
      `}
    >
      {children}
    </div>
  )
}
