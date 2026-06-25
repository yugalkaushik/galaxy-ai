import { GoogleGenerativeAI, type Part } from "@google/generative-ai"
import { task } from "@trigger.dev/sdk/v3"

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY!)

export interface GeminiTaskInput {
  model: string
  prompt: string
  systemPrompt: string
  temperature: number
  maxTokens: number
  images: string[]
}

export interface GeminiTaskOutput {
  text: string
  model: string
}

export async function runGeminiTask(
  input: GeminiTaskInput,
): Promise<GeminiTaskOutput> {
  const model = genAI.getGenerativeModel({ model: input.model })

  const parts: Part[] = [{ text: input.systemPrompt + "\n\n" + input.prompt }]

  for (const imageUrl of input.images) {
    const response = await fetch(imageUrl)
    const buffer = await response.arrayBuffer()
    parts.push({
      inlineData: {
        mimeType: response.headers.get("content-type") || "image/jpeg",
        data: Buffer.from(buffer).toString("base64"),
      },
    })
  }

  const result = await model.generateContent({
    contents: [{ role: "user", parts }],
    generationConfig: {
      temperature: input.temperature,
      maxOutputTokens: input.maxTokens,
    },
  })

  const text = result.response.text()
  return { text, model: input.model }
}

export const gemini = task({
  id: "gemini",
  run: runGeminiTask,
})
