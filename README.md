# Kortex - Context Aware Browsing Extension

A Chrome extension that automatically captures and organizes browsing sessions into a personal knowledge management system with ML-powered semantic search and knowledge graph visualization.

Kortex is local-first by design: it stores browsing context on-device and does not require accounts or cloud sync.

## Key Features

### On-Device AI Intelligence
- Text Generation: RunAnywhere SDK brings large language model capabilities directly to your browser
- Smart Summarization: Automatically summarize browsing sessions and content with local LLM inference
- Privacy-Preserving: All AI processing runs on-device via WebAssembly without cloud dependencies
- Semantic Search: Find pages by meaning, not just keywords, using neural embeddings

### Knowledge Management
- Visual Knowledge Graph: See how browsing topics connect and cluster over time
- Intelligent Clustering: ML-powered Louvain algorithm groups related pages automatically
- Session Intelligence: Auto-detect projects and research sessions from browsing patterns
- Multi-Layer Search: Three-tier search system (keyword search -> semantic search -> ML-ranked results)

### Privacy First
- 100% Local Processing: No data sent to external servers or cloud services
- On-Device ML: LLM inference runs in WebAssembly in your browser
- No Account Required: Works completely offline after initial model download
- Blocklist Control: Exclude sensitive domains from capture

---

## Table of Contents

* [Prerequisites](#prerequisites)
* [Setup Instructions](#setup-instructions)
* [Build Instructions](#build-instructions)
* [Run Instructions](#run-instructions)
* [Architecture Overview](#architecture-overview)
* [Project Structure](#project-structure)
* [Technology Stack](#technology-stack)
* [How the ML Systems Work](#how-the-ml-systems-work)
* [Data Flow](#data-flow)
* [Privacy & Data](#privacy--data)
* [Performance Notes](#performance-notes)
* [MV3 Architecture](#mv3-architecture)
* [Contributing](#contributing)
* [License](#license)

---

## Prerequisites

Before you begin, ensure you have installed:

- Node.js: v18.0.0 or higher
- pnpm (recommended) or npm
- Chrome Browser: v120 or higher
- Git: For version control

---

## Setup Instructions

### 1. Clone the Repository

```bash
git clone https://github.com/kortex-ai/kortex.git
cd kortex
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Verify Installation

```bash
pnpm list
```

---

## Build Instructions

### Development Build (with hot reload)

Build the extension in development mode with automatic recompilation:

```bash
pnpm dev
```

Output: `build/chrome-mv3-dev/`

### Production Build

Create an optimized production bundle:

```bash
pnpm build
```

Output: `build/chrome-mv3-prod/`

---

## Run Instructions

### Load Extension in Chrome

After running `pnpm build`:

1. Open Chrome and navigate to: `chrome://extensions/`
2. Enable Developer Mode (toggle in top-right corner)
3. Click Load unpacked and select: `kortex/build/chrome-mv3-prod/`
4. The Kortex icon will appear in your toolbar

### Test the Extension

1. Click the extension icon to open the popup
2. Follow onboarding steps to set up Kortex
3. Open the sidepanel from the popup or extension menu
4. Browse web pages - sessions are captured automatically
5. View your knowledge graph to see page relationships and clustering

---

## Architecture Overview

Kortex uses a layered architecture with three main components:

### Build System: Plasmo Framework
Plasmo (v0.90.5) is the build framework that handles Chrome extension compilation. It:
- Converts React components into a Manifest V3 extension
- Manages service workers, content scripts, and sidepanels
- Handles automatic bundling and asset management
- Provides hot reload during development

**What Plasmo does NOT do:** It has zero involvement in AI/ML. It purely handles building and packaging the extension.

### Semantic AI: Transformers.js + ONNX Runtime
Transformers.js enables semantic understanding through embeddings:

- Converts page titles into 384-dimensional vectors representing meaning
- Uses All-MiniLM-L6-v2 model (25MB)
- Powers semantic search by finding pages with similar meaning vectors
- Clusters related pages using cosine similarity + Louvain algorithm
- ONNX Runtime backend compiled to WebAssembly for browser execution

**What Transformers.js does:** Discriminative AI - understanding and categorizing existing content.

### Generative AI: RunAnywhere SDK + llama.cpp
RunAnywhere SDK enables text generation directly in the browser:

- Runs TinyLlama-1.1B model (700MB quantized) locally via WebAssembly
- Generates text summaries from prompts without cloud APIs
- Provides smart summarization of browsing sessions
- Infrastructure ready for future features (session titles, chat, insights)

**What RunAnywhere SDK does:** Generative AI - creating new text from prompts.

### Data Flow Architecture

```
User Browsing
    |
    v
Page Title Captured
    |
    +---> (Transformers.js) Convert to Embedding Vector
    |                       [0.123, 0.456, 0.789, ...]
    |
    +---> Store in IndexedDB
    |
    +---> Compare with Previous Pages (Cosine Similarity)
    |
    +---> Cluster Related Pages (Louvain Algorithm)
    |
    +---> Update Knowledge Graph
    |
    v
Display in UI: Graph Visualization + Timeline Clusters

Optional: Text Generation (RunAnywhere SDK)
User Request: "Summarize my session"
    |
    v
(RunAnywhere SDK) Run TinyLlama-1.1B Locally
    |
    v
Generate Summary: "User researched React development"
    |
    v
Display to User
```

---

## Project Structure

```
kortex/
├── src/
│   ├── popup.tsx                    # Extension popup UI
│   ├── sidepanel.tsx                # Sidepanel main interface
│   ├── style.css                    # Global CSS styles
│   │
│   ├── background/
│   │   ├── index.ts                 # Service worker (background script)
│   │   ├── embedding-engine.ts      # Transformers.js embedding generation
│   │   ├── onboardingEncoder.ts     # Batch embedding during onboarding
│   │   ├── sessionManager.ts        # Session detection and management
│   │   ├── sessionStore.ts          # IndexedDB session storage
│   │   ├── projectManager.ts        # Project management logic
│   │   ├── page-event-listeners.ts  # Tracks visited pages
│   │   ├── search-coordinator.ts    # Coordinates search operations
│   │   ├── historyImporter.ts       # Browser history import on first run
│   │   └── [other managers]         # Feature-specific managers
│   │
│   ├── lib/
│   │   ├── knowledge-graph.ts       # Graph building and clustering algorithm
│   │   ├── layer1-keyword-search.ts # Keyword-based search (Layer 1)
│   │   ├── layer2-semantic-search.ts # Embedding-based search (Layer 2)
│   │   ├── layer3-ml-ranker.ts      # ML ranking (Layer 3)
│   │   ├── context-classifier.ts    # Context understanding
│   │   ├── ai/
│   │   │   ├── runanywhere-init.ts  # RunAnywhere SDK initialization
│   │   │   ├── text-generation.ts   # Text generation and summarization
│   │   │   └── index.ts             # AI utilities exports
│   │   ├── logger.ts                # Logging utilities
│   │   └── utils.ts                 # Helper functions
│   │
│   ├── components/
│   │   ├── sidepanel/
│   │   │   ├── PopulatedState.tsx   # Main sidepanel interface
│   │   │   ├── EmptyState.tsx       # Empty state UI
│   │   │   ├── GraphPanel.tsx       # Knowledge graph visualization
│   │   │   ├── ProjectPanel.tsx     # Project management panel
│   │   │   ├── SettingsModal.tsx    # Settings interface
│   │   │   └── Analytics.tsx        # Analytics display
│   │   ├── onboarding/
│   │   │   ├── WelcomeModal.tsx     # First-time welcome screen
│   │   │   ├── WelcomeBackModal.tsx # Returning user screen
│   │   │   └── ConsentModal.tsx     # Consent modal
│   │   └── ui/                      # shadcn/ui components
│   │       ├── button.tsx
│   │       ├── checkbox.tsx
│   │       ├── dialog.tsx
│   │       └── input.tsx
│   │
│   ├── contents/
│   │   ├── indicator.tsx            # In-page notification hub
│   │   ├── consent.tsx              # Consent overlay
│   │   ├── page-capture.ts          # Page metadata capture
│   │   ├── google-search.tsx        # Google search integration
│   │   └── [other injections]       # Content scripts
│   │
│   ├── types/
│   │   ├── index.ts                 # Shared type definitions
│   │   ├── session.ts               # Session data types
│   │   ├── page-event.ts            # Page event types
│   │   ├── project.ts               # Project types
│   │   ├── focus-mode.ts            # Focus mode types
│   │   └── [other types]
│   │
│   ├── tabs/
│   │   └── graph.tsx                # Full-page graph view
│   │
│   └── derived/
│       ├── index.ts
│       └── types.ts
│
├── assets/
│   ├── kortex_logo.svg              # Main logo
│   ├── kortex_logo_dark.svg         # Dark mode logo
│   ├── icon.png                     # Extension icon
│   ├── ort-wasm*.wasm               # ONNX Runtime WASM files
│   ├── BreezeSans-Regular.ttf       # Font files
│   └── [animations and images]
│
├── build/
│   ├── chrome-mv3-dev/              # Development build (for testing)
│   └── chrome-mv3-prod/             # Production build (for submission)
│
├── .plasmo/                         # Plasmo build cache (auto-generated)
├── package.json                     # Dependencies and scripts
├── pnpm-lock.yaml                   # Dependency lock file
├── tsconfig.json                    # TypeScript configuration
├── tailwind.config.js               # Tailwind CSS configuration
├── postcss.config.js                # PostCSS configuration
├── components.json                  # shadcn/ui configuration
├── README.md                        # This file
├── RUNANYWHERE_INTEGRATION.md        # Detailed AI integration guide
└── TESTING.md                       # Testing documentation
```

---

## Technology Stack

| Component | Technology | Version | Purpose |
|-----------|-----------|---------|---------|
| Build System | Plasmo | 0.90.5 | Convert React to Chrome MV3 extension |
| Text Generation AI | RunAnywhere SDK | 0.1.0-beta.10 | On-device LLM inference (llama.cpp WASM) |
| Embedding AI | Transformers.js | 2.17.2 | Semantic embeddings and clustering |
| Embedding Backend | ONNX Runtime | 1.14.0 | WebAssembly execution for embeddings |
| UI Framework | React | 18.2.0 | Component-based user interface |
| Language | TypeScript | 5.3.3 | Type-safe development |
| Styling | Tailwind CSS + Shadcn | 3.4.19 | Modern UI design system |
| Graph Visualization | react-force-graph-2d | 1.29.0 | Knowledge graph rendering |
| State Management | Chrome Storage API | N/A | IndexedDB and local storage |
| D3 Graphics | d3-force | 3.0.0 | Force-directed graph layout |

---

## How the ML Systems Work

### Transformers.js (Embeddings & Search)

**What it does:**
Transforms text into high-dimensional vector representations that capture semantic meaning.

**Process:**
1. User visits a page (e.g., "React Hooks Tutorial")
2. Transformers.js loads All-MiniLM-L6-v2 model (25MB)
3. Page title converted to embedding: [0.234, 0.456, 0.789, ...]
4. Embeddings stored in IndexedDB

**Used for:**
- Semantic Search: Compare embedding vectors to find similar pages by meaning
- Knowledge Graph: Calculate cosine similarity between pages
- Clustering: Louvain algorithm groups pages with high similarity
- Timeline: Groups related pages into sessions

**Files:**
- `src/background/embedding-engine.ts` - Generates embeddings for page titles
- `src/background/onboardingEncoder.ts` - Batch embedding during history import
- `src/lib/layer2-semantic-search.ts` - Search using embeddings
- `src/lib/knowledge-graph.ts` - Graph clustering algorithm

**Model Details:**
- Name: All-MiniLM-L6-v2
- Size: 25MB
- Output: 384-dimensional vectors
- Speed: ~50ms per embedding
- ONNX Runtime + WebAssembly backend

### RunAnywhere SDK (Text Generation)

**What it does:**
Runs large language models locally in the browser without cloud APIs.

**Process:**
1. User requests: "Summarize my React research"
2. RunAnywhere SDK loads TinyLlama-1.1B model (~700MB, first time only)
3. Model processes prompt in WebAssembly
4. Generates summary: "User studied React hooks and state management"

**Used for:**
- Text Generation: Create custom text from prompts
- Summarization: Condense long text into summaries
- Smart Features: Future support for session titles, chat, insights

**Files:**
- `src/lib/ai/runanywhere-init.ts` - SDK initialization
- `src/lib/ai/text-generation.ts` - Text generation API
- `src/lib/ai/index.ts` - Public AI utilities

**Model Details:**
- Name: TinyLlama-1.1B-Chat
- Size: 700MB (quantized Q4_K_M format)
- Context Window: 2048 tokens
- Speed: 10-20 tokens per second
- Backend: llama.cpp (OpenAI's C++ LLM library)
- Runtime: WebAssembly in browser

### Why Two Separate ML Frameworks?

Each framework is optimized for its specific task:

| Aspect | Transformers.js | RunAnywhere SDK |
|--------|-----------------|-----------------|
| Task Type | Discriminative (understand) | Generative (create) |
| Model Type | Encoder-only transformer | Full decoder LLM |
| Best For | Classification, embedding | Text generation |
| Speed | Very fast (50ms) | Moderate (5-10s) |
| Model Size | Small (25MB) | Medium (700MB) |
| Memory | ~100MB | ~1GB |
| Use in Kortex | Always active | Ready to use |

---

## Data Flow

### Page Visit Flow

```
1. User visits webpage
   |
2. Content script captures page metadata
   ├─ Title: "React Hooks Tutorial"
   ├─ URL: https://react.org/...
   ├─ Timestamp: 2026-03-23T10:30:00Z
   └─ Domain: react.org
   |
3. Background service worker receives data
   |
4. Generate Embedding (Transformers.js)
   ├─ Input: "React Hooks Tutorial"
   ├─ All-MiniLM-L6-v2 model
   └─ Output: [0.234, 0.456, 0.789, ...]
   |
5. Store in IndexedDB
   ├─ Page metadata
   ├─ Embedding vector
   ├─ Session information
   └─ User settings
   |
6. Calculate Similarity (Cosine Distance)
   ├─ Compare with all previous pages
   └─ Find similar pages threshold > 0.35
   |
7. Update Knowledge Graph
   ├─ Add node for new page
   ├─ Create edges to similar pages
   ├─ Run Louvain clustering
   └─ Identify topic clusters
   |
8. Broadcast update to UI
   └─ Sidepanel updates graph visualization
```

### Search Flow

```
User searches: "React performance"
   |
   v
Layer 1: Keyword Search (Fast)
   ├─ Split into keywords: ["react", "performance"]
   ├─ Match against page titles and domains
   └─ Return: [matches sorted by relevance]
   |
   v (if Layer 1 insufficient)
Layer 2: Semantic Search (Transformers.js)
   ├─ Generate embedding for query
   ├─ Compare with all page embeddings
   ├─ Calculate cosine similarity
   └─ Return: [pages sorted by semantic similarity]
   |
   v (optional, advanced)
Layer 3: ML Ranking (ML Ranker)
   ├─ Re-rank results using context
   ├─ Consider user behavior, click history
   └─ Return: [results sorted by predicted relevance]
   |
   v
Display to user
```

### Text Generation Flow

```
User requests: "Summarize my session"
   |
   v
Check RunAnywhere SDK Status
   ├─ If not initialized: Initialize SDK
   └─ Register llama.cpp backend
   |
   v
Check if Model is Loaded
   ├─ If not loaded: Download TinyLlama-1.1B (~700MB, once only)
   ├─ Cache in browser storage
   └─ Load into memory (~1GB)
   |
   v
Create Summarization Prompt
   ├─ Input: List of pages visited
   ├─ Template: "Summarize the following browsing session in 2-3 sentences..."
   └─ Format as chat messages
   |
   v
Generate Text (TinyLlama-1.1B)
   ├─ Run inference in WebAssembly
   ├─ Process tokens one at a time
   └─ Generated: "User researched React development and performance optimization"
   |
   v
Return to User
   └─ Display summary in UI
```

---

## Privacy & Data

Kortex stores browsing context, not content.

### What is Stored

- Page metadata (URL, title, domain) with timestamps
- Browsing session structure and duration
- Embeddings (mathematical vector representations of titles)
- Search queries (for learning user preferences)
- User settings and feature state
- Project definitions and labels

### What is NOT Stored

- Form inputs or passwords
- Full page HTML or content
- Images or media
- Cookies or authentication tokens
- Any data from sensitive domains (configurable)

### Privacy Controls

- Manage blocklist in Settings to exclude domains
- All data persists locally in IndexedDB
- Clear history from Chrome Settings deletes Kortex data
- No telemetry or analytics sent anywhere
- No cloud sync or accounts

### Data Lifecycle

1. Data captured in IndexedDB (local browser storage)
2. User can view/manage from extension UI
3. User can delete specific sessions or clear all
4. Uninstalling extension removes all stored data

---

## Performance Notes

### Embedding Generation (Transformers.js)

- First run: Model downloads ~25MB (1-2 minutes)
- Subsequent runs: Model loads from cache (~5-10 seconds)
- Per-page embedding: ~50ms
- Batch embedding (onboarding): 10-100 pages/minute depending on hardware

### Text Generation (RunAnywhere SDK)

- First run: Model downloads ~700MB (5-10 minutes on good connection)
- Subsequent runs: Model loads from cache (~10-30 seconds)
- Generation speed: 10-20 tokens per second
- Memory usage during generation: ~1GB RAM

### Knowledge Graph

- Graph update latency: <100ms for typical sessions
- Clustering algorithm: O(n log n) where n is number of pages
- Visualization: WebGL accelerated via react-force-graph-2d
- Max performant pages: 500-1000 nodes shown at once

### Browser Resources

- Minimum RAM: 2GB
- Storage needed: 1GB for models + session data
- CPU: Modern multi-core recommended
- Network: Only needed for initial model downloads

---

## MV3 Architecture

Kortex is built as a Manifest V3 extension, which has important constraints and implementations:

### Service Worker (Background Script)

- No persistent background page
- May be suspended and restarted by Chrome
- No DOM access
- All state persisted to IndexedDB for survival across restarts
- Message-passing for communication with content scripts

### Content Scripts

- Run in page context but isolated
- Cannot access page DOM directly for performance
- Use messaging to communicate with service worker
- Cannot run on restricted pages (chrome://, edge://, extension pages)

### Sidepanel

- New MV3 feature for persistent side UI
- Opens from popup or extension menu
- Persistent across tab switches
- Full React component support

### WASM Asset Management

- WASM files stored in assets/ folder
- Referenced via chrome.runtime.getURL() for proper loading
- Single-threaded execution for MV3 compliance
- No WebGPU/WebNN accelerators (not supported in service workers)

### Security & Isolation

- Content scripts isolated from page scripts
- Message validation on all IPC
- No external script injection
- Content Security Policy enforced

---

## Contributing

Contributions are welcome. Please:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

For development setup and guidelines, see CONTRIBUTING.md

---

## License

MIT License - see LICENSE file for details

Built by Team Aegis, Thapar University
