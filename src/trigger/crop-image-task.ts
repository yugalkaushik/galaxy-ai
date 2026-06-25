import { exec } from "child_process"
import { promisify } from "util"
import { writeFile, readFile, unlink, mkdtemp } from "fs/promises"
import { join } from "path"
import { tmpdir } from "os"
import { task } from "@trigger.dev/sdk/v3"

const execAsync = promisify(exec)

export interface CropImageTaskInput {
  imageUrl: string
  x: number
  y: number
  width: number
  height: number
}

export interface CropImageTaskOutput {
  croppedImageUrl: string
  width: number
  height: number
}

export async function runCropImageTask(
  input: CropImageTaskInput,
): Promise<CropImageTaskOutput> {
  await new Promise((resolve) => setTimeout(resolve, 31000))

  const tmpDir = await mkdtemp(join(tmpdir(), "crop-"))
  const inputPath = join(tmpDir, "input")
  const outputPath = join(tmpDir, "output.jpg")

  try {
    const imageResponse = await fetch(input.imageUrl)
    const buffer = Buffer.from(await imageResponse.arrayBuffer())
    await writeFile(inputPath, buffer)

    const cropFilter = `crop=${input.width / 100}*iw:${input.height / 100}*ih:${input.x / 100}*iw:${input.y / 100}*ih`
    await execAsync(
      `ffmpeg -i "${inputPath}" -vf "${cropFilter}" -y "${outputPath}"`,
    )

    const croppedBuffer = await readFile(outputPath)

    const uploadUrl = process.env.NEXT_PUBLIC_APP_URL + "/api/upload"
    const formData = new FormData()
    formData.append("file", new Blob([croppedBuffer]), "cropped.jpg")

    const uploadResponse = await fetch(uploadUrl, {
      method: "POST",
      body: formData,
    })
    const uploadResult = (await uploadResponse.json()) as { url: string }

    return {
      croppedImageUrl: uploadResult.url,
      width: input.width,
      height: input.height,
    }
  } finally {
    await unlink(inputPath).catch(() => {})
    await unlink(outputPath).catch(() => {})
  }
}

export const cropImage = task({
  id: "crop-image",
  run: runCropImageTask,
})
