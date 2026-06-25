"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { useRouter } from "next/navigation"
import NextImage from "next/image"
import { sampleNodes, sampleEdges } from "@/lib/sample-workflow"
import {
  Plus,
  FolderOpen,
  Pencil,
  Trash2,
  Search,
  Upload,
  MoreHorizontal,
  ImageIcon,
  Copy,
  Download,
} from "lucide-react"

interface WorkflowSummary {
  id: string
  name: string
  status: string
  updatedAt: string
  createdAt: string
}

interface TemplateCard {
  name: string
  gradient: string
}

function relativeTime(dateStr: string): string {
  const now = Date.now()
  const date = new Date(dateStr).getTime()
  const diff = now - date
  const seconds = Math.floor(diff / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)

  if (seconds < 60) return "just now"
  if (minutes < 60) return `${minutes}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days < 7) return `${days}d ago`
  return new Date(dateStr).toLocaleDateString()
}

const templateCards: TemplateCard[] = [
  { name: "AI RACING CAR GENERATOR", gradient: "from-indigo-100 to-purple-200" },
]

export default function DashboardClient() {
  const router = useRouter()
  const [workflows, setWorkflows] = useState<WorkflowSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState("")
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const fetchedRef = useRef(false)

  if (!fetchedRef.current) {
    fetchedRef.current = true
    const run = async () => {
      try {
        const existing = await fetch("/api/workflows")
        const existingData = (await existing.json()) as WorkflowSummary[]
        if (existingData.length === 0) {
          await fetch("/api/workflows", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: "AI Racing Car Generator",
              nodes: sampleNodes,
              edges: sampleEdges,
            }),
          })
        }
        const res = await fetch("/api/workflows")
        if (res.ok) {
          const data = (await res.json()) as WorkflowSummary[]
          setWorkflows(data)
        }
      } catch {
      } finally {
        setLoading(false)
      }
    }
    run()
  }

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpenId(null)
      }
    }
    if (menuOpenId) document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [menuOpenId])

  const handleDuplicate = useCallback(async (id: string, name: string) => {
    try {
      const wfRes = await fetch(`/api/workflows/${id}`)
      const wf = (await wfRes.json()) as { nodes: unknown; edges: unknown }
      const res = await fetch("/api/workflows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: `${name} Copy`, nodes: wf.nodes, edges: wf.edges }),
      })
      if (res.ok) {
        const workflow = (await res.json()) as WorkflowSummary
        router.push(`/workflow/${workflow.id}`)
      }
    } catch {}
  }, [router])

  const handleExportWorkflow = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/workflows/${id}`)
      const wf = (await res.json()) as { nodes: unknown; edges: unknown; name: string }
      const data = JSON.stringify({ nodes: wf.nodes, edges: wf.edges }, null, 2)
      const blob = new Blob([data], { type: "application/json" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `${wf.name}.json`
      a.click()
      URL.revokeObjectURL(url)
    } catch {}
  }, [])

  const createWorkflow = useCallback(
    async (template?: TemplateCard) => {
      try {
        const res = await fetch("/api/workflows", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: template ? `${template.name} Copy` : "Untitled Workflow",
          }),
        })
        if (res.ok) {
          const workflow = (await res.json()) as WorkflowSummary
          router.push(`/workflow/${workflow.id}`)
        }
      } catch {
      }
    },
    [router],
  )

  const startRename = useCallback((wf: WorkflowSummary) => {
    setRenamingId(wf.id)
    setRenameValue(wf.name)
  }, [])

  const submitRename = useCallback(
    async (id: string) => {
      if (!renameValue.trim()) return
      try {
        await fetch(`/api/workflows/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: renameValue.trim() }),
        })
        setWorkflows((prev) =>
          prev.map((w) =>
            w.id === id ? { ...w, name: renameValue.trim() } : w,
          ),
        )
      } catch {
      } finally {
        setRenamingId(null)
      }
    },
    [renameValue],
  )

  const deleteWorkflow = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/workflows/${id}`, { method: "DELETE" })
      if (res.ok) {
        setWorkflows((prev) => prev.filter((w) => w.id !== id))
      }
    } catch {
    } finally {
      setDeletingId(null)
    }
  }, [])

  const filteredWorkflows = workflows.filter((w) =>
    w.name.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const handleImport = useCallback(async () => {
    const input = document.createElement("input")
    input.type = "file"
    input.accept = ".json"
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) return
      const text = await file.text()
      try {
        const data = JSON.parse(text)
        const res = await fetch("/api/workflows", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: "Imported Workflow",
            nodes: data.nodes,
            edges: data.edges,
          }),
        })
        if (res.ok) {
          const workflow = (await res.json()) as WorkflowSummary
          router.push(`/workflow/${workflow.id}`)
        }
      } catch {
      }
    }
    input.click()
  }, [router])

  if (loading) {
    return (
      <div className="p-8 h-full">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-white rounded-lg p-5 animate-pulse">
              <div className="w-3/4 h-5 bg-[#e5e7eb] rounded mb-3" />
              <div className="w-1/2 h-4 bg-[#e5e7eb] rounded" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="p-8 h-full overflow-auto relative">
      <div className="flex items-start justify-between mb-10">
        <div>
          <h1 className="text-xl font-semibold text-[#374151]">Flow</h1>
          <p className="text-sm text-[#6b7280] mt-1">
            Build workflows or run models directly
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleImport}
            className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#f3f4f6] text-[#111827] text-sm font-medium rounded-md hover:bg-[#e5e7eb] transition-colors"
          >
            <Upload className="w-4 h-4" />
            Import
          </button>
          <button
            onClick={() => createWorkflow()}
            className="flex items-center justify-center w-10 h-10 bg-[#44403c] hover:bg-[#292524] text-white rounded-md transition-colors"
            title="Create New"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="mb-10">
        <h2 className="text-base font-semibold text-[#374151]">System Workflows</h2>
        <p className="text-sm text-[#6b7280] mt-1">
          Prebuilt workflow templates - click to open and start using.
        </p>
        <div className="flex gap-4 mt-4 overflow-x-auto pb-2">
          {templateCards.map((tmpl) => (
            <div
              key={tmpl.name}
              className="shrink-0 w-[200px] bg-white rounded-lg overflow-hidden cursor-pointer"
              onClick={() => createWorkflow(tmpl)}
            >
              <div className="h-[140px] w-full bg-[#e5e7eb] overflow-hidden rounded-lg relative">
                <NextImage src="/porsche.jpeg" alt="AI RACING CAR GENERATOR" loading="eager" fill unoptimized className="object-cover rounded-lg" />
              </div>
              <div className="px-2 py-1.5 bg-[#f3f4f6]">
                <p className="text-xs font-medium text-[#111827] text-center">{tmpl.name}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mb-4">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#374151]">Your Workflows</h2>
            <p className="text-sm text-[#6b7280] mt-1">
              Open one to edit, run, and review history.
            </p>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9ca3af]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search workflows..."
              className="w-[280px] h-10 rounded-lg bg-[#f3f4f6] pl-10 pr-4 text-sm text-[#111827] placeholder:text-[#9ca3af] outline-none border border-[#d1d5db] focus:border-[#9ca3af] transition-colors"
            />
          </div>
        </div>
      </div>

      {filteredWorkflows.length === 0 ? (
        <div className="rounded-lg p-10 text-center">
          <h3 className="text-base font-semibold text-[#111827] mb-1">
            No workflows yet
          </h3>
          <p className="text-sm text-[#6b7280] mb-4">
            Create your first workflow to start building.
          </p>
          <button
            onClick={() => createWorkflow()}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#111827] hover:bg-[#1f2937] text-white text-sm font-medium rounded-md transition-colors"
          >
            <Plus className="w-4 h-4" />
            Create workflow
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {filteredWorkflows.map((wf) => (
            <div
              key={wf.id}
              className="bg-white rounded-lg group cursor-pointer relative"
              onClick={() => router.push(`/workflow/${wf.id}`)}
            >
              <div className="h-[140px] w-full bg-[#e5e7eb] relative rounded-lg">
                <NextImage src="/porsche.jpeg" alt={wf.name} loading="eager" fill unoptimized className="object-cover rounded-lg" />

                <div className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => e.stopPropagation()}
                    className="w-7 h-7 rounded-md bg-white/90 flex items-center justify-center text-[#6b7280] hover:text-[#111827] hover:bg-white transition-colors"
                    title="Edit thumbnail"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="absolute top-2 right-2" ref={menuOpenId === wf.id ? menuRef : undefined}>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      setMenuOpenId(menuOpenId === wf.id ? null : wf.id)
                    }}
                    className="w-7 h-7 rounded-md bg-white/80 flex items-center justify-center text-[#6b7280] hover:text-[#111827] hover:bg-white transition-colors"
                    title="More"
                  >
                    <MoreHorizontal className="w-3.5 h-3.5" />
                  </button>

                  {menuOpenId === wf.id && (
                    <div
                      className="absolute top-8 right-0 w-44 bg-white rounded-lg py-1 z-50"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => { setMenuOpenId(null); router.push(`/workflow/${wf.id}`) }}
                        className="w-full text-left px-3 py-2 text-sm text-[#111827] hover:bg-[#f3f4f6] flex items-center gap-2"
                      >
                        <FolderOpen className="w-3.5 h-3.5" /> Open
                      </button>
                      <button
                        onClick={() => { setMenuOpenId(null); startRename(wf) }}
                        className="w-full text-left px-3 py-2 text-sm text-[#111827] hover:bg-[#f3f4f6] flex items-center gap-2"
                      >
                        <Pencil className="w-3.5 h-3.5" /> Rename
                      </button>
                      <button
                        onClick={() => { setMenuOpenId(null); handleDuplicate(wf.id, wf.name) }}
                        className="w-full text-left px-3 py-2 text-sm text-[#111827] hover:bg-[#f3f4f6] flex items-center gap-2"
                      >
                        <Copy className="w-3.5 h-3.5" /> Duplicate
                      </button>
                      <button
                        onClick={() => { setMenuOpenId(null); handleExportWorkflow(wf.id) }}
                        className="w-full text-left px-3 py-2 text-sm text-[#111827] hover:bg-[#f3f4f6] flex items-center gap-2"
                      >
                        <Download className="w-3.5 h-3.5" /> Export JSON
                      </button>
                      <div className="h-px bg-[#e5e7eb] my-1" />
                      <button
                        onClick={() => { setMenuOpenId(null); deleteWorkflow(wf.id) }}
                        className="w-full text-left px-3 py-2 text-sm text-[#dc2626] hover:bg-[#fef2f2] flex items-center gap-2"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </div>
                  )}
                </div>

                {wf.status === "running" && (
                  <span className="absolute bottom-2 left-2 px-2 py-0.5 text-xs rounded-full bg-[#eef2ff] text-[#6366f1] animate-pulse">
                    Running
                  </span>
                )}
                {wf.status === "success" && (
                  <span className="absolute bottom-2 left-2 px-2 py-0.5 text-xs rounded-full bg-[#dcfce7] text-[#15803d]">
                    Completed
                  </span>
                )}
                {wf.status === "failed" && (
                  <span className="absolute bottom-2 left-2 px-2 py-0.5 text-xs rounded-full bg-[#fef2f2] text-[#dc2626]">
                    Failed
                  </span>
                )}
                {wf.status === "partial" && (
                  <span className="absolute bottom-2 left-2 px-2 py-0.5 text-xs rounded-full bg-[#fef9c3] text-[#a16207]">
                    Partial
                  </span>
                )}
              </div>

              <div className="px-2.5 pt-1.5 pb-2">
                <div className="flex items-start justify-between gap-1">
                  {renamingId === wf.id ? (
                    <input
                      type="text"
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") submitRename(wf.id)
                        if (e.key === "Escape") setRenamingId(null)
                      }}
                      onBlur={() => submitRename(wf.id)}
                      autoFocus
                      onClick={(e) => e.stopPropagation()}
                      className="text-xs font-bold text-[#111827] bg-white border border-[#e5e7eb] rounded-md px-2 py-0.5 outline-none focus:border-[#6366f1] w-full"
                    />
                  ) : (
                    <h3 className="text-xs font-bold text-[#111827] truncate flex-1">{wf.name}</h3>
                  )}
                  {deletingId === wf.id ? (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={(e) => { e.stopPropagation(); deleteWorkflow(wf.id) }}
                        className="text-[10px] text-[#dc2626] hover:underline px-1"
                      >
                        Delete
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); setDeletingId(null) }}
                        className="text-[10px] text-[#6b7280] hover:underline px-1"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={(e) => { e.stopPropagation(); setDeletingId(wf.id) }}
                      className="w-6 h-6 rounded-md flex items-center justify-center text-[#9ca3af] hover:text-[#dc2626] hover:bg-[#fef2f2] transition-colors shrink-0"
                      title="Delete"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-[#6b7280] mt-0.5">
                  Last edited {relativeTime(wf.updatedAt)}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}