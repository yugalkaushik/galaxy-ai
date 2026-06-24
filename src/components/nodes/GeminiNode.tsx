"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { Handle, Position } from "@xyflow/react"
import {
  Sparkles,
  ChevronDown,
  ChevronRight,
  Play,
  Copy,
  MoreHorizontal,
  Upload,
  Info,
  Coins,
} from "lucide-react"
import { v4 as uuidv4 } from "uuid"
import type { NodeData, GeminiConfig } from "@/lib/types"
import { useWorkflowStore } from "@/stores/workflow-store"
import NodeWrapper from "./NodeWrapper"

interface Props {
  id: string
  data: NodeData
  selected?: boolean
}

const AVAILABLE_MODELS = [
  { value: "gemini-1.5-flash", label: "Gemini 1.5 Flash" },
  { value: "gemini-1.5-pro", label: "Gemini 1.5 Pro" },
  { value: "gemini-2.0-flash", label: "Gemini 2.0 Flash" },
  { value: "gemini-2.5-flash", label: "Gemini 2.5 Flash" },
  { value: "gemini-2.5-pro", label: "Gemini 2.5 Pro" },
]

interface GeminiInputDef {
  handleId: string
  label: string
  handleType: "text" | "image"
  configKey?: "prompt" | "systemPrompt"
  placeholder?: string
  rows?: number
  isUpload?: boolean
  isDisabled?: boolean
  required?: boolean
}

const geminiInputs: GeminiInputDef[] = [
  {
    handleId: "prompt",
    label: "Prompt",
    handleType: "text",
    configKey: "prompt",
    placeholder: "Enter your prompt...",
    rows: 2,
    required: true,
  },
  {
    handleId: "system-prompt",
    label: "System Prompt",
    handleType: "text",
    configKey: "systemPrompt",
    placeholder: "Enter system prompt...",
    rows: 2,
  },
  {
    handleId: "image-vision",
    label: "Image (Vision)",
    handleType: "image",
    isUpload: true,
  },
  {
    handleId: "video",
    label: "Video",
    handleType: "text",
    isDisabled: true,
  },
  {
    handleId: "audio",
    label: "Audio",
    handleType: "text",
    isDisabled: true,
  },
  {
    handleId: "file",
    label: "File",
    handleType: "text",
    isDisabled: true,
  },
]

function handleColor(handleType: string): string {
  return handleType === "image" ? "#3b82f6" : "#f59e0b"
}

export default function GeminiNode({ id, data, selected }: Props) {
  const edges = useWorkflowStore((s) => s.edges)
  const nodes = useWorkflowStore((s) => s.nodes)
  const setNodes = useWorkflowStore((s) => s.setNodes)
  const pushSnapshot = useWorkflowStore((s) => s.pushSnapshot)
  const removeNode = useWorkflowStore((s) => s.removeNode)
  const updateGeminiConfig = useWorkflowStore((s) => s.updateGeminiConfig)
  const setExecutingNodeId = useWorkflowStore((s) => s.setExecutingNodeId)

  const [showMenu, setShowMenu] = useState(false)
  const [showModelMenu, setShowModelMenu] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string>("")
  const menuRef = useRef<HTMLDivElement>(null)
  const modelMenuRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const geminiConfig = data.geminiConfig ?? {
    model: "gemini-2.5-pro",
    prompt: "",
    systemPrompt: "",
    temperature: 0.7,
    maxTokens: 4096,
  }

  const currentModelLabel =
    AVAILABLE_MODELS.find((m) => m.value === geminiConfig.model)?.label ??
    geminiConfig.model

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
      if (modelMenuRef.current && !modelMenuRef.current.contains(e.target as Node)) {
        setShowModelMenu(false)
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

  const handleModelSelect = useCallback(
    (model: string) => {
      updateGeminiConfig(id, { model })
      setShowModelMenu(false)
    },
    [id, updateGeminiConfig],
  )

  const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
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
  }, [])

  const handleUploadClick = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  const responseOutput = data.outputs?.response as string | undefined

  return (
    <NodeWrapper nodeId={id} selected={selected}>
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#e5e7eb]">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#6366f1]" />
          <div className="relative" ref={modelMenuRef}>
            <button
              onClick={() => setShowModelMenu((v) => !v)}
              className="flex items-center gap-1 text-sm font-semibold text-[#111827] hover:text-[#6366f1] transition-colors"
            >
              {currentModelLabel}
              <ChevronDown className="w-3.5 h-3.5 text-[#9ca3af]" />
            </button>
            {showModelMenu && (
              <div className="absolute left-0 top-full mt-1 bg-white border border-[#e5e7eb] rounded-lg shadow-lg py-1 z-10 min-w-[200px]">
                {AVAILABLE_MODELS.map((m) => (
                  <button
                    key={m.value}
                    onClick={() => handleModelSelect(m.value)}
                    className={`w-full text-left px-3 py-1.5 text-xs transition-colors ${
                      m.value === geminiConfig.model
                        ? "text-[#6366f1] bg-[#f3f4f6] font-medium"
                        : "text-[#6b7280] hover:text-[#111827] hover:bg-[#f3f4f6]"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            )}
          </div>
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
        {geminiInputs.map((input) => {
          const connected = isHandleConnected(input.handleId)
          const hColor = handleColor(input.handleType)
          const isTextarea = input.configKey != null
          const cfgKey = input.configKey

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
                  {input.required && <span className="text-red-500 text-xs">*</span>}
                  <Info className="w-3 h-3 text-[#9ca3af]" />
                </div>

                {isTextarea && cfgKey ? (
                  <textarea
                    value={String(geminiConfig[cfgKey] ?? "")}
                    onChange={(e) =>
                      updateGeminiConfig(id, { [cfgKey]: e.target.value } as Partial<GeminiConfig>)
                    }
                    disabled={connected}
                    placeholder={input.placeholder}
                    rows={input.rows ?? 2}
                    className={`
                      w-full text-xs bg-[#f9fafb] border border-[#e5e7eb] rounded-lg px-2.5 py-2
                      text-[#111827] placeholder:text-[#9ca3af] outline-none resize-none
                      focus:border-[#6366f1] transition-colors
                      ${connected ? "opacity-40 cursor-not-allowed" : ""}
                    `}
                  />
                ) : input.isUpload ? (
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
                        alt="Vision"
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
                        <span className="text-xs text-[#9ca3af]">Upload or connect image</span>
                      </>
                    )}
                  </div>
                ) : input.isDisabled ? (
                  <input
                    type="text"
                    disabled
                    placeholder="Connect node..."
                    className="w-full text-xs bg-[#f9fafb] border border-[#e5e7eb] rounded-lg px-2.5 py-1.5 text-[#111827] placeholder:text-[#9ca3af] outline-none opacity-40 cursor-not-allowed"
                  />
                ) : null}
              </div>
            </div>
          )
        })}

        <button
          onClick={() => setSettingsOpen((v) => !v)}
          className="flex items-center gap-1 text-xs text-[#6b7280] hover:text-[#111827] transition-colors px-1 py-0.5 mt-1"
        >
          {settingsOpen ? (
            <ChevronDown className="w-3.5 h-3.5" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5" />
          )}
          Settings
        </button>

        {settingsOpen && (
          <div className="flex flex-col gap-2 pl-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#6b7280]">Temperature</span>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.1}
                  value={geminiConfig.temperature}
                  onChange={(e) => {
                    updateGeminiConfig(id, { temperature: Number(e.target.value) })
                  }}
                  className="w-16 h-1 accent-[#6366f1]"
                />
                <span className="text-xs text-[#111827] w-6 text-right">
                  {geminiConfig.temperature}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#6b7280]">Max Tokens</span>
              <input
                type="number"
                min={1}
                max={65536}
                step={1}
                value={geminiConfig.maxTokens}
                onChange={(e) => {
                  const val = e.target.value === "" ? 1 : Number(e.target.value)
                  updateGeminiConfig(id, {
                    maxTokens: Math.min(65536, Math.max(1, val)),
                  })
                }}
                className="w-20 text-xs bg-[#f9fafb] border border-[#e5e7eb] rounded-lg px-2 py-1 text-[#111827] outline-none text-right focus:border-[#6366f1] transition-colors"
              />
            </div>
          </div>
        )}

        <div className="relative mt-1 pt-2 border-t border-[#e5e7eb]">
          <Handle
            type="source"
            position={Position.Right}
            id="response"
            className="!absolute !right-0 !top-1/2 !-translate-y-1/2 !translate-x-1/2"
            style={{
              width: 10,
              height: 10,
              background: "#f59e0b",
              border: "2px solid #f59e0b",
            }}
          />
          <div className="pr-1">
            <span className="text-xs font-medium text-[#111827]">Response</span>
          </div>

          <div className="mt-1 pr-4">
            {responseOutput ? (
              <div className="p-3 bg-[#f9fafb] border-l-2 border-green-500 rounded-r-lg overflow-y-auto max-h-32">
                <pre className="text-xs text-[#111827] whitespace-pre-wrap font-mono leading-relaxed">
                  {responseOutput}
                </pre>
              </div>
            ) : (
              <div className="flex items-center justify-center py-4 bg-[#f9fafb] border border-dashed border-[#d1d5db] rounded-lg">
                <span className="text-xs text-[#9ca3af]">No output yet</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end mt-1">
          <span className="inline-flex items-center gap-1 text-xs text-[#9ca3af]">
            <Coins className="w-3 h-3" />
            -0.002M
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
