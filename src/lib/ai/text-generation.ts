import { TextGeneration } from "@runanywhere/web-llamacpp"
import { ensureRunAnywhereInitialized } from "./runanywhere-init"
import { log, error as logError } from "~/lib/logger"

// ================================
// Text Generation via RunAnywhere
// Uses a small on-device LLM (TinyLlama / Phi-3-mini GGUF)
// ================================

// Model configuration — point to a GGUF model served as a static asset or from a CDN.
// For Chrome extensions, host the file and set the URL here.
const LLM_MODEL_URL =
  "https://huggingface.co/TheBloke/TinyLlama-1.1B-Chat-v1.0-GGUF/resolve/main/tinyllama-1.1b-chat-v1.0.Q4_K_M.gguf"
const LLM_MODEL_ID = "tinyllama-1.1b-chat"

let llmModelLoaded = false
let llmLoadPromise: Promise<boolean> | null = null

/**
 * Ensure the LLM model is loaded. Idempotent.
 */
async function ensureLLMModel(): Promise<boolean> {
  if (llmModelLoaded) {
    console.log("[TextGen] Model already loaded")
    return true
  }
  if (llmLoadPromise) {
    console.log("[TextGen] Model loading in progress, waiting...")
    return llmLoadPromise
  }

  llmLoadPromise = (async () => {
    try {
      console.log("[TextGen] Ensuring RunAnywhere SDK is initialized...")
      const sdkReady = await ensureRunAnywhereInitialized()
      if (!sdkReady) {
        console.error("[TextGen] SDK initialization failed")
        return false
      }

      console.log("[TextGen] Loading LLM model:", LLM_MODEL_ID)
      console.log("[TextGen] Model URL:", LLM_MODEL_URL)
      console.log("[TextGen] This may take several minutes on first run (downloading ~700MB)...")
      log("[TextGen] Loading LLM model:", LLM_MODEL_ID)

      await TextGeneration.loadModel(LLM_MODEL_URL, LLM_MODEL_ID)
      llmModelLoaded = true
      console.log("[TextGen] LLM model loaded successfully!")
      log("[TextGen] LLM model loaded:", LLM_MODEL_ID)
      return true
    } catch (err) {
      console.error("[TextGen] Failed to load LLM model:", err)
      logError("[TextGen] Failed to load LLM model:", err)
      llmModelLoaded = false
      llmLoadPromise = null
      return false
    }
  })()

  return llmLoadPromise
}

/**
 * Generate text from a prompt using the on-device LLM.
 * Returns the generated text, or null on failure.
 */
export async function generateText(prompt: string): Promise<string | null> {
  if (!prompt) {
    console.log("[TextGen] No prompt provided")
    return null
  }

  console.log("[TextGen] Starting text generation...")
  const ready = await ensureLLMModel()
  if (!ready) {
    console.error("[TextGen] Model not ready, cannot generate")
    return null
  }

  try {
    console.log("[TextGen] Generating text (this may take 10-30 seconds)...")
    const result = await TextGeneration.generate(prompt)
    console.log("[TextGen] Generation complete:", result.text?.slice(0, 100) + "...")
    return result.text ?? null
  } catch (err) {
    console.error("[TextGen] Generation failed:", err)
    logError("[TextGen] Generation failed:", err)
    return null
  }
}

/**
 * Summarize text using the on-device LLM.
 * Returns a concise summary, or null on failure.
 */
export async function summarizeText(text: string): Promise<string | null> {
  if (!text) return null

  const prompt = [
    "<|system|>You are a helpful assistant that summarizes text concisely.</s>",
    `<|user|>Summarize the following text in 2-3 sentences:\n\n${text}</s>`,
    "<|assistant|>",
  ].join("\n")

  return generateText(prompt)
}
