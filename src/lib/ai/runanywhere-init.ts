import { RunAnywhere, detectCapabilities } from "@runanywhere/web"
import { LlamaCPP } from "@runanywhere/web-llamacpp"
import { log, error as logError } from "~/lib/logger"

// ================================
// RunAnywhere SDK Initialization
// Singleton — safe to call from multiple modules
// ================================

let initialized = false
let initPromise: Promise<boolean> | null = null

/**
 * Get the Chrome extension URL for a WASM asset file.
 */
function getWasmUrl(filename: string): string {
  // In Chrome extension context, use chrome.runtime.getURL
  if (typeof chrome !== "undefined" && chrome.runtime?.getURL) {
    return chrome.runtime.getURL(`assets/wasm/${filename}`)
  }
  // Fallback for non-extension context
  return `/assets/wasm/${filename}`
}

/**
 * Ensure the RunAnywhere SDK core and LlamaCPP backend are initialized.
 * Idempotent — repeated calls return immediately after first success.
 */
export async function ensureRunAnywhereInitialized(): Promise<boolean> {
  if (initialized) {
    console.log("[RunAnywhere] Already initialized")
    return true
  }
  if (initPromise) {
    console.log("[RunAnywhere] Initialization in progress, waiting...")
    return initPromise
  }

  initPromise = (async () => {
    try {
      // Check browser capabilities first
      console.log("[RunAnywhere] Checking browser capabilities...")
      const caps = await detectCapabilities()
      console.log("[RunAnywhere] Capabilities:", {
        crossOriginIsolated: caps.isCrossOriginIsolated,
        sharedArrayBuffer: caps.hasSharedArrayBuffer,
        webGPU: caps.hasWebGPU,
        opfs: caps.hasOPFS,
      })

      if (!caps.isCrossOriginIsolated) {
        console.warn("[RunAnywhere] WARNING: Not cross-origin isolated. Will use single-threaded mode (slower).")
      }

      console.log("[RunAnywhere] Initializing SDK...")
      log("[RunAnywhere] Initializing SDK...")
      await RunAnywhere.initialize({
        environment: "production",
        debug: true,
      })

      // Get custom WASM URLs for Chrome extension
      const cpuWasmUrl = getWasmUrl("racommons-llamacpp.js")
      const webgpuWasmUrl = getWasmUrl("racommons-llamacpp-webgpu.js")

      console.log("[RunAnywhere] SDK core initialized, registering LlamaCPP backend...")
      console.log("[RunAnywhere] Using custom WASM paths:")
      console.log("[RunAnywhere]   CPU:", cpuWasmUrl)
      console.log("[RunAnywhere]   WebGPU:", webgpuWasmUrl)

      // Register with custom WASM URLs and force CPU mode for better compatibility
      await LlamaCPP.register({
        wasmUrl: cpuWasmUrl,
        webgpuWasmUrl: webgpuWasmUrl,
        acceleration: "cpu", // Use CPU mode for better compatibility in extension context
      })

      initialized = true
      console.log("[RunAnywhere] SDK initialized successfully with LlamaCPP backend")
      log("[RunAnywhere] SDK initialized successfully")
      return true
    } catch (err) {
      console.error("[RunAnywhere] Failed to initialize SDK:", err)
      console.error("[RunAnywhere] Error details:", {
        name: (err as Error)?.name,
        message: (err as Error)?.message,
        stack: (err as Error)?.stack,
      })
      logError("[RunAnywhere] Failed to initialize SDK:", err)
      initialized = false
      initPromise = null
      return false
    }
  })()

  return initPromise
}

export function isRunAnywhereReady(): boolean {
  return initialized
}
