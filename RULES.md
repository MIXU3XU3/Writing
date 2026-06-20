# RULES.md — AI Document Operating System
## Engineering Contract · Architecture Contract · Behavior Contract

> **STATUS:** Living document. Every engineer (human or AI) MUST read this before touching any code.
> **Last Updated:** 2026-05-24
> **Project:** LuminaDoc — AI Academic Word Processor

---

## SECTION 0 — PROJECT VISION

### What This Is
LuminaDoc is NOT a text editor.
LuminaDoc is a **Document Operating System** — the fusion of:
- Microsoft Word (formatting power)
- Google Docs (cloud-first UX)
- Notion AI (intelligent writing)
- Zotero/Mendeley (citation management)
- Grammarly (inline AI writing assistance)
- ChatGPT (conversational AI)

### The Golden Rule
> **Every feature must be: modular, undoable, AI-readable, export-aware, and transaction-safe.**

---

## SECTION 1 — ARCHITECTURE RULES

### 1.1 Core Architecture Flow
```
USER ACTION
  → TOOLBAR / KEYBOARD / SLASH COMMAND
  → COMMAND REGISTRY
  → PROSEMIRROR TRANSACTION
  → DOCUMENT JSON STATE (Zustand)
  → RENDER UI
  → SYNC TOOLBAR STATE
  → SYNC EXPORT ENGINE
  → SYNC AI CONTEXT
```

### 1.2 Non-Negotiable Architecture Rules

| Rule | Description |
|------|-------------|
| **NO direct DOM manipulation** | Never touch `document.querySelector`, `el.style.X` directly |
| **NO raw HTML injection** | Never use `insertContent('<b>text</b>')` from AI output |
| **NO hardcoded toolbar** | Every toolbar button must come from `toolbarConfig` array |
| **NO tightly coupled AI** | AI must talk to editor via Command Registry only |
| **NO monolithic components** | Max 200 lines per component file |
| **NO inline logic in JSX** | All handlers must be named functions, never `onClick={() => doX()}` in JSX |
| **ALL state in Zustand** | No scattered `useState` across components for shared state |
| **ALL commands undoable** | Every editor action must go through ProseMirror transaction |

### 1.3 System Layers

```
┌─────────────────────────────────────────────────────┐
│  LAYER 5: UI Layer (React Components)               │
│  Toolbar, Panels, Popups, Modals                    │
├─────────────────────────────────────────────────────┤
│  LAYER 4: Command Layer (Command Registry)          │
│  commandRegistry/bold, italic, cite, export...      │
├─────────────────────────────────────────────────────┤
│  LAYER 3: State Layer (Zustand Stores)              │
│  editorStore, aiStore, citationStore, docStore      │
├─────────────────────────────────────────────────────┤
│  LAYER 2: Editor Core (Tiptap / ProseMirror)        │
│  Schema, Nodes, Marks, Transactions, Extensions     │
├─────────────────────────────────────────────────────┤
│  LAYER 1: Services Layer (API Clients)              │
│  groqService, crossrefService, exportService        │
└─────────────────────────────────────────────────────┘
```

---

## SECTION 2 — FOLDER STRUCTURE RULES

### 2.1 Required Structure
```
src/
├── app/                          # Next.js App Router
│   ├── page.tsx                  # Root page — ONLY renders <WorkspaceLayout />
│   ├── layout.tsx                # Root layout
│   └── api/
│       ├── chat/route.ts         # AI chat endpoint
│       ├── search/route.ts       # CrossRef search endpoint
│       ├── upload/route.ts       # PDF upload + parse endpoint
│       ├── export/route.ts       # DOCX/PDF export endpoint
│       └── ai-transform/route.ts # AI command transform endpoint (NEW)
│
├── components/                   # Pure UI components
│   ├── layout/
│   │   ├── WorkspaceLayout.tsx   # Main 3-panel layout
│   │   ├── LibraryPanel.tsx      # Left panel
│   │   └── ChatPanel.tsx         # Right panel
│   ├── ui/                       # Reusable primitives
│   │   ├── Button.tsx
│   │   ├── Tooltip.tsx
│   │   └── Badge.tsx
│   └── paper/
│       └── PaperCard.tsx
│
├── editor/                       # Editor system (core concern)
│   ├── core/
│   │   ├── EditorInstance.tsx    # Tiptap editor setup
│   │   └── schema.ts             # ProseMirror schema definitions
│   ├── commands/
│   │   ├── index.ts              # Command Registry (central export)
│   │   ├── formatting.ts         # bold, italic, underline, strike...
│   │   ├── paragraph.ts          # align, indent, heading, list...
│   │   ├── insert.ts             # table, image, link, pageBreak...
│   │   ├── citation.ts           # insertCitation, updateCitation...
│   │   └── export.ts             # exportDocx, exportPdf...
│   ├── extensions/
│   │   ├── CitationNode.ts       # Custom Tiptap node for citations
│   │   ├── SlashCommands.ts      # "/" slash command extension
│   │   ├── GhostText.ts          # AI autocomplete ghost text
│   │   └── TrackChanges.ts       # Track changes extension
│   ├── toolbar/
│   │   ├── toolbarConfig.ts      # ALL toolbar button definitions
│   │   ├── RibbonBar.tsx         # Ribbon container
│   │   ├── RibbonTab.tsx         # Single tab content
│   │   └── RibbonButton.tsx      # Single button component
│   └── ai/
│       ├── aiCommandBridge.ts    # Translates AI output → Commands
│       ├── aiContextBuilder.ts   # Builds context payload for AI
│       └── inlineAiMenu.tsx      # Floating AI menu on selection
│
├── store/                        # Zustand state management
│   ├── editorStore.ts            # Editor state (selection, activeMarks)
│   ├── documentStore.ts          # Document metadata, content JSON
│   ├── aiStore.ts                # AI chat history, loading states
│   ├── citationStore.ts          # Citation registry, bibliography
│   ├── libraryStore.ts           # Papers, search results, saved sources
│   └── uiStore.ts                # Toolbar tab, panels, modals
│
├── services/                     # External API clients
│   ├── groqService.ts            # Groq AI API calls
│   ├── crossrefService.ts        # CrossRef paper search
│   └── pdfService.ts             # PDF parsing utilities
│
├── types/                        # Shared TypeScript types
│   ├── document.types.ts
│   ├── citation.types.ts
│   ├── ai.types.ts
│   └── toolbar.types.ts
│
└── lib/                          # Pure utility functions
    ├── citationFormatter.ts      # APA/MLA/IEEE/Chicago/Harvard/Vancouver
    ├── debounce.ts               # Auto-save debounce utility
    └── sanitize.ts               # HTML/content sanitizer
```

### 2.2 File Rules
- Max **200 lines** per component file
- Max **100 lines** per utility/service file
- Each file must have **one clear responsibility**
- No circular dependencies between layers

---

## SECTION 3 — STATE MANAGEMENT RULES

### 3.1 Zustand Store Architecture

#### `editorStore.ts`
```typescript
interface EditorStore {
  // Read-only mirror of ProseMirror state
  activeMarks: string[]          // ['bold', 'italic']
  activeNode: string             // 'heading', 'paragraph'
  activeNodeAttrs: object        // { level: 1 }
  selectionEmpty: boolean
  selectionText: string
  cursorPosition: number
  wordCount: number
  // Actions
  syncFromEditor: (editor: Editor) => void
}
```

#### `documentStore.ts`
```typescript
interface DocumentStore {
  id: string
  title: string
  content: JSONContent           // Tiptap JSON, NOT HTML
  language: 'id' | 'en'
  citationStyle: CitationStyle
  fontSize: number
  fontFamily: string
  pageSize: 'A4' | 'Letter'
  margins: { top: number, bottom: number, left: number, right: number }
  createdAt: Date
  updatedAt: Date
  autoSaveStatus: 'saved' | 'saving' | 'unsaved'
  // Actions
  setTitle: (title: string) => void
  setContent: (content: JSONContent) => void
  triggerAutoSave: () => void
}
```

#### `citationStore.ts`
```typescript
interface CitationStore {
  citations: Citation[]          // Registry of ALL citations in document
  bibliography: BibEntry[]       // Auto-generated, never manually set
  citationStyle: CitationStyle
  // Actions
  addCitation: (paper: Paper) => Citation
  removeCitation: (id: string) => void
  setCitationStyle: (style: CitationStyle) => void
  regenerateBibliography: () => void  // Called automatically on any change
}
```

#### `aiStore.ts`
```typescript
interface AIStore {
  chatHistory: ChatMessage[]
  isLoading: boolean
  inlineMode: 'idle' | 'loading' | 'showing'
  inlineResult: AICommandResult | null
  ghostText: string
  // Actions
  sendMessage: (message: string, context: AIContext) => Promise<void>
  executeInlineAI: (action: AIAction, selection: string) => Promise<void>
  acceptGhostText: () => void
  dismissGhostText: () => void
}
```

### 3.2 State Rules
- **Toolbar never reads from component state** — only from `editorStore`
- **Bibliography never edited manually** — always regenerated from `citationStore.citations`
- **Document content stored as JSON** — never as HTML string
- **AI state is isolated** — `aiStore` never imports from `editorStore` directly

---

## SECTION 4 — TOOLBAR RULES

### 4.1 Toolbar Config Structure
Every toolbar button MUST be defined in `toolbarConfig.ts` as:

```typescript
interface ToolbarItem {
  id: string                     // Unique ID: 'bold', 'align-left'
  label: string                  // Human label: 'Bold'
  icon: LucideIcon
  category: ToolbarCategory      // 'font' | 'paragraph' | 'insert' | etc.
  tab: RibbonTab                 // 'home' | 'insert' | 'design' | etc.
  shortcut?: string              // 'Ctrl+B'
  command: string                // Key in CommandRegistry: 'toggleBold'
  activeState?: (editor: Editor) => boolean
  disabledState?: (editor: Editor) => boolean
  type: 'button' | 'toggle' | 'dropdown' | 'input' | 'divider'
}
```

### 4.2 Toolbar Synchronization Rules
- Toolbar reads `editorStore.activeMarks` — NEVER its own useState
- Bold button active = `editorStore.activeMarks.includes('bold')`
- Heading button active = `editorStore.activeNode === 'heading'`
- Every time editor state changes → `editorStore.syncFromEditor(editor)` is called
- This sync happens on every ProseMirror `transaction`

### 4.3 Toolbar Rendering Rule
```typescript
// ✅ CORRECT — data-driven
toolbarConfig
  .filter(tool => tool.tab === activeTab)
  .map(tool => <RibbonButton key={tool.id} tool={tool} />)

// ❌ WRONG — hardcoded
<button onClick={() => editor.chain().focus().toggleBold().run()}>Bold</button>
```

---

## SECTION 5 — COMMAND RULES

### 5.1 Command Registry Pattern
All editor actions MUST be registered in `editor/commands/index.ts`:

```typescript
export const commandRegistry: CommandRegistry = {
  // Formatting
  toggleBold:    (editor) => editor.chain().focus().toggleBold().run(),
  toggleItalic:  (editor) => editor.chain().focus().toggleItalic().run(),
  toggleUnderline: (editor) => editor.chain().focus().toggleUnderline().run(),

  // Paragraph
  setAlignLeft:  (editor) => editor.chain().focus().setTextAlign('left').run(),
  setHeading1:   (editor) => editor.chain().focus().toggleHeading({ level: 1 }).run(),

  // Citation
  insertCitation: (editor, params) => CitationCommand.insert(editor, params),

  // Export
  exportDocx:    (_, params) => ExportCommand.toDocx(params),
  exportPdf:     (_, params) => ExportCommand.toPdf(params),
}

// Execution
export function executeCommand(id: string, editor: Editor, params?: unknown) {
  const command = commandRegistry[id]
  if (!command) throw new Error(`Command "${id}" not found in registry`)
  return command(editor, params)
}
```

### 5.2 Command Rules
- Every command must be **undoable** via ProseMirror history
- Every command must be **reachable** from: toolbar, keyboard shortcut, slash command, AI
- AI NEVER calls editor methods directly — AI calls `executeCommand()`
- Commands NEVER manipulate DOM — they only dispatch ProseMirror transactions

---

## SECTION 6 — TIPTAP / PROSEMIRROR RULES

### 6.1 Extension Rules
- Use `StarterKit` as base — do NOT duplicate its extensions
- Custom nodes MUST extend `Node.create()` — not inserted as raw HTML
- Marks MUST extend `Mark.create()` — not inline styles

### 6.2 Content Rules
```typescript
// ✅ CORRECT — JSON-based
editor.chain().focus().insertContent({
  type: 'citation',
  attrs: { id: 'cite-001', style: 'APA' },
  content: [{ type: 'text', text: '(Smith, 2024)' }]
}).run()

// ❌ WRONG — raw HTML from AI
editor.chain().focus().insertContent('<span class="cite">(Smith, 2024)</span>').run()
```

### 6.3 Document Tree Rules
- Document stored as `JSONContent` (Tiptap format) — never as HTML
- Every node type must be in the ProseMirror schema
- Citations are **custom nodes** — not plain text
- Bibliography is a **special block node** — auto-rendered, not editable directly

### 6.4 Transaction Rules
- All changes via `editor.chain()...run()` — never direct state mutation
- History (undo/redo) is automatic via ProseMirror's history plugin
- Font size changes via CSS variable on editor DOM class — not `el.style.fontSize`

---

## SECTION 7 — AI RULES

### 7.1 AI Must NEVER
- Inject HTML directly into editor
- Call `editor.chain()` directly from AI service
- Return raw string and hope the caller handles it

### 7.2 AI Must ALWAYS
- Return structured `AICommandResult` object
- Route output through `aiCommandBridge.ts`
- Use the `executeCommand()` API

### 7.3 AI Input Format (Context Payload)
```typescript
interface AIContext {
  documentJSON: JSONContent        // Full document tree
  selectedText: string             // Currently selected text
  cursorNodeType: string           // 'heading' | 'paragraph' | etc.
  activeMarks: string[]            // ['bold', 'italic']
  citations: Citation[]            // Active citations
  citationStyle: CitationStyle
  writingStyle: 'academic' | 'casual'
  language: 'id' | 'en'
  recentContext: string            // Last 500 chars before cursor
}
```

### 7.4 AI Output Format (Command Result)
```typescript
interface AICommandResult {
  type: 'insert' | 'replace' | 'transform' | 'chat'
  commands?: Array<{
    command: string                // Key in CommandRegistry
    params?: unknown
  }>
  insertions?: Array<{
    position: number               // ProseMirror position
    content: JSONContent           // Structured content, NOT HTML
  }>
  transformations?: Array<{
    from: number
    to: number
    mark?: string
    replace?: JSONContent
  }>
  chatReply?: string               // For chat mode only
}
```

### 7.5 AI Modes
| Mode | Trigger | Output Type |
|------|---------|-------------|
| **Chat** | Chat panel input | `chatReply` |
| **Inline Rewrite** | Select text → AI menu → Rewrite | `transformations` |
| **Inline Improve** | Select text → AI menu → Improve | `transformations` |
| **Inline Formalize** | Select text → AI menu → Formalize | `transformations` |
| **Inline Expand** | Select text → AI menu → Expand | `insertions` |
| **Inline Shorten** | Select text → AI menu → Shorten | `transformations` |
| **Ghost Text** | User typing → pause → AI suggests | `insertions` (pending) |
| **Search** | `/cari [topic]` in chat | External CrossRef call |

### 7.6 Ghost Text Rules
- Ghost text shown as `opacity-40` text after cursor
- User presses `Tab` → accept ghost text → `executeCommand('insertGhostText')`
- User presses `Escape` or types → dismiss ghost text
- Ghost text request is debounced 800ms after user stops typing
- Ghost text NEVER fires if selection is not empty

---

## SECTION 8 — CITATION RULES

### 8.1 Citation Node
Citation in document is a **Tiptap custom node**:
```typescript
// What it looks like in document JSON
{
  type: 'citation',
  attrs: {
    id: 'cite-uuid-001',
    doi: '10.1000/xyz123',
    style: 'APA'
  },
  content: [{ type: 'text', text: '(Smith et al., 2024)' }]
}
```

### 8.2 Citation Registry Flow
```
User clicks "Cite" on a paper
  → addCitation(paper) called on citationStore
  → Citation gets unique ID
  → executeCommand('insertCitation', { id, paper })
  → Citation node inserted in document
  → citationStore.regenerateBibliography() called
  → Bibliography block in document auto-updates
```

### 8.3 Bibliography Rules
- Bibliography NEVER typed manually
- Bibliography is a **locked node** — user cannot edit it directly
- When `citationStyle` changes → all citation nodes rerender + bibliography regenerates
- When citation deleted from document → citationStore detects orphan → removes from registry → regenerates bibliography
- Duplicate DOIs are deduplicated automatically

### 8.4 Citation Style Support
| Style | Inline Format | Bibliography Format |
|-------|--------------|---------------------|
| APA | (Smith et al., 2024) | Smith, J. (2024). Title. *Journal*. DOI |
| MLA | (Smith 45) | Smith, John. "Title." *Journal*, 2024. |
| IEEE | [1] | [1] J. Smith, "Title," *Journal*, 2024. |
| Chicago | (Smith 2024) | Smith, John. "Title." *Journal* (2024). |
| Harvard | (Smith, 2024) | Smith, J. (2024) 'Title', *Journal*. |
| Vancouver | [1] | 1. Smith J. Title. Journal. 2024. |

---

## SECTION 9 — EXPORT RULES

### 9.1 Export Flow
```
executeCommand('exportDocx')
  → documentStore.content (JSONContent)
  → ExportEngine.parseDocumentTree(content)
  → Map each node to DOCX equivalent
  → Inject bibliography from citationStore
  → Generate file buffer
  → Trigger browser download
```

### 9.2 Node → DOCX Mapping
| Document Node | DOCX Equivalent |
|--------------|-----------------|
| `heading (level 1)` | Heading 1 style |
| `heading (level 2)` | Heading 2 style |
| `paragraph` | Normal style |
| `bold mark` | Bold run |
| `italic mark` | Italic run |
| `citation node` | Inline citation text |
| `bibliography node` | Bibliography section |
| `table` | DOCX Table |
| `image` | Embedded image |
| `hardBreak` | Page break |

### 9.3 Export Rules
- Export reads from **document JSON** — NOT from editor HTML
- Export NEVER uses `editor.getHTML()` as source of truth
- PDF export uses print CSS — `@media print` — not puppeteer
- Bibliography is always appended at the end automatically

---

## SECTION 10 — AUTO-SAVE RULES

### 10.1 Auto-Save Flow
```
User types
  → ProseMirror transaction fires
  → documentStore.setContent(editor.getJSON()) called
  → debounce(2000ms) resets
  → After 2s silence → documentStore.triggerAutoSave()
  → Save to localStorage (Phase 1) / Database (Phase 2)
  → documentStore.autoSaveStatus = 'saved'
```

### 10.2 Auto-Save Rules
- Debounce: 2000ms (2 seconds after last keystroke)
- Storage: `localStorage` key = `luminadoc-doc-{id}`
- Never block the UI — save is async and silent
- Show "Saving..." indicator during save, "Saved" after

---

## SECTION 11 — HISTORY RULES

### 11.1 Undo/Redo
- Use ProseMirror's built-in history plugin (via StarterKit)
- `Ctrl+Z` = undo last transaction
- `Ctrl+Y` or `Ctrl+Shift+Z` = redo

### 11.2 Version Snapshots (Phase 2)
- Snapshot saved every 5 minutes automatically
- Snapshot = full `documentStore.content` (JSON) + timestamp
- Max 20 snapshots stored in localStorage
- User can restore any snapshot via History panel

---

## SECTION 12 — SLASH COMMAND RULES

### 12.1 Trigger
- User types `/` at start of line → slash menu appears
- User types `/head` → filters to heading commands
- User presses `Escape` → dismisses menu
- User presses `Enter` or clicks → executes command

### 12.2 Available Slash Commands
| Command | Action |
|---------|--------|
| `/heading1` | Toggle Heading 1 |
| `/heading2` | Toggle Heading 2 |
| `/table` | Insert 3x3 table |
| `/cite` | Open citation search |
| `/rewrite` | AI rewrite selection |
| `/summarize` | AI summarize selection |
| `/expand` | AI expand selection |
| `/formalize` | AI formalize selection |
| `/code` | Insert code block |
| `/hr` | Insert horizontal line |
| `/pagebreak` | Insert page break |
| `/todo` | Insert checklist |

---

## SECTION 13 — UI / UX RULES

### 13.1 Layout Rules
- **3-panel layout**: Library (left) | Editor (center) | AI Chat (right)
- Library panel: **256px** fixed width
- Chat panel: **288px** fixed width
- Editor: **flex-1** fills remaining space
- All panels must be individually scrollable

### 13.2 Color System
| Token | Value | Usage |
|-------|-------|-------|
| `brand-primary` | `#2B579A` | Title bar, active states, buttons |
| `brand-light` | `#EEF2FF` | Hover states, active backgrounds |
| `text-primary` | `#1D1D1F` | Main content |
| `text-secondary` | `#6B7280` | Labels, hints |
| `surface-base` | `#F3F3F3` | Toolbar, backgrounds |
| `surface-paper` | `#FFFFFF` | Document canvas |

### 13.3 Component Rules
- All buttons must have `title` attribute (tooltip)
- All interactive elements must have keyboard focus state
- Loading states must show spinner, not nothing
- Error states must show readable message
- Empty states must show helpful hint

### 13.4 Inline AI Menu Actions (on text selection)
Must show these options in order:
1. **Rewrite** — completely rewrite the selection
2. **Improve** — improve quality without changing meaning
3. **Formalize** — make more academic/formal
4. **Shorten** — make more concise
5. **Expand** — add more detail
6. **Translate** — translate to EN/ID
7. **Cite** — find citation for this claim
8. **Explain** — explain what this means

---

## SECTION 14 — PERFORMANCE RULES

- Toolbar component must be **memoized** with `React.memo`
- Toolbar state reads from Zustand — never causes full re-render of editor
- PaperCard components must be memoized
- Library list must use **virtual scrolling** if > 50 items (Phase 2)
- AI requests must be **cancellable** (AbortController)
- Document JSON save is debounced — not on every keystroke

---

## SECTION 15 — SECURITY RULES

- All AI output must go through `sanitize.ts` before any display
- CrossRef API called from server-side only (API route) — not from browser
- Groq API key NEVER exposed to client — always via `process.env` on server
- PDF uploads: validate MIME type + max 10MB on server
- No `dangerouslySetInnerHTML` anywhere
- All user inputs sanitized before sending to AI

---

## SECTION 16 — CODING STYLE RULES

### 16.1 TypeScript Rules
- Strict mode enabled (`"strict": true` in tsconfig)
- No `any` types — use `unknown` and narrow
- All props must have explicit TypeScript interfaces
- No `// eslint-disable` without written justification

### 16.2 Naming Conventions
| Thing | Convention | Example |
|-------|-----------|---------|
| Components | PascalCase | `RibbonButton.tsx` |
| Hooks | camelCase + `use` prefix | `useEditorSync.ts` |
| Stores | camelCase + `Store` suffix | `citationStore.ts` |
| Services | camelCase + `Service` suffix | `groqService.ts` |
| Commands | camelCase verbs | `toggleBold`, `insertCitation` |
| Types | PascalCase + `.types.ts` | `Citation` in `citation.types.ts` |
| Constants | SCREAMING_SNAKE | `MAX_FILE_SIZE_MB` |

### 16.3 Import Order
```typescript
// 1. External packages
import React from 'react'
import { useEditor } from '@tiptap/react'

// 2. Internal: types
import type { Citation } from '@/types/citation.types'

// 3. Internal: stores
import { useCitationStore } from '@/store/citationStore'

// 4. Internal: services
import { crossrefService } from '@/services/crossrefService'

// 5. Internal: components
import { PaperCard } from '@/components/paper/PaperCard'
```

---

## SECTION 17 — CURRENT CODEBASE AUDIT

### 17.1 What Exists (Preserve & Migrate)
| Item | Status | Action |
|------|--------|--------|
| API `/api/chat` | ✅ Working | Keep, move logic to `groqService.ts` |
| API `/api/search` | ✅ Working | Keep, move to `crossrefService.ts` |
| API `/api/upload` | ✅ Working | Keep, move to `pdfService.ts` |
| API `/api/export` | ✅ Working | Keep, enhance with JSON tree |
| Ribbon toolbar | ⚠️ Hardcoded | Migrate to `toolbarConfig.ts` |
| Citation format functions | ⚠️ In page.tsx | Move to `lib/citationFormatter.ts` |
| PaperCard component | ⚠️ In page.tsx | Extract to `components/paper/PaperCard.tsx` |
| All useState in page.tsx | ❌ Scattered | Migrate to Zustand stores |

### 17.2 Known Technical Debt
| Debt | Severity | Fix |
|------|----------|-----|
| `page.tsx` is 1022 lines | 🔴 Critical | Decompose into modules |
| Font size via `el.style.fontSize` | 🔴 Critical | Use CSS variable + ProseMirror extension |
| `UnderlineExt` imported from wrong package | 🔴 Critical | Fix to `@tiptap/extension-underline` |
| AI injects raw HTML via `insertContent()` | 🔴 Critical | Route through `aiCommandBridge.ts` |
| No Zustand installed | 🟠 High | Install + create stores |
| No slash commands | 🟠 High | Build `SlashCommands.ts` extension |
| No ghost text | 🟡 Medium | Build `GhostText.ts` extension |
| No auto-save | 🟡 Medium | Build with debounce |
| Bibliography is manual text | 🟠 High | Build `CitationNode` + auto-bibliography |
| No command registry | 🔴 Critical | Build `commandRegistry/index.ts` |
| Toolbar not synced with editor state | 🟠 High | `editorStore.syncFromEditor()` |
| `document.execCommand('cut/copy')` deprecated | 🟠 High | Replace with Clipboard API |

---

## SECTION 18 — DEVELOPMENT WORKFLOW

### 18.1 Before Writing Any Code
1. Read RULES.md (this file)
2. Check Section 17.2 — are you fixing existing debt or adding new feature?
3. Identify which Layer your change belongs to (Section 1.3)
4. Identify which Store your state belongs to (Section 3)
5. Identify which Command your action should be (Section 5)

### 18.2 Development Phases
| Phase | Tasks | Status |
|-------|-------|--------|
| **Phase A** | Folder structure + Zustand setup | ✅ DONE |
| **Phase B** | Command Registry + Toolbar Config | ✅ DONE |
| **Phase C** | AI Inline 3 modes + aiCommandBridge | ✅ DONE |
| **Phase D** | Citation Node + Auto-Bibliography | ✅ DONE |
| **Phase E** | Auto-save + Version History | ✅ DONE |
| **Phase F** | DOCX Export from JSON tree | ✅ DONE |
| **Phase G** | Slash Commands + Ghost Text | ✅ DONE |
| **Phase H** | Comments + Track Changes | ✅ DONE |

### 18.3 Per-Feature Checklist
Before marking a feature as done:
- [ ] Component < 200 lines
- [ ] No `any` TypeScript types
- [ ] State in correct Zustand store
- [ ] Action goes through Command Registry
- [ ] Undo/redo works
- [ ] App still runs (`npm run dev` no errors)
- [ ] TypeScript compiles (`npx tsc --noEmit` = 0 errors)

---

## SECTION 19 — WHAT CLAUDE MUST DO BEFORE EVERY CODING SESSION

1. **Read this file** (RULES.md)
2. **Read the relevant section** for the feature being built
3. **Check Section 17** — is there existing debt in this area?
4. **Ask the user** if any rule creates a conflict
5. **Never skip the architecture** for the sake of speed
6. **Always keep the app runnable** after every change

---

## SECTION 20 — SINGLE SOURCE OF TRUTH DECLARATION

> This RULES.md is the **highest authority** in this codebase.
> If code conflicts with RULES.md → fix the code.
> If RULES.md is outdated → update RULES.md first, then code.
> No feature ships without compliance with this document.
