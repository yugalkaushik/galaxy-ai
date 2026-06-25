import { auth } from "@clerk/nextjs/server"
import { Transloadit } from "transloadit"

const transloadit = new Transloadit({
  authKey: process.env.TRANSLOADIT_KEY!,
  authSecret: process.env.TRANSLOADIT_SECRET!,
})

export async function POST(request: Request) {
  const { userId } = await auth()
  if (!userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 })
  }

  const formData = await request.formData()
  const file = formData.get("file") as File | null

  if (!file) {
    return Response.json({ error: "No file provided" }, { status: 400 })
  }

  try {
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    const assembly = await transloadit.createAssembly({
      params: {
        template_id: process.env.TRANSLOADIT_TEMPLATE_ID!,
      },
      uploads: {
        file: buffer,
      },
      waitForCompletion: true,
      timeout: 60000,
    })

    const resultKey = Object.keys(assembly.results ?? {})[0]
    const resultFiles = resultKey ? assembly.results?.[resultKey] : undefined
    const firstResult = Array.isArray(resultFiles) ? resultFiles[0] : undefined
    const url = firstResult?.url || firstResult?.ssl_url || ""

    if (url) {
      return Response.json({ url })
    }

    const bytesResult = await file.arrayBuffer()
    const base64 = Buffer.from(bytesResult).toString("base64")
    const mimeType = file.type || "image/jpeg"
    return Response.json({ url: `data:${mimeType};base64,${base64}` })
  } catch {
    const bytes = await file.arrayBuffer()
    const base64 = Buffer.from(bytes).toString("base64")
    const mimeType = file.type || "image/jpeg"
    return Response.json({ url: `data:${mimeType};base64,${base64}` })
  }
}
