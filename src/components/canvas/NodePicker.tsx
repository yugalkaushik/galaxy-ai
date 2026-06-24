"use client"

import { useState, useCallback } from "react"
import { Plus, Search, Crop, Sparkles } from "lucide-react"
import * as Dialog from "@radix-ui/react-dialog"
import type { NodeType } from "@/lib/types"
import { useWorkflowStore } from "@/stores/workflow-store"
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
    icon: <Crop className="w-5 h-5" />,
  },
  {
    type: "gemini",
    name: "Gemini 3.1 Pro",
    description: "AI-powered generation and analysis with Gemini models",
    category: "other",
    icon: <Sparkles className="w-5 h-5" />,
  },
]

const CATEGORY_TABS = [
  { key: "recent", label: "Recent" },
  { key: "image", label: "Image" },
  { key: "video", label: "Video" },
  { key: "audio", label: "Audio" },
  { key: "other", label: "Others" },
] as const

type CategoryKey = (typeof CATEGORY_TABS)[number]["key"]

export default function NodePicker() {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [activeTab, setActiveTab] = useState<CategoryKey>("image")
  const addNode = useWorkflowStore((s) => s.addNode)
  const pushSnapshot = useWorkflowStore((s) => s.pushSnapshot)
  const reactFlow = useReactFlow()

  const addNodeToCanvas = useCallback(
    (type: NodeType) => {
      pushSnapshot()
      const { x, y } = reactFlow.screenToFlowPosition({
        x: window.innerWidth / 2,
        y: window.innerHeight / 2,
      })
      addNode(type, { x, y })
      setOpen(false)
      setSearch("")
    },
    [pushSnapshot, reactFlow, addNode],
  )

  const filteredCards = NODE_CARDS.filter((card) => {
    if (activeTab !== "recent" && card.category !== activeTab) return false
    if (search && !card.name.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-2.5 bg-[#1a1a20] border border-[#2a2a35] rounded-xl text-white hover:border-[#333340] transition-colors shadow-lg">
          <Plus className="w-5 h-5 text-purple" />
          <span className="text-sm font-medium">Add Node</span>
        </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60" />
        <Dialog.Content
          onEscapeKeyDown={() => setOpen(false)}
          onPointerDownOutside={() => setOpen(false)}
          className="fixed z-50 bottom-24 left-1/2 -translate-x-1/2 bg-[#1a1a20] border border-[#2a2a35] rounded-xl shadow-2xl w-[480px] max-h-[520px] flex flex-col"
        >
          <div className="p-4 border-b border-[#2a2a35]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search nodes..."
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#0a0a0b] border border-[#2a2a35] rounded-lg text-white placeholder:text-text-muted outline-none focus:border-[#333340] transition-colors"
              />
            </div>
          </div>

          <div className="flex gap-1 px-4 py-2 border-b border-[#2a2a35] overflow-x-auto">
            {CATEGORY_TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`px-3 py-1.5 text-xs rounded-md whitespace-nowrap transition-colors ${
                  activeTab === tab.key
                    ? "bg-purple/20 text-purple"
                    : "text-text-muted hover:text-white hover:bg-[#252530]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-4 flex flex-col gap-2 overflow-y-auto flex-1">
            {filteredCards.length === 0 ? (
              <p className="text-sm text-text-muted text-center py-8">
                No nodes found
              </p>
            ) : (
              filteredCards.map((card) => (
                <button
                  key={card.type}
                  onClick={() => addNodeToCanvas(card.type)}
                  className="flex items-start gap-3 p-3 rounded-lg border border-[#2a2a35] hover:border-[#333340] bg-[#131316] hover:bg-[#17171c] transition-colors text-left group"
                >
                  <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-purple/10 text-purple shrink-0 group-hover:bg-purple/20 transition-colors">
                    {card.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white">{card.name}</p>
                    <p className="text-xs text-text-muted mt-0.5">{card.description}</p>
                  </div>
                </button>
              ))
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
