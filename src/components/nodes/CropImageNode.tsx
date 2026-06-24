"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { Handle, Position } from "@xyflow/react"
import { Crop, Play, Copy, MoreHorizontal, Upload, Info, Coins } from "lucide-react"
import { v4 as uuidv4 } from "uuid"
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
  key?: "x" | "y" | "width" | "height"
  handleType: "text" | "image"
}

const cropInputs: CropInputDef[] = [
  { handleId: "input-image", label: "Input Image", handleType: "image" },
  { handleId: "x", label: "X Position %", key: "x", handleType: "text" },
  { handleId: "y", label: "Y Position %", key: "y", handleType: "text" },
  { handleId: "width", label: "Width %", key: "width", handleType: "text" },
  { handleId: "height", label: "Height %", key: "height", handleType: "text" },
]

function handleColor(handleType: string): string {
  return handleType === "image" ? "#3b82f6" : "#f59e0b"
}

export default function CropImageNode({ id, data, selected }: Props) {
  const edges = useWorkflowStore((s) => s.edges)
  const nodes = useWorkflowStore((s) => s.nodes)
  const setNodes = useWorkflowStore((s) => s.setNodes)
  const pushSnapshot = useWorkflowStore((s) => s.pushSnapshot)
  const removeNode = useWorkflowStore((s) => s.removeNode)
  const updateCropConfig = useWorkflowStore((s) => s.updateCropConfig)
  const setExecutingNodeId = useWorkflowStore((s) => s.setExecutingNodeId)

  const [showMenu, setShowMenu] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string>("")
  const menuRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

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

  const handleDelete = useCallback(() => {
    removeNode(id)
    setShowMenu(false)
  }, [id, removeNode])

  const handleDuplicate = useCallback(() => {
    const node = nodes.find((n) => n.id === id)
    if (!node) return
    pushSnapshot()
    setNodes([
      ...nodes,
      {
        ...node,
        id: uuidv4(),
        position: { x: node.position.x + 40, y: node.position.y + 40 },
        selected: false,
        data: structuredClone(node.data),
      },
    ])
  }, [id, nodes, setNodes, pushSnapshot])

  const handleRun = useCallback(async () => {
    const workflowId = window.location.pathname.split("/").pop()
    if (!workflowId) return
    setExecutingNodeId(id, true)
    try {
      await fetch("/api/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workflowId, nodeIds: [id] }),
      })
    } catch {
    } finally {
      setExecutingNodeId(id, false)
    }
  }, [id, setExecutingNodeId])

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return
      if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) return

      setUploading(true)
      try {
        const formData = new FormData()
        formData.append("file", file)
        const res = await fetch("/api/upload", { method: "POST", body: formData })
        const result = (await res.json()) as { url?: string; error?: string }
        if (result.url) {
          setUploadedImageUrl(result.url)
        }
      } catch {
      } finally {
        setUploading(false)
        if (fileInputRef.current) fileInputRef.current.value = ""
      }
    },
    [],
  )

  const handleUploadClick = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  const connectedImage = isHandleConnected("input-image")
  const outputUrl = data.outputs?.["output-image"] as string | undefined

  return (
    <NodeWrapper nodeId={id} selected={selected}>
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#e5e7eb]">
        <div className="flex items-center gap-2">
          <Crop className="w-4 h-4 text-[#111827]" />
          <span className="text-sm font-semibold text-[#111827]">Crop Image</span>
          <Info className="w-3.5 h-3.5 text-[#9ca3af]" />
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={handleRun}
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-green-500 hover:bg-green-600 rounded-full transition-colors"
          >
            <Play className="w-3 h-3 fill-white" />
            Run
          </button>
          <button
            onClick={handleDuplicate}
            className="p-1 text-[#6b7280] hover:text-[#111827] transition-colors rounded"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setShowMenu((v) => !v)}
              className="p-1 text-[#6b7280] hover:text-[#111827] transition-colors rounded"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
            {showMenu && (
              <div className="absolute right-0 top-full mt-1 bg-white border border-[#e5e7eb] rounded-lg shadow-lg py-1 z-10 min-w-[110px]">
                <button
                  onClick={handleDelete}
                  className="w-full text-left px-3 py-1.5 text-xs text-red-500 hover:bg-[#f3f4f6] transition-colors"
                >
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2 p-3">
        {cropInputs.map((input) => {
          const connected = isHandleConnected(input.handleId)
          const hColor = handleColor(input.handleType)
          const isImage = input.handleId === "input-image"
          const isNumeric = input.key != null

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

              <div className="pl-3">
                <div className="flex items-center gap-0.5 mb-1">
                  <span className="text-xs font-medium text-[#111827]">
                    {input.label}
                  </span>
                  {isImage && <span className="text-red-500 text-xs">*</span>}
                  <Info className="w-3 h-3 text-[#9ca3af]" />
                </div>

                {isImage ? (
                  <div
                    onClick={() => !connected && handleUploadClick()}
                    className={`
                      flex flex-col items-center justify-center gap-1.5
                      border border-dashed border-[#d1d5db] rounded-lg px-3 py-4
                      transition-colors
                      ${connected ? "opacity-40 cursor-not-allowed" : "cursor-pointer hover:border-[#6366f1]"}
                    `}
                  >
                    {uploadedImageUrl ? (
                      <img
                        src={uploadedImageUrl}
                        alt="Input"
                        className="max-h-20 rounded object-contain"
                      />
                    ) : uploading ? (
                      <>
                        <div className="w-5 h-5 border-2 border-[#6366f1] border-t-transparent rounded-full animate-spin" />
                        <span className="text-xs text-[#9ca3af]">Uploading...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-5 h-5 text-[#9ca3af]" />
                        <span className="text-xs text-[#9ca3af]">Upload or connect</span>
                      </>
                    )}
                  </div>
                ) : isNumeric ? (
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    value={cropConfig[input.key!] ?? 0}
                    onChange={(e) => {
                      const val = e.target.value === "" ? 0 : Number(e.target.value)
                      updateCropConfig(id, {
                        [input.key!]: Math.min(100, Math.max(0, val)),
                      } as Partial<{ x: number; y: number; width: number; height: number }>)
                    }}
                    disabled={connected}
                    className={`
                      w-20 text-xs bg-[#f9fafb] border border-[#e5e7eb] rounded-lg px-2.5 py-1.5
                      text-[#111827] outline-none
                      focus:border-[#6366f1] transition-colors
                      ${connected ? "opacity-40 cursor-not-allowed" : ""}
                    `}
                  />
                ) : null}
              </div>
            </div>
          )
        })}

        <div className="mt-1 pt-2 border-t border-[#e5e7eb]">
          <div className="relative">
            <Handle
              type="source"
              position={Position.Right}
              id="output-image"
              className="!absolute !right-0 !top-1/2 !-translate-y-1/2 !translate-x-1/2"
              style={{
                width: 10,
                height: 10,
                background: "#3b82f6",
                border: "2px solid #3b82f6",
              }}
            />
            <div className="flex items-center justify-between pr-1">
              <span className="text-xs font-medium text-[#111827]">Output Image</span>
            </div>
            <div className="mt-1 pr-4">
              {outputUrl ? (
                <img
                  src={outputUrl}
                  alt="Output"
                  className="max-h-24 rounded object-contain border border-[#e5e7eb]"
                />
              ) : (
                <div className="flex items-center justify-center py-4 bg-[#f9fafb] border border-dashed border-[#d1d5db] rounded-lg">
                  <span className="text-xs text-[#9ca3af]">No output yet</span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end mt-1">
          <span className="inline-flex items-center gap-1 text-xs text-[#9ca3af]">
            <Coins className="w-3 h-3" />
            -0.001M
          </span>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={handleFileChange}
      />
    </NodeWrapper>
  )
}
