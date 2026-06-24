"use client"

import { useState, useCallback, useRef, useEffect } from "react"
import { Handle, Position } from "@xyflow/react"
import { Download, Upload, Plus, X, Info } from "lucide-react"
import type { NodeData, FieldConfig, FieldType } from "@/lib/types"
import { useWorkflowStore } from "@/stores/workflow-store"
import NodeWrapper from "./NodeWrapper"

interface Props {
  id: string
  data: NodeData
  selected?: boolean
}

export default function RequestInputsNode({ id, data, selected }: Props) {
  const edges = useWorkflowStore((s) => s.edges)
  const addField = useWorkflowStore((s) => s.addField)
  const removeField = useWorkflowStore((s) => s.removeField)
  const updateFieldValue = useWorkflowStore((s) => s.updateFieldValue)
  const renameField = useWorkflowStore((s) => s.renameField)

  const [showAddMenu, setShowAddMenu] = useState(false)
  const [editingFieldId, setEditingFieldId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState("")
  const [uploadingFieldId, setUploadingFieldId] = useState<string | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const editInputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const fields: FieldConfig[] = data.fields ?? []

  const isFieldConnected = useCallback(
    (fieldId: string): boolean =>
      edges.some((e) => e.source === id && e.sourceHandle === fieldId),
    [edges, id],
  )

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowAddMenu(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  useEffect(() => {
    if (editingFieldId && editInputRef.current) {
      editInputRef.current.focus()
      editInputRef.current.select()
    }
  }, [editingFieldId])

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>, fieldId: string) => {
      const file = e.target.files?.[0]
      if (!file) return

      if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
        return
      }

      setUploadingFieldId(fieldId)

      try {
        const formData = new FormData()
        formData.append("file", file)
        const res = await fetch("/api/upload", { method: "POST", body: formData })
        const result = (await res.json()) as { url?: string; error?: string }
        if (result.url) {
          updateFieldValue(id, fieldId, result.url)
        }
      } catch {
      } finally {
        setUploadingFieldId(null)
        if (fileInputRef.current) fileInputRef.current.value = ""
      }
    },
    [id, updateFieldValue],
  )

  const handleUploadClick = useCallback((fieldId: string) => {
    setUploadingFieldId(fieldId)
    fileInputRef.current?.click()
  }, [])

  function handleAddField(fieldType: FieldType) {
    addField(id, fieldType)
    setShowAddMenu(false)
  }

  function handleRemoveField(fieldId: string) {
    removeField(id, fieldId)
  }

  function handleDoubleClickFieldName(field: FieldConfig) {
    setEditingFieldId(field.id)
    setEditingName(field.name)
  }

  function commitRename() {
    if (editingFieldId && editingName.trim()) {
      renameField(id, editingFieldId, editingName.trim())
    }
    setEditingFieldId(null)
  }

  function handleRenameKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      commitRename()
    } else if (e.key === "Escape") {
      setEditingFieldId(null)
    }
  }

  return (
    <NodeWrapper nodeId={id} selected={selected}>
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[#e5e7eb]">
        <Download className="w-4 h-4 text-blue-500" />
        <span className="text-sm font-semibold text-blue-600">Request Inputs</span>
        <Info className="w-3.5 h-3.5 text-[#9ca3af] ml-auto" />
      </div>

      <div className="flex flex-col gap-1 p-3">
        {fields.map((field) => {
          const connected = isFieldConnected(field.id)
          const isText = field.type === "text_field"

          return (
            <div key={field.id} className="relative flex items-start gap-2 group">
              <div
                className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                  isText ? "bg-amber-500" : "bg-blue-500"
                }`}
              />

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-0.5 mb-1">
                  {editingFieldId === field.id ? (
                    <input
                      ref={editInputRef}
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onBlur={commitRename}
                      onKeyDown={handleRenameKeyDown}
                      className="text-xs font-medium text-[#111827] bg-[#f9fafb] border border-[#e5e7eb] rounded px-1.5 py-0.5 outline-none focus:border-[#6366f1] flex-1"
                    />
                  ) : (
                    <span
                      className="text-xs font-medium text-[#6b7280] cursor-pointer hover:text-[#111827] truncate select-none"
                      onDoubleClick={() => handleDoubleClickFieldName(field)}
                      title="Double-click to rename"
                    >
                      {field.name}
                    </span>
                  )}
                  <span className="text-red-500 text-xs leading-none">*</span>
                  <Info className="w-3 h-3 text-[#9ca3af] flex-shrink-0" />
                  {fields.length > 1 && (
                    <button
                      onClick={() => handleRemoveField(field.id)}
                      className="opacity-0 group-hover:opacity-100 text-[#9ca3af] hover:text-red-500 transition-opacity ml-auto flex-shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {isText ? (
                  <textarea
                    value={field.value}
                    onChange={(e) => updateFieldValue(id, field.id, e.target.value)}
                    disabled={connected}
                    placeholder="Enter text..."
                    rows={2}
                    className={`
                      w-full text-xs bg-[#f9fafb] border border-[#e5e7eb] rounded-lg px-2.5 py-2
                      text-[#111827] placeholder:text-[#9ca3af] outline-none resize-none
                      focus:border-[#6366f1] transition-colors
                      ${connected ? "opacity-40 cursor-not-allowed" : ""}
                    `}
                  />
                ) : (
                  <div
                    onClick={() => !connected && handleUploadClick(field.id)}
                    className={`
                      flex flex-col items-center justify-center gap-1.5
                      border border-dashed border-[#d1d5db] rounded-lg px-3 py-4
                      transition-colors
                      ${connected ? "opacity-40 cursor-not-allowed" : "cursor-pointer hover:border-[#6366f1]"}
                    `}
                  >
                    {field.value ? (
                      <img
                        src={field.value}
                        alt={field.name}
                        className="max-h-20 rounded object-contain"
                      />
                    ) : uploadingFieldId === field.id ? (
                      <>
                        <div className="w-5 h-5 border-2 border-[#6366f1] border-t-transparent rounded-full animate-spin" />
                        <span className="text-xs text-[#9ca3af]">Uploading...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-5 h-5 text-[#9ca3af]" />
                        <span className="text-xs text-[#9ca3af]">Click to upload</span>
                      </>
                    )}
                  </div>
                )}
              </div>

              <Handle
                type="source"
                position={Position.Right}
                id={field.id}
                className="!absolute !right-0 !top-1/2 !-translate-y-1/2 !translate-x-1/2"
                style={{
                  width: 10,
                  height: 10,
                  background: isText ? "#f59e0b" : "#3b82f6",
                  border: isText ? "2px solid #f59e0b" : "2px solid #3b82f6",
                }}
              />
            </div>
          )
        })}

        <div className="relative mt-1" ref={menuRef}>
          <button
            onClick={() => setShowAddMenu((v) => !v)}
            className="flex items-center gap-1 text-xs text-[#6b7280] hover:text-[#6366f1] transition-colors px-2 py-1"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Field
          </button>

          {showAddMenu && (
            <div className="absolute bottom-full left-0 mb-1 bg-white border border-[#e5e7eb] rounded-lg shadow-lg py-1 z-10 min-w-[130px]">
              <button
                onClick={() => handleAddField("text_field")}
                className="w-full text-left px-3 py-1.5 text-xs text-[#6b7280] hover:text-[#111827] hover:bg-[#f3f4f6] transition-colors"
              >
                Text Field
              </button>
              <button
                onClick={() => handleAddField("image_field")}
                className="w-full text-left px-3 py-1.5 text-xs text-[#6b7280] hover:text-[#111827] hover:bg-[#f3f4f6] transition-colors"
              >
                Image Field
              </button>
            </div>
          )}
        </div>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={(e) => {
          if (uploadingFieldId) handleFileChange(e, uploadingFieldId)
        }}
      />
    </NodeWrapper>
  )
}
