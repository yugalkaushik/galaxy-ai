"use client"

import { useState, useCallback, useRef, useEffect } from "react"
import { Search, Crop, Sparkles } from "lucide-react"
import type { NodeType } from "@/lib/types"
import { useWorkflowStore } from "@/stores/workflow-store"
import { useCanvasStore } from "@/stores/canvas-store"
import { useReactFlow } from "@xyflow/react"

interface NodeCardDef {
  type: NodeType
  name: string
  description: string
  category: "image" | "video" | "audio" | "other"
  icon: React.ReactNode
}

const NODE_CARDS: NodeCardDef[] = [
  {
    type: "crop-image",
    name: "Crop Image",
    description: "Crop images with position and dimension controls",
    category: "image",
    icon: <Crop className="w-4 h-4" />,
  },
  {
    type: "gemini",
    name: "Gemini 3.1 Pro",
    description: "AI-powered text generation with vision",
    category: "other",
    icon: <Sparkles className="w-4 h-4" />,
  },
]

const CATEGORIES = [
  { key: "recent", label: "Recent" },
  { key: "image", label: "Image" },
  { key: "video", label: "Video" },
  { key: "audio", label: "Audio" },
  { key: "other", label: "Others" },
] as const

type CatKey = (typeof CATEGORIES)[number]["key"]

export default function NodePicker() {
  const [search, setSearch] = useState("")
  const [activeTab, setActiveTab] = useState<CatKey>("image")
  const [recentTypes, setRecentTypes] = useState<NodeType[]>([])
  const isOpen = useCanvasStore((s) => s.isNodePickerOpen)
  const toggleNodePicker = useCanvasStore((s) => s.toggleNodePicker)
  const addNode = useWorkflowStore((s) => s.addNode)
  const reactFlow = useReactFlow()
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        toggleNodePicker()
      }
    }
    if (isOpen) document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [isOpen, toggleNodePicker])

  const addNodeToCanvas = useCallback(
    (type: NodeType) => {
      const { x, y } = reactFlow.screenToFlowPosition({
        x: window.innerWidth / 2,
        y: window.innerHeight / 2,
      })
      addNode(type, { x, y })
      setRecentTypes((prev) => {
        const filtered = prev.filter((t) => t !== type)
        return [type, ...filtered].slice(0, 5)
      })
      toggleNodePicker()
    },
    [reactFlow, addNode, toggleNodePicker],
  )

  const filtered = NODE_CARDS.filter((c) => {
    if (activeTab === "recent") {
      if (recentTypes.length === 0) return true
      return recentTypes.includes(c.type)
    }
    if (c.category !== activeTab) return false
    if (search && !c.name.toLowerCase().includes(search.toLowerCase()))
      return false
    return true
  })

  if (!isOpen) return null

  return (
    <div
      ref={ref}
      className="absolute bottom-16 left-4 z-50 w-72 bg-white border border-[#e5e7eb] rounded-xl shadow-lg overflow-hidden"
    >
      <div className="p-3 border-b border-[#e5e7eb]">
        <div className="flex items-center gap-2 bg-[#f3f4f6] rounded-lg px-3 py-2">
          <Search className="w-4 h-4 text-[#9ca3af]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search nodes..."
            className="bg-transparent text-sm text-[#111827] placeholder:text-[#9ca3af] outline-none w-full"
          />
        </div>
      </div>

      <div className="flex gap-0.5 px-3 py-2 border-b border-[#e5e7eb] overflow-x-auto">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.key}
            onClick={() => setActiveTab(cat.key)}
            className={`px-3 py-1 text-xs rounded-full whitespace-nowrap transition-colors ${
              activeTab === cat.key
                ? "bg-[#111827] text-white"
                : "text-[#6b7280] hover:bg-[#f3f4f6]"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <div className="p-2 max-h-64 overflow-y-auto">
        {filtered.length === 0 ? (
          <p className="text-xs text-[#9ca3af] text-center py-6">
            No nodes found
          </p>
        ) : (
          filtered.map((card) => (
            <button
              key={card.type}
              onClick={() => addNodeToCanvas(card.type)}
              className="w-full flex items-start gap-3 p-3 rounded-lg hover:bg-[#f3f4f6] transition-colors text-left"
            >
              <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-[#f3f4f6] flex items-center justify-center text-[#6366f1]">
                {card.icon}
              </div>
              <div>
                <p className="text-sm font-medium text-[#111827]">
                  {card.name}
                </p>
                <p className="text-xs text-[#9ca3af] mt-0.5">
                  {card.description}
                </p>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  )
}
