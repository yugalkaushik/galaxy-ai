"use client"

import { useCallback } from "react"
import {
  Undo2,
  Redo2,
  Maximize2,
  Save,
  Download,
  Upload,
  Play,
  SquarePlay,
  FlaskConical,
} from "lucide-react"
import * as Tooltip from "@radix-ui/react-tooltip"
import { useWorkflowStore } from "@/stores/workflow-store"
import { useCanvasStore } from "@/stores/canvas-store"
import { sampleNodes, sampleEdges } from "@/lib/sample-workflow"

function ToolbarButton({
  onClick,
  icon,
  label,
  disabled = false,
  green = false,
}: {
  onClick: () => void
  icon: React.ReactNode
  label: string
  disabled?: boolean
  green?: boolean
}) {
  return (
    <Tooltip.Provider delayDuration={300}>
      <Tooltip.Root>
        <Tooltip.Trigger asChild>
          <button
            onClick={onClick}
            disabled={disabled}
            className={`flex items-center justify-center w-9 h-9 rounded-lg text-text-muted hover:text-white hover:bg-[#252530] disabled:opacity-30 disabled:cursor-not-allowed transition-colors ${
              green ? "!text-[#22c55e] hover:!text-[#22c55e]" : ""
            }`}
          >
            {icon}
          </button>
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content
            side="right"
            sideOffset={8}
            className="px-2.5 py-1.5 text-xs bg-[#1a1a20] border border-[#2a2a32] rounded-lg text-white shadow-lg"
          >
            {label}
            <Tooltip.Arrow className="fill-[#2a2a32]" />
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  )
}

export default function FloatingToolbar() {
  const canUndo = useWorkflowStore((s) => s.canUndo)
  const canRedo = useWorkflowStore((s) => s.canRedo)
  const undo = useWorkflowStore((s) => s.undo)
  const redo = useWorkflowStore((s) => s.redo)
  const isWorkflowRunning = useWorkflowStore((s) => s.isWorkflowRunning)
  const nodes = useWorkflowStore((s) => s.nodes)
  const loadWorkflow = useWorkflowStore((s) => s.loadWorkflow)
  const triggerFitView = useCanvasStore((s) => s.triggerFitView)

  const selectedNodeIds = nodes.filter((n) => n.selected).map((n) => n.id)
  const hasSelection = selectedNodeIds.length > 0 && selectedNodeIds.length < nodes.length

  const handleLoadSample = useCallback(() => {
    loadWorkflow(sampleNodes, sampleEdges)
  }, [loadWorkflow])

  const handleSave = useCallback(async () => {
    const workflowId = window.location.pathname.split("/").pop()
    if (!workflowId) return
    const s = useWorkflowStore.getState()
    await fetch(`/api/workflows/${workflowId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nodes: s.nodes, edges: s.edges }),
    }).catch(() => {})
  }, [])

  const handleExport = useCallback(() => {
    const s = useWorkflowStore.getState()
    const data = JSON.stringify({ nodes: s.nodes, edges: s.edges }, null, 2)
    const blob = new Blob([data], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "workflow-export.json"
    a.click()
    URL.revokeObjectURL(url)
  }, [])

  const handleImport = useCallback(() => {
    const input = document.querySelector<HTMLInputElement>(
      'input[type="file"][accept=".json"]',
    )
    input?.click()
  }, [])

  const handleRun = useCallback(async () => {
    const workflowId = window.location.pathname.split("/").pop()
    if (!workflowId) return
    await fetch("/api/execute", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workflowId }),
    }).catch(() => {})
  }, [])

  const handleRunSelected = useCallback(async () => {
    const workflowId = window.location.pathname.split("/").pop()
    if (!workflowId || !hasSelection) return
    await fetch("/api/execute", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workflowId, nodeIds: selectedNodeIds }),
    }).catch(() => {})
  }, [hasSelection, selectedNodeIds])

  return (
    <div className="absolute top-4 left-4 z-40 flex flex-col gap-1 bg-[#131316] border border-[#2a2a32] rounded-xl p-1 shadow-lg">
      <ToolbarButton
        onClick={undo}
        icon={<Undo2 className="w-4 h-4" />}
        label="Undo (Ctrl+Z)"
        disabled={!canUndo}
      />
      <ToolbarButton
        onClick={redo}
        icon={<Redo2 className="w-4 h-4" />}
        label="Redo (Ctrl+Shift+Z)"
        disabled={!canRedo}
      />

      <div className="w-full h-px bg-[#2a2a32] my-0.5" />

      <ToolbarButton
        onClick={() => triggerFitView()}
        icon={<Maximize2 className="w-4 h-4" />}
        label="Fit View"
      />
      <ToolbarButton
        onClick={handleSave}
        icon={<Save className="w-4 h-4" />}
        label="Save (Ctrl+S)"
      />

      <div className="w-full h-px bg-[#2a2a32] my-0.5" />

      <ToolbarButton
        onClick={handleExport}
        icon={<Download className="w-4 h-4" />}
        label="Export (Ctrl+E)"
      />
      <ToolbarButton
        onClick={handleImport}
        icon={<Upload className="w-4 h-4" />}
        label="Import Workflow"
      />
      <ToolbarButton
        onClick={handleLoadSample}
        icon={<FlaskConical className="w-4 h-4" />}
        label="Load Sample Workflow"
      />

      <div className="w-full h-px bg-[#2a2a32] my-0.5" />

      <ToolbarButton
        onClick={handleRun}
        icon={<Play className="w-4 h-4" />}
        label="Run Workflow"
        disabled={isWorkflowRunning}
        green
      />
      {hasSelection && (
        <ToolbarButton
          onClick={handleRunSelected}
          icon={<SquarePlay className="w-4 h-4" />}
          label={`Run Selected (${selectedNodeIds.length})`}
          disabled={isWorkflowRunning}
          green
        />
      )}
    </div>
  )
}
