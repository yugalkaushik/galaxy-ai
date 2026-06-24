"use client"

import { Handle, Position } from "@xyflow/react"
import { FileOutput } from "lucide-react"
import type { NodeData } from "@/lib/types"
import { useWorkflowStore } from "@/stores/workflow-store"
import NodeWrapper from "./NodeWrapper"

interface Props {
  id: string
  data: NodeData
  selected?: boolean
}

export default function ResponseNode({ id, data, selected }: Props) {
  const edges = useWorkflowStore((s) => s.edges)

  const isConnected = edges.some(
    (e) => e.target === id && e.targetHandle === "result",
  )

  return (
    <NodeWrapper nodeId={id} selected={selected}>
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[#2a2a35]">
        <FileOutput className="w-4 h-4 text-green" />
        <span className="text-sm font-medium text-white">Response</span>
      </div>

      <div className="flex flex-col gap-2 p-3">
        <div className="relative">
          <Handle
            type="target"
            position={Position.Left}
            id="result"
            className="!absolute !left-0 !top-1/2 !-translate-y-1/2 !-translate-x-1/2"
            style={{
              width: 10,
              height: 10,
              background: "#8b5cf6",
              border: "2px solid #8b5cf6",
            }}
          />

          <div className="pl-3">
            <span className="text-xs text-text-secondary">Result</span>
          </div>
        </div>

        {isConnected && data.outputs?.result != null && (
          <div className="mt-2 p-3 bg-[#0a0a0b] border border-[#2a2a35] rounded-lg max-h-48 overflow-y-auto">
            <pre className="text-xs text-text-secondary whitespace-pre-wrap font-mono leading-relaxed">
              {String(data.outputs.result)}
            </pre>
          </div>
        )}

        {!isConnected && (
          <div className="mt-2 p-4 border border-dashed border-[#2a2a35] rounded-lg flex items-center justify-center">
            <span className="text-xs text-text-muted">
              Connect an input to see the response
            </span>
          </div>
        )}
      </div>
    </NodeWrapper>
  )
}
