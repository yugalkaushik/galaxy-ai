import { NextResponse } from "next/server"

export async function POST(request: Request) {
  const formData = await request.formData()
  const file = formData.get("file") as File | null

  if (!file) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 })
  }

  const transloaditForm = new FormData()
  transloaditForm.append("file", file)

  if (process.env.TRANSLOADIT_TEMPLATE_ID) {
    transloaditForm.append("template_id", process.env.TRANSLOADIT_TEMPLATE_ID)
  }

  const auth = Buffer.from(
    `${process.env.TRANSLOADIT_KEY}:${process.env.TRANSLOADIT_SECRET}`
  ).toString("base64")

  const response = await fetch("https://api2.transloadit.com/assemblies", {
    method: "POST",
    headers: { Authorization: `Basic ${auth}` },
    body: transloaditForm,
  })

  const result = (await response.json()) as {
    ok?: string
    error?: string
    assembly_url?: string
    results?: Record<string, Array<{ url: string }>>
  }

  if (result.ok !== "ASSEMBLY_COMPLETED" && result.assembly_url) {
    let assemblyResult: typeof result | null = null

    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 2000))
      const checkRes = await fetch(result.assembly_url)
      assemblyResult = (await checkRes.json()) as typeof result

      if (assemblyResult.ok === "ASSEMBLY_COMPLETED") {
        break
      }
    }

    if (assemblyResult?.results) {
      const firstResult = Object.values(assemblyResult.results)[0]
      if (firstResult?.[0]?.url) {
        return NextResponse.json({ url: firstResult[0].url })
      }
    }
  }

  if (result.ok === "ASSEMBLY_COMPLETED" && result.results) {
    const firstResult = Object.values(result.results)[0]
    if (firstResult?.[0]?.url) {
      return NextResponse.json({ url: firstResult[0].url })
    }
  }

  return NextResponse.json({ error: "Upload failed" }, { status: 500 })
}
