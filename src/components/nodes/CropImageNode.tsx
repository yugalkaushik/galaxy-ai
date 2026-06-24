"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { Handle, Position } from "@xyflow/react"
import { Crop, MoreHorizontal } from "lucide-react"
import type { NodeData } from "@/lib/types"
import { useWorkflowStore } from "@/stores/workflow-store"
import NodeWrapper from "./NodeWrapper"

interface Props {
  id: string
  data: NodeData
  selected?: boolean
}

interface CropInputDef {
  handleId: string
  label: string
  key?: keyof typeof defaultCropConfig
  handleType: string
}

const defaultCropConfig = { x: 0, y: 0, width: 100, height: 100 }

const cropInputs: CropInputDef[] = [
  { handleId: "input-image", label: "Input Image", handleType: "image" },
  { handleId: "x", label: "X Position %", key: "x", handleType: "text" },
  { handleId: "y", label: "Y Position %", key: "y", handleType: "text" },
  { handleId: "width", label: "Width %", key: "width", handleType: "text" },
  { handleId: "height", label: "Height %", key: "height", handleType: "text" },
]

function handleColor(handleType: string): string {
  return handleType === "image" ? "#ec4899" : "#8b5cf6"
}

function isNumberInput(handleId: string): boolean {
  return handleId !== "input-image"
}

export default function CropImageNode({ id, data, selected }: Props) {
  const edges = useWorkflowStore((s) => s.edges)
  const removeNode = useWorkflowStore((s) => s.removeNode)
  const updateCropConfig = useWorkflowStore((s) => s.updateCropConfig)
  const [showMenu, setShowMenu] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const cropConfig = data.cropConfig ?? { x: 0, y: 0, width: 100, height: 100 }

  const isHandleConnected = useCallback(
    (handleId: string): boolean =>
      edges.some((e) => e.target === id && e.targetHandle === handleId),
    [edges, id],
  )

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMenu(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  function handleDelete() {
    removeNode(id)
    setShowMenu(false)
  }

  return (
    <NodeWrapper nodeId={id} selected={selected}>
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#2a2a35]">
        <div className="flex items-center gap-2">
          <Crop className="w-4 h-4 text-rose-500" />
          <span className="text-sm font-medium text-white">Crop Image</span>
        </div>

        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setShowMenu((v) => !v)}
            className="text-text-muted hover:text-text-primary transition-colors"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          {showMenu && (
            <div className="absolute right-0 top-full mt-1 bg-[#1a1a1f] border border-[#2a2a32] rounded-lg shadow-lg py-1 z-10 min-w-[100px]">
              <button
                onClick={handleDelete}
                className="w-full text-left px-3 py-1.5 text-xs text-red hover:bg-surface-active transition-colors"
              >
                Delete Node
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2 p-3">
        {cropInputs.map((input) => {
          const connected = isHandleConnected(input.handleId)
          const hColor = handleColor(input.handleType)
          const numeric = isNumberInput(input.handleId)

          return (
            <div key={input.handleId} className="relative">
              <Handle
                type="target"
                position={Position.Left}
                id={input.handleId}
                className="!absolute !left-0 !top-1/2 !-translate-y-1/2 !-translate-x-1/2"
                style={{
                  width: 10,
                  height: 10,
                  background: hColor,
                  border: `2px solid ${hColor}`,
                }}
              />

              {numeric && input.key != null ? (
                (() => {
                  const cfgKey = input.key
                  return (
                <div className="flex items-center justify-between gap-3 pl-3">
                  <span className="text-xs text-text-secondary whitespace-nowrap">
                    {input.label}
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={cropConfig[cfgKey] ?? 0}
                    onChange={(e) => {
                      const val = e.target.value === "" ? 0 : Number(e.target.value)
                      updateCropConfig(id, { [cfgKey]: Math.min(100, Math.max(0, val)) } as Partial<typeof defaultCropConfig>)
                    }}
                    disabled={connected}
                    className={`
                      w-16 text-xs bg-[#1a1a20] border border-[#2a2a35] rounded-md px-2 py-1
                      text-white outline-none text-right
                      focus:border-purple transition-colors
                      ${connected ? "opacity-40 cursor-not-allowed" : ""}
                    `}
                  />
                </div>
                  )
                })()
              ) : (
                <div className="flex items-center gap-3 pl-3">
                  <span className="text-xs text-text-secondary">{input.label}</span>
                  {connected && (
                    <span className="text-xs text-text-muted italic">connected</span>
                  )}
                </div>
              )}
            </div>
          )
        })}

        <div className="relative mt-1 pt-2 border-t border-[#2a2a35]">
          <div className="flex items-center justify-end gap-2 pr-1">
            <span className="text-xs text-text-secondary">Output Image</span>
            <Handle
              type="source"
              position={Position.Right}
              id="output-image"
              className="!absolute !right-0 !top-1/2 !-translate-y-1/2 !translate-x-1/2"
              style={{
                width: 10,
                height: 10,
                background: "#ec4899",
                border: "2px solid #ec4899",
              }}
            />
          </div>
        </div>
      </div>
    </NodeWrapper>
  )
}
