import { RunAnywhere } from "@runanywhere/web"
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
  if (initialized) return true
  if (initPromise) return initPromise

  initPromise = (async () => {
    try {
      log("[RunAnywhere] Initializing SDK...")
      await RunAnywhere.initialize({
        environment: "production",
        debug: false,
      })
      await LlamaCPP.register()
      initialized = true
      log("[RunAnywhere] SDK initialized successfully")
      return true
    } catch (err) {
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
