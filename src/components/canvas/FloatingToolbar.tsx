"use client"

import { useCallback, useState, useEffect } from "react"
import {
  Plus,
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Grid3X3,
  Hand,
  ChevronLeft,
  ChevronRight,
  Command,
  StickyNote,
  Play,
} from "lucide-react"
import * as Tooltip from "@radix-ui/react-tooltip"
import { useReactFlow } from "@xyflow/react"
import { useWorkflowStore } from "@/stores/workflow-store"
import { useCanvasStore } from "@/stores/canvas-store"

function ToolbarIconButton({
  onClick,
  icon,
  label,
  disabled = false,
}: {
  onClick: () => void
  icon: React.ReactNode
  label: string
  disabled?: boolean
}) {
  return (
    <Tooltip.Provider delayDuration={300}>
      <Tooltip.Root>
        <Tooltip.Trigger asChild>
          <button
            onClick={onClick}
            disabled={disabled}
            className="flex items-center justify-center w-8 h-8 rounded-md text-[#111827] hover:bg-[#f3f4f6] disabled:opacity-30 disabled:cursor-not-allowed transition-colors shrink-0"
          >
            {icon}
          </button>
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content
            side="top"
            sideOffset={6}
            className="px-2.5 py-1.5 text-xs bg-[#1a1a2e] text-white rounded-lg shadow-lg"
          >
            {label}
            <Tooltip.Arrow className="fill-[#1a1a2e]" />
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  )
}

function Divider() {
  return <div className="w-px h-5 bg-[#e5e7eb] shrink-0" />
}

export default function FloatingToolbar() {
  const canUndo = useWorkflowStore((s) => s.canUndo)
  const canRedo = useWorkflowStore((s) => s.canRedo)
  const undo = useWorkflowStore((s) => s.undo)
  const redo = useWorkflowStore((s) => s.redo)
  const toggleNodePicker = useCanvasStore((s) => s.toggleNodePicker)
  const expanded = useCanvasStore((s) => s.bottomToolbarExpanded)
  const toggleBottomToolbar = useCanvasStore((s) => s.toggleBottomToolbar)
  const triggerFitView = useCanvasStore((s) => s.triggerFitView)
  const gridVisible = useCanvasStore((s) => s.gridVisible)
  const toggleGrid = useCanvasStore((s) => s.toggleGrid)
  const addNode = useWorkflowStore((s) => s.addNode)
  const nodes = useWorkflowStore((s) => s.nodes)

  const { zoomIn, zoomOut, getZoom, screenToFlowPosition } = useReactFlow()
  const [zoomPercent, setZoomPercent] = useState(100)

  const selectedNonProtectedNodes = nodes.filter(
    (n) =>
      n.selected &&
      n.data.nodeType !== "request-inputs" &&
      n.data.nodeType !== "response",
  )
  const canRunSelected = selectedNonProtectedNodes.length >= 1

  const handleRunSelected = useCallback(async () => {
    const workflowId = window.location.pathname.split("/").pop()
    if (!workflowId || !canRunSelected) return

    const nodeIds = selectedNonProtectedNodes.map((n) => n.id)
    await fetch("/api/execute", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workflowId, nodeIds }),
    }).catch(() => {})
  }, [selectedNonProtectedNodes, canRunSelected])

  useEffect(() => {
    const interval = setInterval(() => {
      setZoomPercent(Math.round(getZoom() * 100))
    }, 200)
    return () => clearInterval(interval)
  }, [getZoom])

  const handleAddStickyNote = useCallback(() => {
    const { x, y } = screenToFlowPosition({
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
    })
    addNode("sticky-note", { x, y })
  }, [addNode, screenToFlowPosition])

  return (
    <>
      <div className="absolute bottom-3 z-40 flex items-center h-10 bg-white border border-[#e5e7eb] rounded-xl px-3" style={{ left: "24px" }}>
        <ToolbarIconButton
          onClick={toggleBottomToolbar}
          icon={
            expanded ? (
              <ChevronLeft className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )
          }
          label={expanded ? "Collapse toolbar" : "Expand toolbar"}
        />

        {expanded && (
          <>
            <Divider />

            <ToolbarIconButton
              onClick={undo}
              icon={<Undo2 className="w-4 h-4" />}
              label="Undo (Ctrl+Z)"
              disabled={!canUndo}
            />
            <ToolbarIconButton
              onClick={redo}
              icon={<Redo2 className="w-4 h-4" />}
              label="Redo (Ctrl+Shift+Z)"
              disabled={!canRedo}
            />

            <Divider />

            <ToolbarIconButton
              onClick={() => window.alert("Shortcuts:\nCtrl+Z - Undo\nCtrl+Shift+Z / Ctrl+Y - Redo\nCtrl+S - Save\nCtrl+E - Export\nDelete/Backspace - Delete selected node\nShift+Click - Multi-select")}
              icon={<Command className="w-4 h-4" />}
              label="Keyboard shortcuts"
            />

            <Divider />

            <ToolbarIconButton
              onClick={() => zoomOut({ duration: 200 })}
              icon={<ZoomOut className="w-4 h-4" />}
              label="Zoom out"
            />
            <span className="text-xs font-medium text-[#6b7280] w-10 text-center select-none tabular-nums">
              {zoomPercent}%
            </span>
            <ToolbarIconButton
              onClick={() => zoomIn({ duration: 200 })}
              icon={<ZoomIn className="w-4 h-4" />}
              label="Zoom in"
            />

            <Divider />

            <ToolbarIconButton
              onClick={triggerFitView}
              icon={<Maximize2 className="w-4 h-4" />}
              label="Fit to screen"
            />
            <ToolbarIconButton
              onClick={toggleGrid}
              icon={<Grid3X3 className={`w-4 h-4 ${gridVisible ? "text-[#6366f1]" : ""}`} />}
              label="Toggle grid"
            />

            <Divider />

            <ToolbarIconButton
              onClick={() => {}}
              icon={<Hand className="w-4 h-4" />}
              label="Pan mode"
            />
          </>
        )}
      </div>

      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1 h-10 bg-white border border-[#e5e7eb] rounded-xl px-2">
        {canRunSelected && (
          <button
            onClick={handleRunSelected}
            className="flex items-center justify-center w-8 h-8 rounded-md text-[#22c55e] hover:text-white hover:bg-[#22c55e] transition-colors"
            title={`Run ${selectedNonProtectedNodes.length} selected node(s)`}
          >
            <Play className="w-4 h-4 fill-current" />
          </button>
        )}
        <button
          onClick={handleAddStickyNote}
          className="flex items-center justify-center w-8 h-8 rounded-md text-[#6b7280] hover:text-[#111827] hover:bg-[#f3f4f6] transition-colors"
        >
          <StickyNote className="w-4 h-4" />
        </button>
        <button
          onClick={toggleNodePicker}
          className="flex items-center justify-center w-9 h-10 rounded-md text-[#6b7280] hover:text-[#6366f1] hover:bg-[#f3f4f6] transition-colors"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>
    </>
  )
}
