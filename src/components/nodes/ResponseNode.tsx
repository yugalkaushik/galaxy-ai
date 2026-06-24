"use client"

import { Handle, Position } from "@xyflow/react"
import { FileOutput, Info, FileText } from "lucide-react"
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
  const nodes = useWorkflowStore((s) => s.nodes)

  const incomingEdges = edges.filter((e) => e.target === id && e.targetHandle === "result")

  const hasOutputs = data.outputs && Object.keys(data.outputs).length > 0

  return (
    <NodeWrapper nodeId={id} selected={selected}>
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[#e5e7eb]">
        <FileOutput className="w-4 h-4 text-[#6366f1]" />
        <span className="text-sm font-semibold text-[#6366f1]">Response</span>
        <Info className="w-3.5 h-3.5 text-[#9ca3af] ml-auto" />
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
              background: "#f59e0b",
              border: "2px solid #f59e0b",
            }}
          />

          <div className="pl-3">
            <span className="text-xs font-medium text-[#111827]">Result</span>
          </div>
        </div>

        {incomingEdges.length > 0 && (
          <div className="flex flex-col gap-1.5">
            {incomingEdges.map((edge) => {
              const sourceNode = nodes.find((n) => n.id === edge.source)
              const outputName =
                edge.sourceHandle ??
                sourceNode?.data.label ??
                edge.source

              return (
                <div key={edge.id} className="pl-3">
                  <div className="flex items-center gap-1 mb-0.5">
                    <FileText className="w-3 h-3 text-[#9ca3af]" />
                    <span className="text-xs text-[#6b7280] truncate">
                      {outputName}
                    </span>
                  </div>
                  {sourceNode?.data.outputs != null &&
                  Object.keys(sourceNode.data.outputs).length > 0 ? (
                    <div className="p-2 bg-[#f9fafb] border-l-2 border-green-500 rounded-r-lg max-h-24 overflow-y-auto">
                      <pre className="text-xs text-[#111827] whitespace-pre-wrap font-mono leading-relaxed">
                        {JSON.stringify(sourceNode.data.outputs, null, 2)}
                      </pre>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center py-3 bg-[#f9fafb] border border-dashed border-[#d1d5db] rounded-lg">
                      <span className="text-xs text-[#9ca3af]">No output yet</span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {incomingEdges.length === 0 && (
          <div className="flex items-center justify-center py-4 bg-[#f9fafb] border border-dashed border-[#d1d5db] rounded-lg">
            <span className="text-xs text-[#9ca3af]">
              Connect an input to see results
            </span>
          </div>
        )}

        {hasOutputs && (
          <div className="mt-1 pt-2 border-t border-[#e5e7eb]">
            <div className="p-3 bg-[#f9fafb] border border-[#e5e7eb] rounded-lg max-h-48 overflow-y-auto">
              <pre className="text-xs text-[#111827] whitespace-pre-wrap font-mono leading-relaxed">
                {JSON.stringify(data.outputs, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </div>
    </NodeWrapper>
  )
}
