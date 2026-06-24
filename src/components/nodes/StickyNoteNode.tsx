"use client"

import { useState } from "react"

interface Props {
  id: string
  data: { label: string; content: string }
  selected?: boolean
}

export default function StickyNoteNode({ data, selected }: Props) {
  const [text, setText] = useState(data.content || "")

  return (
    <div
      className={`bg-[#fef9c3] border border-[#fde68a] rounded-lg shadow-md p-3 min-w-[180px] max-w-[220px] ${
        selected ? "ring-2 ring-[#f59e0b] ring-offset-1" : ""
      }`}
    >
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Type a note..."
        className="w-full bg-transparent text-sm text-[#92400e] placeholder:text-[#d4a373] italic outline-none resize-none"
        rows={Math.max(2, text.split("\n").length)}
      />
    </div>
  )
}
