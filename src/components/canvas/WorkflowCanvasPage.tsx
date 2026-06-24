"use client"

import { useEffect, useCallback, useRef } from "react"
import { ReactFlowProvider } from "@xyflow/react"
import { useWorkflowStore } from "@/stores/workflow-store"
import { useCanvasStore } from "@/stores/canvas-store"
import { useHistoryStore } from "@/stores/history-store"
import FlowCanvas from "@/components/canvas/FlowCanvas"
import HistoryPanel from "@/components/canvas/HistoryPanel"
import FloatingToolbar from "@/components/canvas/FloatingToolbar"
import NodePicker from "@/components/canvas/NodePicker"
import TopBar from "@/components/canvas/TopBar"
import type { Node, Edge } from "@xyflow/react"
import type { NodeData } from "@/lib/types"

interface WorkflowCanvasPageProps {
  workflowId: string
}

export default function WorkflowCanvasPage({
  workflowId,
}: WorkflowCanvasPageProps) {
  const loadWorkflow = useWorkflowStore((s) => s.loadWorkflow)
  const nodes = useWorkflowStore((s) => s.nodes)
  const edges = useWorkflowStore((s) => s.edges)
  const isSidebarOpen = useCanvasStore((s) => s.isSidebarOpen)
  const fetchRuns = useHistoryStore((s) => s.fetchRuns)
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastSavedRef = useRef<string>("")

  const fetchWorkflow = useCallback(async () => {
    try {
      const res = await fetch(`/api/workflows/${workflowId}`)
      if (!res.ok) return
      const data = (await res.json()) as {
        nodes: Node<NodeData>[]
        edges: Edge[]
      }
      loadWorkflow(data.nodes, data.edges)
    } catch {
    }
  }, [workflowId, loadWorkflow])

  useEffect(() => {
    fetchWorkflow()
  }, [fetchWorkflow])

  useEffect(() => {
    const interval = setInterval(() => {
      fetchRuns(workflowId)
    }, 5000)

    return () => clearInterval(interval)
  }, [workflowId, fetchRuns])

  const saveWorkflow = useCallback(async () => {
    const snapshot = JSON.stringify({ nodes, edges })
    if (snapshot === lastSavedRef.current) return

    lastSavedRef.current = snapshot

    try {
      await fetch(`/api/workflows/${workflowId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nodes, edges }),
      })
    } catch {
    }
  }, [workflowId, nodes, edges])

  useEffect(() => {
    if (nodes.length === 0) return

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current)
    }

    saveTimerRef.current = setTimeout(() => {
      saveWorkflow()
    }, 2000)

    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current)
      }
    }
  }, [nodes, edges, saveWorkflow])

  const handleCloseSidebar = useCallback(() => {
    useCanvasStore.getState().toggleSidebar()
  }, [])

  return (
    <div className="flex h-full">
      <div className="flex-1 relative">
        <TopBar workflowId={workflowId} />
        <ReactFlowProvider>
          <FlowCanvas />
          <FloatingToolbar />
          <NodePicker />
        </ReactFlowProvider>
      </div>
      <HistoryPanel
        workflowId={workflowId}
        isOpen={isSidebarOpen}
        onClose={handleCloseSidebar}
      />
    </div>
  )
}
