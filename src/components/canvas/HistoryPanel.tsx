"use client"

import { useHistoryStore } from "@/stores/history-store"
import { X, ChevronDown, CheckCircle, XCircle, AlertTriangle, Clock } from "lucide-react"
import { useState } from "react"

interface HistoryPanelProps {
  workflowId: string
  isOpen: boolean
  onClose: () => void
}

function statusBadge(status: string) {
  switch (status) {
    case "success":
      return { icon: <CheckCircle className="w-3.5 h-3.5" />, bg: "bg-[#dcfce7]", text: "text-[#15803d]", label: "Success" }
    case "failed":
      return { icon: <XCircle className="w-3.5 h-3.5" />, bg: "bg-[#fef2f2]", text: "text-[#dc2626]", label: "Failed" }
    case "partial":
      return { icon: <AlertTriangle className="w-3.5 h-3.5" />, bg: "bg-[#fef9c3]", text: "text-[#a16207]", label: "Partial" }
    default:
      return { icon: <Clock className="w-3.5 h-3.5" />, bg: "bg-[#f3f4f6]", text: "text-[#6b7280]", label: status }
  }
}

export default function HistoryPanel({ workflowId, isOpen, onClose }: HistoryPanelProps) {
  const runs = useHistoryStore((s) => s.runs)
  const toggleExpand = useHistoryStore((s) => s.toggleExpand)
  const [activeTab, setActiveTab] = useState<"ui" | "api">("ui")
  const [filter, setFilter] = useState("all")

  if (!isOpen) return null

  const filteredRuns = filter === "all" ? runs : runs.filter((r) => r.status === filter)

  return (
    <div className="w-80 h-full bg-white border-l border-[#e5e7eb] flex flex-col shrink-0 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#e5e7eb]">
        <h3 className="text-sm font-semibold text-[#111827]">Execution History</h3>
        <button onClick={onClose} className="text-[#9ca3af] hover:text-[#111827] transition-colors">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex px-4 py-2 gap-1 border-b border-[#e5e7eb]">
        <button onClick={() => setActiveTab("ui")}
          className={`flex-1 text-xs py-1.5 rounded-full font-medium transition-colors ${activeTab === "ui" ? "bg-[#111827] text-white" : "text-[#6b7280] hover:bg-[#f3f4f6]"}`}
        >UI Runs</button>
        <button onClick={() => setActiveTab("api")}
          className={`flex-1 text-xs py-1.5 rounded-full font-medium transition-colors ${activeTab === "api" ? "bg-[#111827] text-white" : "text-[#6b7280] hover:bg-[#f3f4f6]"}`}
        >API Runs</button>
      </div>

      <div className="flex items-center justify-between px-4 py-2 border-b border-[#e5e7eb]">
        <span className="text-xs text-[#6b7280] font-medium">Run history</span>
        <div className="relative">
          <select value={filter} onChange={(e) => setFilter(e.target.value)}
            className="appearance-none bg-white border border-[#e5e7eb] rounded-lg px-2.5 py-1 pr-7 text-xs text-[#111827] outline-none cursor-pointer"
          >
            <option value="all">All</option>
            <option value="success">Success</option>
            <option value="failed">Failed</option>
            <option value="partial">Partial</option>
            <option value="running">Running</option>
          </select>
          <ChevronDown className="absolute right-1.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#9ca3af] pointer-events-none" />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {filteredRuns.length === 0 ? (
          <div className="flex items-center justify-center h-32 mx-4 my-4 border border-dashed border-[#e5e7eb] rounded-lg">
            <p className="text-xs text-[#9ca3af]">No runs for this filter yet.</p>
          </div>
        ) : (
          <div className="px-2 py-1">
            {filteredRuns.map((run) => {
              const badge = statusBadge(run.status)
              return (
                <div key={run.id} className="mb-1">
                  <button
                    onClick={() => toggleExpand(run.id)}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-[#f3f4f6] transition-colors text-left"
                  >
                    <span className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium ${badge.bg} ${badge.text}`}>
                      {badge.icon}{badge.label}
                    </span>
                    <span className="text-xs text-[#6b7280] flex-1">
                      {new Date(run.startedAt).toLocaleString()}
                    </span>
                    <span className="text-[10px] text-[#9ca3af]">
                      {run.duration ? `${(run.duration / 1000).toFixed(1)}s` : ""}
                    </span>
                    <span className="text-[10px] text-[#9ca3af] capitalize">{run.scope}</span>
                  </button>

                  {run.expanded && (
                    <div className="ml-4 border-l-2 border-[#e5e7eb] pl-3 py-1 space-y-1">
                      {run.nodeRuns.map((nr) => {
                        const nb = statusBadge(nr.status)
                        return (
                          <div key={nr.id} className="py-1">
                            <div className="flex items-center gap-2">
                              <span className={`w-1.5 h-1.5 rounded-full ${nr.status === "success" ? "bg-[#22c55e]" : nr.status === "failed" ? "bg-[#ef4444]" : "bg-[#f59e0b]"}`} />
                              <span className="text-xs font-medium text-[#111827]">{nr.nodeName}</span>
                              <span className="text-[10px] text-[#9ca3af]">
                                {nr.duration ? `${(nr.duration / 1000).toFixed(2)}s` : ""}
                              </span>
                            </div>
                            {nr.error && (
                              <p className="text-[10px] text-[#dc2626] mt-0.5 ml-3.5">{nr.error}</p>
                            )}
                            {nr.inputs && Object.keys(nr.inputs).length > 0 && (
                              <div className="mt-0.5 ml-3.5">
                                <span className="text-[10px] font-medium text-[#9ca3af]">Inputs</span>
                                <pre className="text-[10px] text-[#6b7280] bg-[#f9fafb] rounded p-1.5 overflow-x-auto max-h-14">
                                  {JSON.stringify(nr.inputs, null, 2)}
                                </pre>
                              </div>
                            )}
                            {nr.outputs && Object.keys(nr.outputs).length > 0 && (
                              <div className="mt-0.5 ml-3.5">
                                <span className="text-[10px] font-medium text-[#9ca3af]">Outputs</span>
                                <pre className="text-[10px] text-[#6b7280] bg-[#f9fafb] rounded p-1.5 overflow-x-auto max-h-20">
                                  {JSON.stringify(nr.outputs, null, 2)}
                                </pre>
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
