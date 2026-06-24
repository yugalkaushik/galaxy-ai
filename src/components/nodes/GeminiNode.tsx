"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { Handle, Position } from "@xyflow/react"
import {
  Sparkles,
  ChevronDown,
  ChevronRight,
  MoreHorizontal,
} from "lucide-react"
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
  handleType: string
  configKey?: keyof GeminiConfig
  placeholder?: string
  rows?: number
  multiConnect?: boolean
}

const geminiInputs: GeminiInputDef[] = [
  {
    handleId: "prompt",
    label: "Prompt",
    handleType: "text",
    configKey: "prompt",
    placeholder: "Enter prompt...",
    rows: 2,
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
    multiConnect: true,
  },
  {
    handleId: "video",
    label: "Video",
    handleType: "text",
  },
  {
    handleId: "audio",
    label: "Audio",
    handleType: "text",
  },
  {
    handleId: "file",
    label: "File",
    handleType: "text",
  },
]

function handleColor(handleType: string): string {
  return handleType === "image" ? "#ec4899" : "#8b5cf6"
}

export default function GeminiNode({ id, data, selected }: Props) {
  const edges = useWorkflowStore((s) => s.edges)
  const removeNode = useWorkflowStore((s) => s.removeNode)
  const updateGeminiConfig = useWorkflowStore((s) => s.updateGeminiConfig)
  const updateNodeData = useWorkflowStore((s) => s.updateNodeData)

  const [showMenu, setShowMenu] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const geminiConfig = data.geminiConfig ?? {
    model: "gemini-1.5-flash",
    prompt: "",
    systemPrompt: "",
    temperature: 0.7,
    maxTokens: 4096,
  }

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

  function handleModelChange(model: string) {
    updateGeminiConfig(id, { model })
  }

  const currentModelLabel =
    AVAILABLE_MODELS.find((m) => m.value === geminiConfig.model)?.label ??
    geminiConfig.model

  return (
    <NodeWrapper nodeId={id} selected={selected}>
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#2a2a35]">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-purple" />
          <select
            value={geminiConfig.model}
            onChange={(e) => handleModelChange(e.target.value)}
            className="text-sm font-medium text-white bg-transparent outline-none cursor-pointer appearance-none pr-5"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 24 24' fill='none' stroke='%239ca3af' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`,
              backgroundRepeat: "no-repeat",
              backgroundPosition: "right center",
            }}
            title={currentModelLabel}
          >
            {AVAILABLE_MODELS.map((m) => (
              <option key={m.value} value={m.value} className="bg-[#1a1a1f] text-white">
                {m.label}
              </option>
            ))}
          </select>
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
        {geminiInputs.map((input) => {
          const connected = isHandleConnected(input.handleId)
          const hColor = handleColor(input.handleType)

          return (
            <div key={input.handleId} className="relative">
              <Handle
                type="target"
                position={Position.Left}
                id={input.handleId}
                isConnectable={input.multiConnect ? true : undefined}
                className="!absolute !left-0 !top-1/2 !-translate-y-1/2 !-translate-x-1/2"
                style={{
                  width: 10,
                  height: 10,
                  background: hColor,
                  border: `2px solid ${hColor}`,
                }}
              />

              <div className="pl-3">
                <span className="text-xs text-text-secondary block mb-1">
                  {input.label}
                  {input.multiConnect && (
                    <span className="text-text-muted ml-1">(multi)</span>
                  )}
                </span>

                {input.configKey != null && (() => {
                  const key = input.configKey
                  return (
                  <textarea
                    value={String(geminiConfig[key] ?? "")}
                    onChange={(e) =>
                      updateGeminiConfig(id, { [key]: e.target.value } as Partial<GeminiConfig>)
                    }
                    disabled={connected}
                    placeholder={input.placeholder}
                    rows={input.rows ?? 2}
                    className={`
                      w-full text-xs bg-[#1a1a20] border border-[#2a2a35] rounded-lg px-2.5 py-2
                      text-white placeholder:text-text-muted outline-none resize-none
                      focus:border-purple transition-colors
                      ${connected ? "opacity-40 cursor-not-allowed" : ""}
                    `}
                  />
                  )
                })()}
                {input.configKey == null && connected && (
                  <span className="text-xs text-text-muted italic">connected</span>
                )}
              </div>
            </div>
          )
        })}

        <button
          onClick={() => setSettingsOpen((v) => !v)}
          className="flex items-center gap-1 text-xs text-text-secondary hover:text-text-primary transition-colors px-1 py-0.5 mt-1"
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
              <span className="text-xs text-text-secondary">Temperature</span>
              <input
                type="number"
                min={0}
                max={2}
                step={0.1}
                value={geminiConfig.temperature}
                onChange={(e) => {
                  const val = e.target.value === "" ? 0 : Number(e.target.value)
                  updateGeminiConfig(id, {
                    temperature: Math.min(2, Math.max(0, val)),
                  })
                }}
                className="w-16 text-xs bg-[#1a1a20] border border-[#2a2a35] rounded-md px-2 py-1 text-white outline-none text-right focus:border-purple transition-colors"
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-text-secondary">Max Tokens</span>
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
                className="w-16 text-xs bg-[#1a1a20] border border-[#2a2a35] rounded-md px-2 py-1 text-white outline-none text-right focus:border-purple transition-colors"
              />
            </div>
          </div>
        )}

        <div className="relative mt-1 pt-2 border-t border-[#2a2a35]">
          <div className="flex items-center justify-end gap-2 pr-1">
            <span className="text-xs text-text-secondary">Response</span>
            <Handle
              type="source"
              position={Position.Right}
              id="response"
              className="!absolute !right-0 !top-1/2 !-translate-y-1/2 !translate-x-1/2"
              style={{
                width: 10,
                height: 10,
                background: "#8b5cf6",
                border: "2px solid #8b5cf6",
              }}
            />
          </div>
        </div>

        {data.outputs?.response != null && (
          <div className="mt-2 p-3 bg-[#0a0a0b] border border-[#2a2a35] rounded-lg max-h-32 overflow-y-auto">
            <pre className="text-xs text-text-secondary whitespace-pre-wrap font-mono leading-relaxed">
              {String(data.outputs.response)}
            </pre>
          </div>
        )}
      </div>
    </NodeWrapper>
  )
}
