"use client"

import { useCallback, useRef, useEffect } from "react"
import {
  ReactFlow,
  Background,
  MiniMap,
  useReactFlow,
  BackgroundVariant,
} from "@xyflow/react"
import "@xyflow/react/dist/style.css"
import type { Node, NodeTypes } from "@xyflow/react"
import { useWorkflowStore } from "@/stores/workflow-store"
import { useCanvasStore } from "@/stores/canvas-store"
import RequestInputsNode from "@/components/nodes/RequestInputsNode"
import CropImageNode from "@/components/nodes/CropImageNode"
import GeminiNode from "@/components/nodes/GeminiNode"
import ResponseNode from "@/components/nodes/ResponseNode"
import StickyNoteNode from "@/components/nodes/StickyNoteNode"
import { Minimize2, Map } from "lucide-react"

const nodeTypes: NodeTypes = {
  "request-inputs": RequestInputsNode,
  "crop-image": CropImageNode,
  gemini: GeminiNode,
  response: ResponseNode,
  "sticky-note": StickyNoteNode,
}

const PROTECTED_NODE_TYPES = ["request-inputs", "response"]

function nodeColorByType(type: string): string {
  switch (type) {
    case "request-inputs":
      return "#3b82f6"
    case "crop-image":
      return "#ec4899"
    case "gemini":
      return "#22c55e"
    case "response":
      return "#6366f1"
    default:
      return "#6b7280"
  }
}

const connectionLineStyle = { stroke: "#6366f1" }

const defaultEdgeOptions = {
  animated: true,
  style: { stroke: "#6366f1", strokeWidth: 2 },
}

export default function FlowCanvas() {
  const nodes = useWorkflowStore((s) => s.nodes)
  const edges = useWorkflowStore((s) => s.edges)
  const onNodesChange = useWorkflowStore((s) => s.onNodesChange)
  const onEdgesChange = useWorkflowStore((s) => s.onEdgesChange)
  const onConnect = useWorkflowStore((s) => s.onConnect)
  const pushSnapshot = useWorkflowStore((s) => s.pushSnapshot)
  const loadWorkflow = useWorkflowStore((s) => s.loadWorkflow)

  const miniMapVisible = useCanvasStore((s) => s.miniMapVisible)
  const gridVisible = useCanvasStore((s) => s.gridVisible)
  const toggleMiniMap = useCanvasStore((s) => s.toggleMiniMap)
  const fitView = useCanvasStore((s) => s.fitView)

  const { fitView: rfFitView } = useReactFlow()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (fitView) {
      rfFitView({ duration: 300, padding: 0.2 })
    }
  }, [fitView, rfFitView])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    function handleKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        target.isContentEditable
      )
        return

      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault()
        const selectedNodes = useWorkflowStore
          .getState()
          .nodes.filter((n) => n.selected)
        for (const node of selectedNodes) {
          if (!PROTECTED_NODE_TYPES.includes(node.data.nodeType)) {
            useWorkflowStore.getState().pushSnapshot()
            useWorkflowStore.getState().removeNode(node.id)
          }
        }
        return
      }

      if (e.ctrlKey && e.shiftKey && e.key === "Z") {
        e.preventDefault()
        useWorkflowStore.getState().redo()
        return
      }

      if (e.ctrlKey && e.key === "z") {
        e.preventDefault()
        useWorkflowStore.getState().undo()
        return
      }

      if (e.ctrlKey && e.key === "y") {
        e.preventDefault()
        useWorkflowStore.getState().redo()
        return
      }

      if (e.ctrlKey && e.key === "s") {
        e.preventDefault()
        const workflowId = window.location.pathname.split("/").pop()
        if (!workflowId) return
        const s = useWorkflowStore.getState()
        fetch(`/api/workflows/${workflowId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nodes: s.nodes, edges: s.edges }),
        }).catch(() => {})
        return
      }

      if (e.ctrlKey && e.key === "e") {
        e.preventDefault()
        const s = useWorkflowStore.getState()
        const data = JSON.stringify({ nodes: s.nodes, edges: s.edges }, null, 2)
        const blob = new Blob([data], { type: "application/json" })
        const url = URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = "workflow-export.json"
        a.click()
        URL.revokeObjectURL(url)
        return
      }
    }

    container.addEventListener("keydown", handleKeyDown)
    return () => container.removeEventListener("keydown", handleKeyDown)
  }, [])

  const onNodesDeleteHandler = useCallback(
    (deletedNodes: Node[]) => {
      for (const node of deletedNodes) {
        if (PROTECTED_NODE_TYPES.includes(node.data?.nodeType as string)) {
          return false
        }
      }
      return true
    },
    [],
  )

  const minimapNodeColor = useCallback(
    (node: Node) => nodeColorByType(node.data?.nodeType as string),
    [],
  )

  const handleImport = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = (event) => {
        try {
          const json = JSON.parse(event.target?.result as string)
          if (json.nodes && json.edges) {
            pushSnapshot()
            loadWorkflow(json.nodes as never, json.edges as never)
          }
        } catch {}
      }
      reader.readAsText(file)
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }
    },
    [pushSnapshot, loadWorkflow],
  )

  return (
    <div className="w-full h-full relative" ref={containerRef} tabIndex={-1}>
      <ReactFlow
        nodes={nodes as unknown as Node[]}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={(connection) => {
          pushSnapshot()
          onConnect(connection)
        }}
        nodeTypes={nodeTypes}
        connectionLineStyle={connectionLineStyle}
        defaultEdgeOptions={defaultEdgeOptions}
        onNodesDelete={onNodesDeleteHandler}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.1}
        maxZoom={2}
        deleteKeyCode={null}
        multiSelectionKeyCode="Shift"
        selectionKeyCode={null}
        className="bg-[#fafafa]"
        proOptions={{ hideAttribution: true }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          color="#d1d5db"
          gap={20}
          size={1.5}
          style={{ display: gridVisible ? undefined : "none" }}
        />

        {miniMapVisible && (
          <MiniMap
            nodeColor={minimapNodeColor}
            position="bottom-right"
            style={{
              width: 200,
              height: 130,
              backgroundColor: "#ffffff",
              border: "1px solid #e5e7eb",
              borderRadius: 8,
            }}
            maskColor="rgba(255,255,255,0.6)"
            pannable
            zoomable
          />
        )}
      </ReactFlow>

      {miniMapVisible && (
        <button
          onClick={toggleMiniMap}
          className="absolute z-10 w-5 h-5 rounded bg-white border border-[#e5e7eb] hover:bg-[#f3f4f6] flex items-center justify-center text-[#6b7280] hover:text-[#111827] transition-colors"
          style={{ bottom: 140, right: 28 }}
        >
          <Minimize2 className="w-3 h-3" />
        </button>
      )}

      {!miniMapVisible && (
        <button
          onClick={toggleMiniMap}
          className="absolute bottom-3 z-40 w-8 h-8 rounded-md bg-white border border-[#e5e7eb] flex items-center justify-center text-[#6b7280] hover:text-[#111827] hover:bg-[#f3f4f6] transition-colors"
          style={{ right: 80 }}
        >
          <Map className="w-4 h-4" />
        </button>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        className="hidden"
        onChange={handleImport}
      />
    </div>
  )
}
