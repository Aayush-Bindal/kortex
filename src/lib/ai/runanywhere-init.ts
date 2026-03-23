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
      console.log("[RunAnywhere] SDK core initialized, registering LlamaCPP backend...")
      await LlamaCPP.register()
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
