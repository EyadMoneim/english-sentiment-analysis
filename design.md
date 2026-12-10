# Frontend Redesign Implementation Plan — Sentiment Studio (Revised Phase 1)

> **Status:** Revised Phase 1 Planning Document — **Awaiting Explicit User Approval**  
> **Scope:** Frontend redesign specification ONLY. No application source files, packages, shadcn commands, backend routes, model registry files, or Git branch/working-tree state have been modified during this phase.  
> **Target Repository Branch:** `feature/eyad-distilbert-integration` (working tree preserved untouched)

---

## Locked User Decisions Incorporated in This Revision

| Area | Locked Decision |
| :--- | :--- |
| **Styling System** | **CSS-only styling** (vanilla CSS custom properties + component `.css` stylesheets; **no Tailwind CSS**). |
| **Three Selected Libraries** | Preserve the **original JS-CSS variants** of **MagicBento** (`MagicBento-JS-CSS`) and **PromptBar** (`PromptBar-JS-CSS`), and the **exact `thinking-orbs` npm package/import/API** supplied by the user — without silently inventing props or rewriting them into Tailwind. |
| **Theme Support** | Support **both Dark and Light themes** (reusing and extending `useTheme.ts` and FOUC-free bootstrap in `index.html`). |
| **Color Semantics** | Pure monochrome **Grayscale** surfaces; **semantic Green** for Positive verdicts and **semantic Red** for Negative verdicts; **Purple** strictly for animations, charts, lighting, and interactive states. |
| **Visual Effort** | Options **`Low` / `High` / `Extra Max`** — strictly **frontend-only** (never sent to `/api/predict`, never alters backend metrics). |
| **Initial Landing State** | **Ultra Minimal** — **no welcome heading**, **no subtitle**, and **no sample chips** on the main canvas; only minimal chrome and the bottom-anchored `PromptBar`. |
| **Sidebar Comparison** | Add a **real Comparison feature in the Sidebar** built entirely on **locally stored session `PredictResponse` results** — **zero new backend endpoints**. |
| **Git Preservation** | Preserve all existing dirty and untracked files on `feature/eyad-distilbert-integration`, with a **mandatory pre-implementation backup step** before any Phase 2 edits occur. |

---

## 1. Project Audit

### 1.1 Current Architecture & Git State

The repository implements an offline-first local English Movie Review Sentiment Analysis system consisting of a **FastAPI** backend (`localhost:8000`) and a **React + Vite + TypeScript** frontend (`localhost:5173`).

- **Active Git Branch:** `feature/eyad-distilbert-integration` (up to date with `origin/feature/eyad-distilbert-integration`).
- **Existing Dirty / Untracked Working Tree (Must Be Preserved & Backed Up Before Phase 2):**
  - **Modified (unstaged):**
    - `frontend/index.html`
    - `frontend/package.json`
    - `frontend/package-lock.json`
    - `frontend/src/App.tsx`
    - `frontend/src/main.tsx`
    - `frontend/src/styles.css`
  - **Untracked:**
    - `DISTILBERT_LOCAL_TRAINING_HANDOFF.md`
    - `PRODUCT.md`
    - `frontend/src/components/ModelSpecsView.tsx`
    - `frontend/src/components/ReviewComposer.tsx`
    - `frontend/src/components/SessionHistory.tsx`
    - `frontend/src/components/TopBar.tsx`
    - `frontend/src/components/VerdictInspector.tsx`
    - `frontend/src/data/modelSpecs.ts`
    - `frontend/src/data/sampleReviews.ts`
    - `frontend/src/hooks/useTheme.ts`
    - `design.md` (this planning document)
- **Local Model Artifacts (`models/`):**
  - Only `models/distilbert/` contains exported weights and tokenizer files (`config.json`, `model.safetensors`, `tokenizer.json`, `tokenizer_config.json`).
  - The other six model folders (`baseline_tfidf_logreg`, `electra-small`, `bert-base`, `roberta-base`, `albert-base-v2`, `deberta-v3-small`) contain only `.gitkeep`.
- **Verified Evaluation Metrics (`results/metrics/`):**
  - `distilbert_metrics.json`, `distilbert_training_history.csv`, and `distilbert_training_history.json` record Eyad's fine-tuned DistilBERT metrics (89.51% test accuracy, 89.60% test F1, 4.30 ms avg inference on RTX 3050 Laptop GPU).

### 1.2 Existing Frontend Structure

```text
frontend/
├── .env / .env.example              # VITE_API_BASE_URL=http://localhost:8000
├── index.html                       # Dark/light localStorage bootstrap script, SVG favicon, title
├── package.json                     # React 18.3.1, Vite 6.0.0, TS 5.6.3, Geist Variable fonts, lucide-react
├── tsconfig.json                    # strict: true, ES2022, Bundler resolution, allowJs NOT currently enabled
├── vite.config.ts                   # @vitejs/plugin-react only, localhost:5173
└── src/
    ├── main.tsx                     # Imports @fontsource-variable/geist & geist-mono + styles.css
    ├── App.tsx                      # Root state: activeTab ('analyze'|'specs'), health, prediction, history
    ├── styles.css                   # 2,009-line vanilla CSS token & component stylesheet (no Tailwind)
    ├── api/
    │   └── sentimentApi.ts          # fetchHealth() & predictSentiment() with ApiRequestError
    ├── components/
    │   ├── TopBar.tsx               # Sticky header, Analyze/Model Specs tabs, health pill, theme toggle
    │   ├── ReviewComposer.tsx       # Sample chips, 7-row textarea, token meter, submit/clear
    │   ├── VerdictInspector.tsx     # Polarity spectrum, probability bars, 4-cell telemetry strip
    │   ├── SessionHistory.tsx       # Last 8 in-memory runs with restore & clear
    │   └── ModelSpecsView.tsx       # Static IMDB eval metrics, confusion matrix, 7-model team registry
    ├── data/
    │   ├── modelSpecs.ts            # DISTILBERT_EVAL & TEAM_MODEL_REGISTRY constants
    │   └── sampleReviews.ts         # 4 curated sample reviews
    ├── hooks/
    │   └── useTheme.ts              # localStorage + prefers-color-scheme dark/light hook (REUSED)
    └── types/
        └── sentiment.ts             # HealthResponse, PredictRequest, PredictResponse, SentimentLabel
```

- **Routing & Application States:** No router (`react-router-dom` is not installed). View switching is state-driven.
- **Existing Animations:** Pure CSS keyframes (`spin`, `workspace-enter`, `verdict-enter`, `beacon-pulse`, `skeleton-pulse`) and compositor transitions (`transform`, `opacity`) with `@media (prefers-reduced-motion: reduce)` handling. No JS animation runtime is installed yet.

### 1.3 Existing Backend API Integration

- **FastAPI Server (`backend/app/main.py`, `backend/app/api/routes.py`):**
  - CORS permits `http://localhost:5173` and `http://127.0.0.1:5173` for `GET`, `POST`, `OPTIONS` (`Content-Type`, `Accept`).
  - **Only 2 Active Endpoints Exist:**
    - `GET /api/health` → `{ status, device, default_model_id, model_available, model_loaded, loaded_models, model_error }` (inspects artifacts without loading weights).
    - `POST /api/predict` → accepts `{ text: string, model_id?: string | null }` and returns `{ model_id, model_display_name, label, label_id, confidence, probabilities: { negative, positive }, inference_time_ms, model_load_time_ms, device, truncated, token_count, max_length }`.
  - **Unimplemented Planned Endpoints:** `GET /api/models`, `POST /api/compare`, `POST /api/models/{id}/load`, `POST /api/models/{id}/unload`, `GET /api/results/summary` do not exist (`comparison_service.py` is a 7-line docstring stub).
  - **Strict Model Guard:** `DistilBertModelManager.validate_model_id()` rejects any `model_id` other than `"distilbert"` with **HTTP 400 (`UnsupportedModelError`)**.

### 1.4 Relevant Dependencies & Toolchain

| Package / Runtime | Current Version | Relevance to Revised Plan |
| :--- | :--- | :--- |
| Node.js / npm | `v24.14.0` / `11.9.0` | Local build/install toolchain |
| `react` / `react-dom` | `^18.3.1` | React 18 (peer-dependency compatibility must be verified for all added packages) |
| `vite` / `@vitejs/plugin-react` | `^6.0.0` / `^4.3.4` | Supports `.jsx` + `.tsx` + plain `.css` natively |
| `typescript` | `^5.6.3` | `strict: true`; currently lacks `allowJs` / `.jsx` declaration shims |
| `@fontsource-variable/geist` | `^5.3.1` | Already installed — 100% offline Geist Sans variable font |
| `@fontsource-variable/geist-mono` | `^5.3.1` | Already installed — 100% offline Geist Mono variable font |
| `lucide-react` | `^1.88.0` | Already installed — UI icons for header, sidebar, verdicts, comparison |
| Tailwind CSS / shadcn | **Not installed (and NOT wanted)** | CSS-only styling matches existing repo architecture cleanly |

### 1.5 Important Constraints & Compatibility Issues

1. **JS-CSS Variants Inside a Strict TypeScript (`tsc && vite build`) Project:**
   - Preserving the original JS-CSS variants (`MagicBento.jsx` + `MagicBento.css`, `PromptBar.jsx` + `PromptBar.css`) means `.tsx` modules will import `.jsx` components.
   - Because `frontend/package.json` runs `tsc && vite build` and `frontend/tsconfig.json` has `"strict": true` without `"allowJs": true`, `tsc` will reject `.jsx` imports unless `"allowJs": true` (and/or typed `.d.ts` ambient shims for the two JS-CSS modules) is configured and verified.
2. **Offline-First Guarantee (`PRODUCT.md`, `ARCHITECTURE.md`):**
   - Zero runtime network calls after `npm install`. All fonts, CSS, icons, and library bundles must resolve locally via Vite.
3. **Single Enabled Backend Model (`distilbert`):**
   - Only `distilbert` is executable on `POST /api/predict`; the other 6 registry models must appear clearly disabled/pending so the frontend never dispatches guaranteed HTTP 400 requests.
4. **Fast Local GPU Inference (~4–15 ms warm) vs. Thinking Orb Visibility:**
   - Warm GPU responses return in milliseconds; any frontend-only presentation dwell floor controlled by Visual Effort (`Low` / `High` / `Extra Max`) must remain purely visual and **never** alter the reported `inference_time_ms` or `model_load_time_ms`.
5. **No Backend Comparison Endpoint:**
   - The new Sidebar Comparison feature must operate strictly over locally persisted/in-session `PredictResponse` runs without requiring `POST /api/compare` or any backend change.

---

## 2. Design System

The design system uses **CSS-only custom properties** scoped to `[data-theme='dark']` and `[data-theme='light']` (compatible with the existing `useTheme.ts` hook and `index.html` pre-paint bootstrap).

### 2.1 Complete Grayscale Color Palette (Dark & Light Themes)

Pure achromatic neutral grays keep every surface calm and editorial so **Purple** (animations, charts, interactions) and **Green / Red** (Positive / Negative verdicts) communicate with unambiguous hierarchy.

#### Dark Theme (`[data-theme='dark']` — Default)

| Token | Value | Role | WCAG Contrast |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#050506` | Root viewport background | Base |
| `--bg-inset` | `#09090B` | Recessed chart tracks, sidebar inset wells, code tags | — |
| `--bg-surface` | `#0E0E11` | MagicBento cards, sidebar surface, modals | — |
| `--bg-elevated` | `#141418` | Bottom-anchored PromptBar, popovers, dropdowns | — |
| `--bg-interactive` | `#1B1B21` | Hover background for buttons, sidebar rows, menu items | — |
| `--bg-active` | `#23232B` | Pressed/selected subtle monochrome pill fill | — |
| `--border-subtle` | `rgba(255, 255, 255, 0.08)` | Hairline card, sidebar, and divider borders | Structural |
| `--border-default` | `rgba(255, 255, 255, 0.14)` | Input borders, inactive pills, table dividers | Structural |
| `--border-strong` | `rgba(255, 255, 255, 0.24)` | Hovered container boundaries | ≥ 3:1 UI |
| `--text-disabled` | `#555560` | Disabled controls, pending models | Disabled |
| `--text-tertiary` | `#8E8E98` | Metadata keys, timestamps, placeholders | **5.7:1** on `#141418` (AA) |
| `--text-secondary` | `#B8B8C2` | Secondary copy, card subtitles, excerpts | **9.6:1** on `#0E0E11` (AAA) |
| `--text-primary` | `#F4F4F6` | Primary text, headings, textarea input | **17.8:1** on `#0E0E11` (AAA) |
| `--ink-pure` | `#FFFFFF` | High-emphasis numerals, ink on solid purple CTA | **19.5:1** on `#0E0E11` (AAA) |

#### Light Theme (`[data-theme='light']`)

| Token | Value | Role | WCAG Contrast |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#F6F6F8` | Root viewport background | Base |
| `--bg-inset` | `#ECECF0` | Recessed chart tracks, sidebar inset wells, code tags | — |
| `--bg-surface` | `#FFFFFF` | MagicBento cards, sidebar surface, modals | — |
| `--bg-elevated` | `#FFFFFF` | Bottom-anchored PromptBar, popovers, dropdowns | — |
| `--bg-interactive` | `#F0F0F4` | Hover background for buttons, sidebar rows, menu items | — |
| `--bg-active` | `#E4E4EA` | Pressed/selected subtle monochrome pill fill | — |
| `--border-subtle` | `rgba(17, 17, 20, 0.08)` | Hairline card, sidebar, and divider borders | Structural |
| `--border-default` | `rgba(17, 17, 20, 0.14)` | Input borders, inactive pills, table dividers | Structural |
| `--border-strong` | `rgba(17, 17, 20, 0.26)` | Hovered container boundaries | ≥ 3:1 UI |
| `--text-disabled` | `#A1A1AA` | Disabled controls, pending models | Disabled |
| `--text-tertiary` | `#5E5E68` | Metadata keys, timestamps, placeholders | **6.4:1** on `#FFFFFF` (AA) |
| `--text-secondary` | `#3B3B44` | Secondary copy, card subtitles, excerpts | **11.1:1** on `#FFFFFF` (AAA) |
| `--text-primary` | `#111114` | Primary text, headings, textarea input | **18.7:1** on `#FFFFFF` (AAA) |
| `--ink-pure` | `#FFFFFF` | Text/icon ink on solid purple CTA | ≥ 5.7:1 on `#7C3AED` |

### 2.2 Accent Color System: Purple (Animations, Charts, Interactions) & Semantic Green / Red (Verdicts)

Color roles are strictly partitioned so visual hierarchy never blurs:

#### Purple Accent — Animations, Charts, Lighting & Interactive Controls

| Token | Dark Value | Light Value | Approved Usage |
| :--- | :--- | :--- | :--- |
| `--accent-purple` | `#8B5CF6` (`139, 92, 246`) | `#7C3AED` (`124, 58, 237`) | MagicBento spotlight & border sweep (`glowColor`), Thinking Orb tint, active focus rings, active effort/model badges |
| `--accent-purple-fill` | `#7C3AED` | `#6D28D9` | Primary submit CTA & primary action pills (contrast with `#FFFFFF`: **5.7:1** Dark / **7.4:1** Light) |
| `--accent-purple-hover` | `#6D28D9` | `#5B21B6` | Primary button hover fill |
| `--accent-purple-ink` | `#A78BFA` | `#6D28D9` | Active text/icon highlights, chart value callouts (≥ 7.4:1 on respective surfaces) |
| `--accent-purple-chart-primary` | `#8B5CF6` | `#7C3AED` | Primary chart series (dominant class bar, confidence gauge, latency comparison bar, token fill) |
| `--accent-purple-chart-secondary` | `#C4B5FD` | `#A78BFA` | Secondary chart series / comparison delta bar / hover highlight |
| `--accent-purple-soft` | `rgba(139, 92, 246, 0.14)` | `rgba(124, 58, 237, 0.10)` | Active pill tint, selected sidebar comparison chip tint, Thinking Orb halo |
| `--accent-purple-border` | `rgba(139, 92, 246, 0.38)` | `rgba(124, 58, 237, 0.34)` | Focused PromptBar border, active comparison selection outline |

#### Semantic Verdict Accents — Strictly Positive (Green) & Negative (Red)

Reserved strictly for **sentiment verdict identity** (verdict badge, verdict icon, verdict label, sidebar run polarity dot/pill) and always paired with explicit text + distinct icon (`ThumbsUp` / `ThumbsDown`) so polarity is never conveyed by color alone:

| Token | Dark Value | Light Value | Approved Usage |
| :--- | :--- | :--- | :--- |
| `--verdict-positive` | `#22C55E` | `#16A34A` | Positive verdict icon fill / accent border |
| `--verdict-positive-ink` | `#4ADE80` | `#15803D` | `"Positive"` verdict text & badge ink (≥ 4.9:1 on surface/soft) |
| `--verdict-positive-soft` | `rgba(34, 197, 94, 0.13)` | `rgba(22, 163, 74, 0.10)` | Positive verdict badge & icon tile fill |
| `--verdict-positive-border` | `rgba(74, 222, 128, 0.32)` | `rgba(22, 163, 74, 0.28)` | Positive verdict badge border |
| `--verdict-negative` | `#EF4444` | `#DC2626` | Negative verdict icon fill / accent border |
| `--verdict-negative-ink` | `#F87171` | `#B91C1C` | `"Negative"` verdict text & badge ink (≥ 5.4:1 on surface/soft) |
| `--verdict-negative-soft` | `rgba(239, 68, 68, 0.13)` | `rgba(220, 38, 38, 0.10)` | Negative verdict badge & icon tile fill |
| `--verdict-negative-border` | `rgba(248, 113, 113, 0.32)` | `rgba(220, 38, 38, 0.28)` | Negative verdict badge border |

#### Operational Warning / Error Accents (Non-Verdict System Notices)
- Truncation / Degraded warning: Dark `#FBBF24` ink / `rgba(251, 191, 36, 0.12)` bg; Light `#B45309` ink / `#FFFBEB` bg.
- API / Offline error notice: uses `--verdict-negative-ink` / `--verdict-negative-soft` paired with `AlertCircle` icon and explicit error copy.

### 2.3 Geist Typography

Loaded offline from already-installed `@fontsource-variable/geist` and `@fontsource-variable/geist-mono` in `frontend/src/main.tsx`.

| Role | Font Family | Size | Weight | Tracking | Line Height | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Bento Verdict Heading** | `'Geist Variable', sans-serif` | `clamp(1.75rem, 3vw, 2.35rem)` | `600` | `-0.03em` | `1.1` | Semantic green/red + icon |
| **Primary Numeric KPI** | `'Geist Mono Variable', monospace` | `clamp(1.65rem, 2.6vw, 2.25rem)` | `500` | `-0.03em` | `1.05` | `font-variant-numeric: tabular-nums` |
| **Card / Section Label** | `'Geist Variable', sans-serif` | `0.75rem` (12px) | `500` | `0.05em` | `1.3` | Uppercase `--text-tertiary` |
| **PromptBar Input** | `'Geist Variable', sans-serif` | `0.9375rem` (15px) | `400` | `-0.005em` | `1.55` | Clean, spacious reading measure |
| **Body / Review Excerpt** | `'Geist Variable', sans-serif` | `0.875rem`–`0.9375rem` | `400` | `0` | `1.55` | `--text-secondary` |
| **Sidebar / Comparison Labels** | `'Geist Variable', sans-serif` | `0.8125rem` (13px) | `500` | `-0.01em` | `1.35` | Single-line ellipsis truncation |
| **Telemetry / Tokens / Delta** | `'Geist Mono Variable', monospace` | `0.75rem`–`0.875rem` | `400`–`500` | `0` | `1.4` | `tabular-nums` |

### 2.4 Border and Radius System

- `--radius-xs: 6px` — keyboard hints, inline code badges.
- `--radius-sm: 10px` — sidebar list items, dropdown menu options, compact toolbar buttons.
- `--radius-md: 14px` — popovers, comparison sub-cards, error notices.
- `--radius-lg: 20px` — MagicBento result cards.
- `--radius-prompt: 24px` — bottom-anchored PromptBar shell (morphs to pill during liquid squeeze).
- `--radius-pill: 9999px` — status beacon, selector triggers, theme button, verdict pills.
- All resting surfaces use `1px solid var(--border-subtle)`; interactive/elevated overlays use `1px solid var(--border-default)`; active/focused containers transition to `1px solid var(--accent-purple-border)`.

### 2.5 Shadows and Lighting (Dark & Light Calibrated)

- **Dark Theme Shadows:**
  - `--shadow-card`: `0 1px 0 0 rgba(255, 255, 255, 0.04) inset, 0 12px 32px -12px rgba(0, 0, 0, 0.65)`
  - `--shadow-promptbar`: `0 1px 0 0 rgba(255, 255, 255, 0.06) inset, 0 20px 50px -12px rgba(0, 0, 0, 0.85)`
  - `--shadow-promptbar-focus`: `0 24px 60px -12px rgba(0, 0, 0, 0.9), 0 0 28px -4px rgba(139, 92, 246, 0.24)`
- **Light Theme Shadows:**
  - `--shadow-card`: `0 1px 2px rgba(17, 17, 20, 0.04), 0 10px 28px -12px rgba(17, 17, 20, 0.10)`
  - `--shadow-promptbar`: `0 4px 16px -4px rgba(17, 17, 20, 0.08), 0 18px 42px -14px rgba(17, 17, 20, 0.12)`
  - `--shadow-promptbar-focus`: `0 18px 46px -12px rgba(17, 17, 20, 0.14), 0 0 0 3px rgba(124, 58, 237, 0.16)`
- **Dynamic Purple Lighting (Both Themes):**
  - **MagicBento Cursor Spotlight & Border Sweep:** In Dark mode, uses `rgba(139, 92, 246, ...)` additive-like radial glow over `#0E0E11`. In Light mode, tunes glow opacity and uses crisp `rgba(124, 58, 237, ...)` perimeter tinting over `#FFFFFF` so border illumination remains clearly visible without washing out text.
  - **Thinking Orb Ambient Halo:** Soft centered radial purple glow (`rgba(139, 92, 246, 0.16)` Dark / `rgba(124, 58, 237, 0.10)` Light) behind the `ThinkingOrb`.

### 2.6 Hover and Focus States

- **Hover States:** Subtle surface lift (`--bg-interactive`), border shift (`--border-subtle` → `--border-default`), ink brightening (`--text-secondary` → `--text-primary`), `150ms ease`. Primary purple submit button shifts `--accent-purple-fill` → `--accent-purple-hover` with subtle `scale(1.03)` hover / `scale(0.96)` active press.
- **Focus States:** `:focus-visible` renders `2px solid var(--accent-purple)` with `outline-offset: 2px`. Focused `PromptBar` applies `--accent-purple-border` + `--shadow-promptbar-focus` via `:focus-within`. Full keyboard support (`Tab`, `Escape` to close popovers/sidebar/modals, `Enter` or `Ctrl/Cmd+Enter` to submit).

---

## 3. Component Architecture

### 3.1 Proposed Component Structure

```text
frontend/src/
├── main.tsx                               # Unchanged Geist font imports + styles.css
├── App.tsx                                # Finite state machine ('idle' | 'squeezing' | 'thinking' | 'results' | 'error')
│                                          # + activeWorkspace ('analyze' | 'compare') + sidebar open state
├── styles.css                             # Complete Dark & Light CSS-only design tokens, layout, animations, reduced motion
├── api/
│   └── sentimentApi.ts                    # REUSED & extended: fetchHealth(), predictSentiment(text, modelId, signal)
├── types/
│   └── sentiment.ts                       # REUSED & extended: VisualEffort ('low'|'high'|'extra-max'), AnalysisPhase,
│                                          # SessionRunRecord, ComparisonSelection, ActiveWorkspace
├── data/
│   ├── modelSpecs.ts                      # REUSED: DISTILBERT_EVAL & TEAM_MODEL_REGISTRY
│   └── sampleReviews.ts                   # REUSED ONLY if tucked inside Sidebar optional utility (NEVER on initial canvas)
├── hooks/
│   ├── useTheme.ts                        # REUSED: dark/light theme persistence & meta theme-color sync
│   ├── useBackendHealth.ts                # NEW: GET /api/health lifecycle, refresh, abort cleanup
│   ├── useSessionHistory.ts               # NEW: localStorage-backed session runs store (add, select, remove, clear)
│   └── useReducedMotion.ts                # NEW: reactive prefers-reduced-motion hook
└── components/
    ├── MinimalChrome.tsx                  # NEW: Ultra-minimal top corner controls (Sidebar toggle, subtle health dot, Theme toggle)
    ├── sidebar/
    │   ├── SessionSidebar.tsx             # NEW: Collapsible drawer housing History, Comparison picker, Model Specs trigger
    │   └── ComparisonView.tsx             # NEW: Real side-by-side comparison of >=2 locally stored session results + purple charts
    ├── vendor/ (or ui/)                   # Original JS-CSS variants preserved cleanly with minimal integration adapters
    │   ├── MagicBento.jsx                 # PRESERVED JS-CSS variant from React Bits (CSS-only, GSAP)
    │   ├── MagicBento.css                 # PRESERVED CSS stylesheet customized with theme CSS variables
    │   ├── PromptBar.jsx                  # PRESERVED JS-CSS variant from React Bits (CSS-only)
    │   └── PromptBar.css                  # PRESERVED CSS stylesheet customized with theme CSS variables
    ├── prompt/
    │   ├── PromptDock.tsx                 # NEW: Wrapper integrating PromptBar.jsx with ModelSelector, EffortSelector,
    │   │                                  #      token counter, validation notice, and liquid squeeze ref/host
    │   ├── ModelSelector.tsx              # NEW: Registry-backed picker (DistilBERT active; 6 planned models disabled)
    │   └── EffortSelector.tsx             # NEW: Frontend-only Visual Effort picker ('Low' | 'High' | 'Extra Max')
    ├── thinking/
    │   └── ThinkingStage.tsx              # NEW: Centered stage hosting exact supplied `thinking-orbs` component + honest status caption
    ├── results/
    │   ├── ResultsBentoView.tsx           # NEW: Maps real PredictResponse onto MagicBento tiles + New Analysis / Compare actions
    │   └── bento-cards/
    │       ├── VerdictCard.tsx            # NEW: Green Positive / Red Negative verdict badge & icon, certainty band, tabular confidence %, copy
    │       ├── ProbabilityChartCard.tsx   # NEW: Purple-accented probability distribution chart & class margin
    │       ├── LatencyCard.tsx            # NEW: Exact inference_time_ms, model_load_time_ms (or Cached), compute device
    │       ├── TokenBudgetCard.tsx        # NEW: Exact token_count / max_length (128), purple fill gauge, truncation warning
    │       ├── ModelProvenanceCard.tsx    # NEW: model_display_name, model_id, owner, 100% offline badge, verified IMDB F1
    │       └── ExcerptActionsCard.tsx     # NEW: Scored review excerpt + quick "Add to Compare" & "Edit & Re-run" actions
    └── ModelSpecsModal.tsx                # NEW: Accessible modal wrapping restyled ModelSpecsView.tsx
```

*(Note: There is intentionally **no `EmptyHero.tsx`**, no welcome heading, and no sample review chips on the initial `idle` canvas.)*

### 3.2 Component Responsibilities

| Component | Responsibility |
| :--- | :--- |
| `App.tsx` | Coordinates the five-state analysis flow (`idle` → `squeezing` → `thinking` → `results` / `error`), switches between `analyze` and `compare` views, wires `useTheme`, `useBackendHealth`, `useSessionHistory`, and manages `AbortController` lifecycles. |
| `MinimalChrome.tsx` | Whisper-quiet top bar (`52px`, transparent/minimal) with only three discreet controls: Sidebar toggle (with saved run count badge), live `/api/health` dot (click to refresh), and Dark/Light theme toggle. |
| `SessionSidebar.tsx` | Collapsible side drawer (closed by default in Ultra Minimal `idle` state). Lists locally stored session results with Green/Red polarity dots, confidence %, and timestamp; provides multi-select checkboxes + `"Compare Selected (N)"` button to open `ComparisonView`, a `"Model Specs"` button, and `"Clear Session"`. |
| `ComparisonView.tsx` | **Real local comparison workspace** operating strictly on selected `SessionRunRecord` items from local session storage. Displays side-by-side verdict cards (Green Positive / Red Negative), **purple-accented** horizontal comparison charts (confidence %, real `inference_time_ms`, token window utilization), polarity agreement/divergence summary, and a `"Back to Analysis"` action. Works immediately for comparing multiple reviews on DistilBERT and automatically supports cross-model comparisons once additional checkpoints are enabled on the backend later. |
| `PromptDock.tsx` + `PromptBar.jsx` | Bottom-anchored composer wrapping the preserved JS-CSS `PromptBar` variant. Connects review text state, `ModelSelector`, `EffortSelector` (`Low` / `High` / `Extra Max`), inline character/token count feedback, inline validation errors, and the liquid squeeze transition. |
| `ThinkingStage.tsx` | Centered viewport stage during `thinking` state rendering the exact user-supplied `thinking-orbs` component inside a purple-tinted container with honest status copy (`Loading local DistilBERT weights…` vs `Analyzing sentiment…`) and a subtle Cancel action. |
| `ResultsBentoView.tsx` + `MagicBento.jsx` | Renders the preserved JS-CSS `MagicBento` grid with purple cursor spotlight and border sweep across 6 real-data cards, plus a clean `"New Analysis"` and `"Compare"` action strip. |
| `ModelSpecsModal.tsx` | Opens from the Sidebar or `ModelProvenanceCard` to inspect `ModelSpecsView.tsx` (verified confusion matrix, 3-epoch progression, 7-model team registry) in matching Dark/Light grayscale + purple styling. |

### 3.3 Existing Components Reuse, Modification & Retirement Matrix

- **Reused Directly (or Minor Extensions):**
  - `frontend/src/hooks/useTheme.ts` — reused for Dark/Light theme switching (update meta `theme-color` values to `#050506` / `#F6F6F8`).
  - `frontend/src/data/modelSpecs.ts` — reused verbatim for `DISTILBERT_EVAL` and `TEAM_MODEL_REGISTRY`.
  - `frontend/src/api/sentimentApi.ts` — reused; parameterize `modelId` in `predictSentiment(text, modelId = 'distilbert', signal)` while preserving `POST /api/predict` contract.
  - `frontend/src/types/sentiment.ts` — preserved backend types; append frontend-only types (`VisualEffort`, `AnalysisPhase`, `SessionRunRecord`).
  - `frontend/src/main.tsx` — preserved Geist Variable & Geist Mono Variable imports.
- **Modified:**
  - `frontend/index.html` — update title, grayscale+purple favicon, and Dark/Light `#050506` / `#F6F6F8` theme-color bootstrap.
  - `frontend/src/App.tsx` — refactored to Ultra Minimal state machine + Sidebar Comparison host.
  - `frontend/src/styles.css` — rewritten with CSS-only Dark & Light Grayscale + Purple + Green/Red verdict tokens and responsive layout rules.
  - `frontend/src/components/ModelSpecsView.tsx` — restyled to Dark/Light Grayscale + Purple tokens and rendered inside `ModelSpecsModal.tsx`.
  - `frontend/tsconfig.json` — add JS-CSS interop support (`allowJs` and/or `.d.ts` declarations — tracked as Blocker #1 in Section 9).
- **Superseded After Backup (Phase 2.5):**
  - `TopBar.tsx`, `ReviewComposer.tsx`, `VerdictInspector.tsx`, `SessionHistory.tsx` (replaced by `MinimalChrome`, `PromptDock`/`PromptBar`, `ResultsBentoView`/`MagicBento`, and `SessionSidebar` — **only after the Phase 2.0 Git backup is confirmed**).

---

## 4. Library Integration Plan

The redesign uses **strictly the three selected libraries** in **CSS-only** mode — no Tailwind CSS, no unrequested UI kits, and **no invented library APIs or undocumented props**.

### 4.1 MagicBento Integration (Original `MagicBento-JS-CSS` Variant)

- **Variant:** Original React Bits **JS-CSS** variant (`MagicBento.jsx` + `MagicBento.css`, NOT `-TS-TW`).
- **Expected Direct Dependency:** `gsap` (used by React Bits `MagicBento` for spotlight tracking and animations).
- **API Honesty Policy:** Exact prop signatures, internal DOM structure, and CSS custom property names of `MagicBento-JS-CSS` **must be inspected directly from the obtained `MagicBento.jsx` / `MagicBento.css` source before writing adapter code** (see Section 9 Blocker #2). Do not assume custom children slots exist if the upstream JS-CSS component only maps a static array; if needed, make the smallest targeted, documented extension to `MagicBento.jsx` to render our 6 card bodies cleanly while keeping all original spotlight/border-sweep mechanics intact.
- **Required Theme & Style Customizations (in `MagicBento.css`):**
  1. Replace hardcoded dark-violet card backgrounds/borders with our CSS variables (`var(--bg-surface)`, `var(--border-subtle)`, `var(--text-primary)`) so Dark and Light themes both work seamlessly.
  2. Set border sweep & cursor spotlight hue to theme-aware Purple (`139, 92, 246` Dark / `124, 58, 237` Light).
  3. Map Visual Effort (`Low` / `High` / `Extra Max`) **only** to verified props supported by the inspected `MagicBento.jsx` (e.g., spotlight radius, particles/stars if present, border glow intensity).
  4. Enforce `prefers-reduced-motion: reduce` and coarse-pointer guards so pointer listeners and particles disable cleanly.

### 4.2 PromptBar Integration (Original `PromptBar-JS-CSS` Variant)

- **Variant:** Original React Bits **JS-CSS** variant (`PromptBar.jsx` + `PromptBar.css`, NOT `-TS-TW`).
- **Expected Upstream Dependencies (To Be Verified Before Install — Blocker #3):**
  - Public React Bits `PromptBar` documentation indicates peer dependencies on `motion`, `@hugeicons/react`, and `@hugeicons/core-free-icons`.
  - Before Phase 2 installs anything, we must inspect the exact `PromptBar-JS-CSS` source to verify:
    1. Its exact dependency list and compatibility with `react@^18.3.1`.
    2. Its exact props/callbacks (`value`, `onChange`, `onSubmit`, model/effort control slots, disabled/submitting state).
    3. Which features of stock `PromptBar` (e.g., file attachments, voice dictation, `/ commands`, `@ sources`) should be hidden/omitted because our FastAPI backend only classifies plain English text (`{ text, model_id }`).
- **Required Customizations (in `PromptBar.css` + `PromptDock.tsx`):**
  1. Anchor cleanly to the bottom center of the viewport (`max-width: 720px`, `bottom: 24px` + `env(safe-area-inset-bottom)`).
  2. Theme via CSS custom properties (`var(--bg-elevated)`, `var(--border-default)`, `var(--accent-purple-border)`) for full Dark and Light theme support.
  3. Wire `ModelSelector` (`DistilBERT` active + 6 pending registry models disabled) and frontend-only `EffortSelector` (`Low` / `High` / `Extra Max`).
  4. Attach the Liquid Squeeze transition on submission without breaking `PromptBar.jsx`'s internal state or keyboard handling.

### 4.3 Thinking Orbs Integration (Exact User-Supplied `thinking-orbs` Package & API)

- **Package & API Policy:** Preserve the **exact `thinking-orbs` npm package, import path, exported component name, and prop API supplied by the user** (e.g., `npm install thinking-orbs` / `import { ThinkingOrb } from 'thinking-orbs'` — **to be confirmed verbatim against the user's supplied snippet and the installed package's `.d.ts` before coding**, see Section 9 Blocker #4).
- **Zero Invented Props:** We will **not** fabricate prop names (`dotDensity`, `tilt`, custom state names, etc.) that are not present in the installed `thinking-orbs` package API.
- **Planned Integration Wrapper (`ThinkingStage.tsx`):**
  1. Center the Thinking Orb cleanly on the monochrome canvas (`#050506` Dark / `#F6F6F8` Light) with a subtle CSS radial purple halo behind it.
  2. Pass only verified props from the installed `thinking-orbs` API (such as verified `state` enum value, `size`, `aria-label`, and color/style class if supported) to reflect cold-load vs. warm inference and Visual Effort (`Low` / `High` / `Extra Max`).
  3. Pair with a single honest status line below the orb (`Loading local DistilBERT weights…` when `!health?.model_loaded`, `Analyzing sentiment…` when cached) and a discreet Cancel control wired to `AbortController`.

### 4.4 Dependency Summary (CSS-Only — Zero Tailwind)

| Package | Role | Verification Required Before Phase 2 |
| :--- | :--- | :--- |
| `gsap` | Required by `MagicBento-JS-CSS` (and reusable for liquid squeeze/stagger choreography) | Verify version & React 18 StrictMode cleanup |
| `thinking-orbs` *(exact user-supplied package name)* | Thinking Orb component during inference state | **Blocker #4:** Verify exact npm package name, import symbol, props, `.d.ts`, React 18 compatibility |
| `PromptBar-JS-CSS` peer deps *(e.g. `motion`, `@hugeicons/react`, `@hugeicons/core-free-icons` if required by exact source)* | Required by upstream `PromptBar-JS-CSS` | **Blocker #3:** Confirm exact upstream source & peer-dep compatibility with React 18.3.1 |
| **Explicitly Excluded** | `tailwindcss`, `@tailwindcss/vite`, `postcss`, `autoprefixer`, `tailwind-merge` | **Excluded by locked CSS-only decision** |

---

## 5. User Experience Flow

```mermaid
stateDiagram-v2
    [*] --> idle: Page Load (GET /api/health, Sidebar Closed)
    idle --> squeezing: Valid Review Submitted
    idle --> idle: Validation Error (Inline Above PromptBar)
    squeezing --> thinking: Liquid Squeeze Complete (~320ms)
    thinking --> results: POST /api/predict 200 OK + Effort Dwell Elapsed
    thinking --> error: API Error / Network Failure / Aborted
    results --> squeezing: Re-run / Follow-up Review Submitted
    results --> idle: Click "New Analysis"
    results --> compare: Open Sidebar Comparison (>=2 Saved Runs)
    idle --> compare: Open Sidebar Comparison (>=2 Saved Runs)
    compare --> results: Select a Saved Run
    compare --> idle: Click "New Analysis"
    error --> squeezing: Retry or Edit & Submit
    error --> idle: Clear
```

### 5.1 Initial Ultra Minimal State (`idle`)
- **Strict Ultra Minimalism:** The main canvas contains **no welcome heading, no subtitle, no sample review chips, and no placeholder cards**.
- Only two elements exist on screen:
  1. `MinimalChrome` at the top edges (discreet Sidebar drawer toggle on the left; subtle live backend health dot + Dark/Light theme toggle on the right).
  2. The **bottom-anchored `PromptBar`** centered near the bottom edge of the viewport, ready immediately for typing or pasting an English movie review.

### 5.2 Bottom-Anchored PromptBar
- Floats at `bottom: 24px` (respecting `env(safe-area-inset-bottom)`), `max-width: 720px`, centered.
- Auto-expanding review input with unobtrusive live character/estimated-token readout (`~N / 128 tokens`). Turns amber above ~128 estimated tokens (warning about DistilBERT's 128-token cutoff) and red above `10,000` characters (disabling submission).
- Inline error notice appears directly above the PromptBar only when validation or backend errors occur.

### 5.3 Model Selection
- Accessible from a compact monochrome pill inside the PromptBar controls:
  - **DistilBERT** (`Eyad`, `distilbert-base-uncased`) — selectable, active by default, shows live compute device (`CUDA` / `CPU` from `/api/health`).
  - **TF-IDF + Logistic Regression, ELECTRA-small, BERT-base, RoBERTa-base, ALBERT-base-v2, DeBERTa-v3-small** — displayed from `TEAM_MODEL_REGISTRY` (`config/models_registry.json`) as clearly disabled (`Pending export`) so users see the team roadmap without ever triggering HTTP 400 errors.

### 5.4 Visual Effort Selector (`Low` / `High` / `Extra Max` — Frontend-Only)
- Compact pill beside Model Selection with exact three options:
  - **`Low`**: Minimal ambient effects, brisk transitions, shortest Thinking Orb visual dwell (`300 ms`).
  - **`High`** *(default)*: Balanced liquid squeeze, full purple MagicBento spotlight & border sweep, calm Thinking Orb dwell (`650 ms`).
  - **`Extra Max`**: Maximum verified visual intensity on MagicBento & Thinking Orb halo, extended visual dwell (`1100 ms`).
- Includes a clear micro-note inside the selector popover: *"Frontend visual intensity only — does not affect local model inference."*

### 5.5 Prompt Submission
- Triggered via the Purple Submit button, `Enter` (without `Shift`), or `Ctrl/Cmd + Enter`.
- Validates trimmed text is non-empty and `<= 10,000` characters.
- Fires `POST /api/predict` **immediately** with `{ text, model_id: selectedModelId }` while concurrently initiating the Liquid Squeeze transition.

### 5.6 Liquid Squeeze Transition (`squeezing`, ~320 ms)
- Inner PromptBar controls fade rapidly (`0–110 ms`) while the PromptBar container compresses elastically (`scaleX`, `scaleY`, `border-radius` morph toward capsule, subtle upward pull + purple rim pulse) and dissolves smoothly into the centered Thinking Orb position.

### 5.7 Thinking Orb State (`thinking`)
- Centered `ThinkingStage` mounts the exact user-supplied `thinking-orbs` component over a soft purple radial halo.
- Displays truthful runtime status (`Loading local DistilBERT weights…` on cold load vs. `Analyzing sentiment…` when cached) plus a quiet `"Cancel"` button (`AbortController`).
- Transitions to `results` only once **both** the real FastAPI `200 OK` response has arrived **and** the frontend-only Visual Effort dwell floor has elapsed (`0 ms` when `prefers-reduced-motion: reduce` is active).

### 5.8 MagicBento Results (`results`)
- Thinking Orb exits cleanly (`scale(0.84)`, `opacity: 0`, `220 ms`).
- **MagicBento 6-Card Grid** reveals with purple cursor-following spotlight and border sweep:
  1. **Verdict Card** *(featured wide tile)*: Semantic **Green Positive** or **Red Negative** badge + icon + large label, certainty band (`Very high` / `High` / `Moderate` / `Borderline`), large tabular confidence %, and one-click `"Copy summary"`.
  2. **Probability Chart Card**: **Purple-accented** horizontal probability split chart (`Positive %` vs `Negative %`) + exact class margin (`|P+ - P-|`).
  3. **Inference Telemetry Card**: Exact unmodified backend `inference_time_ms`, `model_load_time_ms` (`Cached` when `0.0`, else exact ms), and active `device` (`CUDA` / `CPU`).
  4. **Token Window Card**: Exact `token_count / max_length` (`128`), **purple** linear fill chart, word/char stats, and amber truncation warning when `truncated === true`.
  5. **Model Provenance Card**: `model_display_name`, `model_id`, owner (`Eyad`), `100% Offline Local` badge, verified IMDB F1 (`89.60%`), and `"View Specs"` trigger.
  6. **Analyzed Excerpt & Quick Actions Card**: Review excerpt (expandable), timestamp, `"Edit & Re-run"`, `"Compare in Sidebar"`, and `"New Analysis"`.
- Every successful prediction is automatically appended to `useSessionHistory` (persisted in `localStorage`, capped at e.g. 20 recent local runs).

### 5.9 Real Sidebar Comparison Workflow (`compare`, Frontend-Only Over Local Session Results)
- Opening the collapsible **Sidebar** shows all locally stored session runs (`SessionRunRecord`: `id`, `text`, `timestamp`, `prediction: PredictResponse`).
- Each row shows a semantic **Green** (Positive) or **Red** (Negative) dot, short review excerpt, confidence %, latency ms, and a selection checkbox.
- Selecting **2 or more** runs enables `"Compare Selected (N)"` (selecting up to 4 runs side-by-side cleanly on desktop, stacked on mobile), opening `ComparisonView`:
  - **Agreement Summary Strip:** Shows count of compared runs, Positive vs. Negative split (Green/Red pills), highest confidence run, and fastest real `inference_time_ms`.
  - **Purple Comparison Charts:** Aligned horizontal bar charts comparing **Confidence %**, **Real Inference Latency (ms)**, and **Token Usage (/128)** across all selected runs using Purple chart tokens (`--accent-purple-chart-primary` / `--accent-purple-chart-secondary`).
  - **Side-by-Side Run Cards:** Full review excerpt, model badge (`DistilBERT` now; automatically distinguishes models if future models are added), Green/Red verdict badge, truncation flag, cold-vs-cached load time, and one-click `"Open in Bento"` or `"Remove from Comparison"`.
- **Zero Backend Calls Required:** All metrics come strictly from previously returned local `POST /api/predict` responses stored in the browser session (`localStorage`).

### 5.10 New Analysis Workflow
- Clicking `"New Analysis"` (or pressing `Esc` from results when no modal/sidebar is open) cleanly fades out the MagicBento grid, resets the review draft (or keeps it when clicking `"Edit & Re-run"`), and returns to the Ultra Minimal `idle` canvas with the bottom-anchored PromptBar focused.

---

## 6. Animation Specification

All custom transitions animate compositor-friendly properties (`transform`, `opacity`, CSS variables) and respect `prefers-reduced-motion: reduce`.

| Sequence | Animated Properties | Duration | Easing | Visual Effort Modulation (`Low` / `High` / `Extra Max`) |
| :--- | :--- | :--- | :--- | :--- |
| **1. Initial Entrance (`idle`)** | `MinimalChrome` `opacity: 0→1`; bottom-anchored `PromptBar` `opacity: 0→1`, `translateY(18px→0)`, `scale(0.98→1)` *(no hero heading or chips)* | Chrome `280ms`; PromptBar `420ms` | `cubic-bezier(0.16, 1, 0.3, 1)` | Consistent calm entrance |
| **2. PromptBar Liquid Squeeze** | Inner controls `opacity: 1→0` (`0–100ms`); shell `scaleX(1→0.20)`, `scaleY(1→0.54)`, `translateY(0→-24vh)`, `border-radius: 24px→999px`, purple border flash, `opacity: 0` | `Low`: `220ms`; `High`: `320ms`; `Extra Max`: `380ms` | `power4.inOut` (or equivalent cubic-bezier) | Subtle elasticity scales cleanly with effort |
| **3. Thinking Orb Entrance** | Container `opacity: 0→1`, `scale(0.68→1)`; radial purple halo `opacity: 0→1`; caption `opacity: 0→1`, `translateY(6px→0)` | `300ms` (`50ms` overlap with squeeze end) | `back.out(1.35)` / `power2.out` | Halo intensity & dwell floor (`300ms` / `650ms` / `1100ms`) |
| **4. Thinking Orb Exit** | Container `scale(1→0.84)`, `opacity: 1→0`; halo `opacity: 1→0` | `220ms` | `power2.in` | Same clean handoff |
| **5. MagicBento Results Entrance** | Cards stagger `opacity: 0→1`, `translateY(16px→0)`, `scale(0.97→1)`; purple chart bars `scaleX(0→value)` | Cards `380ms`, stagger `Low: 25ms`, `High: 50ms`, `Extra Max: 75ms`; bars `480ms` | `power3.out` (`cubic-bezier(0.16, 1, 0.3, 1)`) | Stagger tempo scales with effort |
| **6. MagicBento Border Sweep** | Preserved `MagicBento-JS-CSS` perimeter glow along card `1px` border in theme-calibrated Purple (`139, 92, 246` Dark / `124, 58, 237` Light) | Continuous `60fps` pointer tracking (GSAP) | `power2.out` | Glow intensity / radius tuned per effort (using verified props only) |
| **7. Cursor-Following Spotlight** | Preserved `MagicBento-JS-CSS` radial purple spotlight following pointer across grid, fading to `0` on leave | Continuous `60fps` | `power2.out` | Disabled on coarse touch pointers & reduced motion |
| **8. Sidebar, Theme & Comparison Transitions** | Sidebar drawer `translateX(-100%→0)`; backdrop `opacity: 0→1`; Comparison bars `scaleX(0→ratio)`; Dark/Light tokens cross-transition (`160ms` on surfaces/borders) | Drawer `260ms`; bars `420ms`; hover `150ms` | `cubic-bezier(0.22, 1, 0.36, 1)` | Consistent across effort levels |
| **9. Reduced Motion Override** | Disables liquid squeeze spatial morph, spotlight, particles, and dwell floor (`0ms`); keeps `≤ 120ms` opacity crossfades | `≤ 120ms` | `linear` | Enforced via `@media (prefers-reduced-motion: reduce)` + `useReducedMotion` |

---

## 7. Backend Integration

### 7.1 Existing API Endpoints (Strictly Unchanged)

No files under `backend/` or `config/models_registry.json` will be modified.

- **`GET /api/health`**: Polled on mount and on click of the status beacon in `MinimalChrome`. Reads `{ status, device, default_model_id, model_available, model_loaded, loaded_models, model_error }` without triggering lazy model loading.
- **`POST /api/predict`**: Dispatched immediately on PromptBar submit with `{ text, model_id }`, cancelled safely via `AbortController` if the user cancels or resets.

### 7.2 Request & Response Handling

```json
// Request (POST /api/predict) — Visual Effort is NEVER included
{
  "text": "<user English movie review>",
  "model_id": "distilbert"
}
```

- **Response (`PredictResponse`) Mapping:**
  - `label` (`"positive" | "negative"`) + `confidence` → `VerdictCard` (Green Positive / Red Negative badge + tabular %)
  - `probabilities.positive` & `probabilities.negative` → `ProbabilityChartCard` (Purple chart bars)
  - `inference_time_ms`, `model_load_time_ms`, `device` → `LatencyCard` (exact unmodified backend numbers)
  - `token_count`, `max_length`, `truncated` → `TokenBudgetCard` (Purple fill gauge + amber truncation notice when `truncated === true`)
  - `model_id`, `model_display_name` → `ModelProvenanceCard`
  - Full `PredictResponse` + `text` + `id` + `timestamp` → persisted locally in `useSessionHistory` to power the Sidebar history & real local `ComparisonView`.

### 7.3 Model Selection Mapping

- Default and sole active model is `health?.default_model_id ?? 'distilbert'`.
- All 7 models from `TEAM_MODEL_REGISTRY` appear in `ModelSelector`; only `"distilbert"` (when `health?.model_available !== false`) is selectable. The remaining 6 are disabled (`Pending local export`) to prevent HTTP 400 errors.

### 7.4 Loading, Error States & Actual Metrics Honesty

- **Offline / Unreachable (`fetch` failure):** Status dot turns red; non-blocking inline banner offers `"Retry"` while preserving PromptBar text.
- **Degraded / Missing Checkpoint (`503`):** Shows `health.model_error` / response `detail` clearly without stack traces.
- **Validation Error (client-side or `422`):** Empty/whitespace, HTML-only, or `> 10,000` characters displays exact message inline above PromptBar; review text is never wiped.
- **Actual Inference Metrics Integrity:** `inference_time_ms` and `model_load_time_ms` are **always rendered verbatim from FastAPI**. Visual Effort dwell floors (`300ms` / `650ms` / `1100ms`) never modify or obscure real latency metrics.
- **Visual Effort Confirmation:** `visualEffort: 'low' | 'high' | 'extra-max'` lives strictly in frontend React state, never enters `PredictRequest`, and never touches backend behavior.
- **Sidebar Comparison Confirmation:** Operates 100% on locally stored `PredictResponse` session records — zero new backend endpoints (`POST /api/compare` is NOT needed and NOT fabricated).

---

## 8. Implementation Roadmap

*(Phase 2 execution is strictly blocked until the user explicitly approves this revised `design.md` and resolves the blockers in Section 9.)*

### Phase 2.0 — Mandatory Git Backup & Compatibility Verification Gate
1. **Preserve Existing Dirty & Untracked Changes:** Before editing a single file, create a verified local backup preserving all 6 modified tracked files and all untracked files (`DISTILBERT_LOCAL_TRAINING_HANDOFF.md`, `PRODUCT.md`, `frontend/src/components/*`, `frontend/src/data/*`, `frontend/src/hooks/useTheme.ts`) — e.g., copy to a timestamped backup archive or snapshot branch/stash-with-apply per user's preferred mechanism while keeping the current branch `feature/eyad-distilbert-integration` intact.
2. **Verify Exact Library Sources & React 18 Compatibility:** Inspect the exact `MagicBento-JS-CSS` source, `PromptBar-JS-CSS` source/peer deps, and the user-supplied `thinking-orbs` npm package API & `.d.ts` before writing adapter code.

### Phase 2.1 — CSS-Only Foundation, Dual Themes & State Hooks
1. Install only the verified packages (`gsap`, exact user-supplied `thinking-orbs`, and verified `PromptBar-JS-CSS` peer dependencies if required).
2. Configure `frontend/tsconfig.json` for `.jsx` interop (`allowJs` and/or `.d.ts` shims) so `tsc && vite build` stays strictly clean.
3. Update `frontend/index.html`, `frontend/src/hooks/useTheme.ts`, and `frontend/src/styles.css` with complete Dark & Light Grayscale + Purple + Green/Red verdict CSS tokens.
4. Extend `frontend/src/types/sentiment.ts` and `frontend/src/api/sentimentApi.ts`; create `useBackendHealth.ts`, `useSessionHistory.ts` (`localStorage`), and `useReducedMotion.ts`.

### Phase 2.2 — Ultra Minimal Chrome, Collapsible Sidebar & JS-CSS PromptBar
1. Build `MinimalChrome.tsx` (sidebar toggle, health dot, Dark/Light theme toggle).
2. Place preserved `PromptBar.jsx` + `PromptBar.css` and wrap via `PromptDock.tsx` with `ModelSelector.tsx` and `EffortSelector.tsx` (`Low` / `High` / `Extra Max`).
3. Verify the initial `idle` screen contains **no welcome heading and no sample chips**.

### Phase 2.3 — Liquid Squeeze Transition & Thinking Orbs Stage
1. Implement Liquid Squeeze timeline on `PromptDock` exit/restore.
2. Integrate `ThinkingStage.tsx` using the exact verified `thinking-orbs` import and prop API, wired in parallel with `POST /api/predict` + `AbortController` + Visual Effort dwell floor.

### Phase 2.4 — JS-CSS MagicBento Results, Sidebar Comparison & Model Specs Modal
1. Integrate preserved `MagicBento.jsx` + `MagicBento.css` (adapted cleanly to Dark & Light CSS variables + Purple glow).
2. Build the 6 real-data Bento cards (`VerdictCard` with Green/Red verdict accents, `ProbabilityChartCard` with Purple chart bars, `LatencyCard`, `TokenBudgetCard`, `ModelProvenanceCard`, `ExcerptActionsCard`) and `ResultsBentoView.tsx`.
3. Build `SessionSidebar.tsx` and `ComparisonView.tsx` (real side-by-side comparison + Purple charts using locally stored session runs).
4. Wrap restyled `ModelSpecsView.tsx` in `ModelSpecsModal.tsx`.

### Phase 2.5 — Cleanup, Responsive & Theme QA, Production Verification
1. Remove superseded legacy files (`TopBar.tsx`, `ReviewComposer.tsx`, `VerdictInspector.tsx`, `SessionHistory.tsx`) only after verifying backup integrity and full feature parity.
2. Test Dark & Light themes across `1440px`, `768px`, and `375px`, keyboard navigation, focus rings, and `prefers-reduced-motion: reduce`.
3. Run `npm run build` (`tsc && vite build`), backend regression `pytest backend/tests/test_predict_api.py`, and live local end-to-end tests against FastAPI (`localhost:8000`).

### Expected File Changes Summary (Phase 2 Only)

- **Created:**
  - `frontend/src/hooks/{useBackendHealth,useSessionHistory,useReducedMotion}.ts`
  - `frontend/src/components/MinimalChrome.tsx`
  - `frontend/src/components/sidebar/{SessionSidebar,ComparisonView}.tsx`
  - `frontend/src/components/vendor/{MagicBento.jsx,MagicBento.css,PromptBar.jsx,PromptBar.css}` *(exact JS-CSS variants + optional `.d.ts` declarations)*
  - `frontend/src/components/prompt/{PromptDock,ModelSelector,EffortSelector}.tsx`
  - `frontend/src/components/thinking/ThinkingStage.tsx`
  - `frontend/src/components/results/{ResultsBentoView.tsx}`
  - `frontend/src/components/results/bento-cards/{VerdictCard,ProbabilityChartCard,LatencyCard,TokenBudgetCard,ModelProvenanceCard,ExcerptActionsCard}.tsx`
  - `frontend/src/components/ModelSpecsModal.tsx`
- **Modified:**
  - `frontend/package.json`, `frontend/package-lock.json`, `frontend/tsconfig.json`
  - `frontend/index.html`, `frontend/src/App.tsx`, `frontend/src/styles.css`
  - `frontend/src/types/sentiment.ts`, `frontend/src/api/sentimentApi.ts`
  - `frontend/src/hooks/useTheme.ts`, `frontend/src/components/ModelSpecsView.tsx`
- **Strictly Untouched:**
  - `backend/**`, `config/models_registry.json`, `models/**`, `results/**`, `data/**`, `notebooks/**`, `PRODUCT.md`, `DISTILBERT_LOCAL_TRAINING_HANDOFF.md`.

### Testing Requirements
- `npm run build` (`tsc && vite build`) passes with zero TypeScript or bundler errors (including `.jsx` JS-CSS imports).
- `pytest backend/tests/test_predict_api.py` passes unchanged.
- Live offline verification against `localhost:8000`:
  1. Initial `idle` screen renders ultra-minimally (no welcome heading, no sample chips) in both Dark and Light themes; `/api/health` reports `model_loaded: false`.
  2. Positive, Negative, and >128-token truncated reviews complete Liquid Squeeze → Thinking Orb → MagicBento results with Green Positive / Red Negative verdict accents and Purple charts/lighting.
  3. Warm second run displays `Cached` (`model_load_time_ms === 0`) and authentic unmodified `inference_time_ms`.
  4. Switching Visual Effort (`Low` / `High` / `Extra Max`) changes visual pacing/effects only; network payload remains strictly `{ text, model_id: "distilbert" }`.
  5. Saving 2+ runs and opening Sidebar → Comparison renders accurate side-by-side verdicts and Purple charts purely from local session storage with zero extra backend calls.
  6. Offline backend / validation errors recover gracefully without losing typed review text.
  7. `prefers-reduced-motion: reduce` disables spatial morphs, spotlight, and dwell floors cleanly.

---

## 9. Risks & Unresolved Compatibility Blockers for Implementation Approval

### Implementation Blockers (Must Be Confirmed / Resolved Before Phase 2 Coding Begins)

1. **Blocker #1 — TypeScript Strict Mode + JS-CSS (`.jsx`) Interop (`tsconfig.json`):**
   - `frontend/tsconfig.json` currently has `"strict": true` and does **not** set `"allowJs": true`, while `npm run build` runs `tsc && vite build`.
   - **Required Resolution:** Confirm approval to add `"allowJs": true` (and typed `.d.ts` declaration shims next to `MagicBento.jsx` and `PromptBar.jsx`) so the preserved JS-CSS variants compile cleanly under `tsc` without converting them to TypeScript.
2. **Blocker #2 — Verbatim `MagicBento-JS-CSS` Source & Custom Content Slot Check:**
   - The exact `MagicBento-JS-CSS` source (`MagicBento.jsx` + `MagicBento.css`) has not been inspected in this repository yet (no shadcn/install commands allowed in Phase 1).
   - **Required Resolution:** Confirm how `MagicBento-JS-CSS` should be obtained in Phase 2 (manual verbatim JS-CSS copy from React Bits to avoid scaffolding Tailwind via `shadcn init`, OR `shadcn` CLI with a minimal non-Tailwind `components.json`) and approve a minimal slot/children adaptation if the upstream JS-CSS component only renders static title/description strings.
3. **Blocker #3 — `PromptBar-JS-CSS` Source, Peer Dependencies & React 18.3.1 Compatibility:**
   - Upstream React Bits `PromptBar` lists peer dependencies (`motion`, `@hugeicons/react`, `@hugeicons/core-free-icons`) whose latest versions must be checked against `react@^18.3.1` / `react-dom@^18.3.1`, and `PromptBar-JS-CSS`'s exact prop contract (value, submit, custom model/effort slots, disabling unused file/voice controls) has not yet been inspected locally.
   - **Required Resolution:** Confirm the exact `PromptBar-JS-CSS` acquisition method and confirm whether its upstream peer dependencies (`motion`, `@hugeicons/*`) are approved to install in Phase 2 (or if a peer-dep conflict with React 18 arises, stop and report before deviating).
4. **Blocker #4 — Exact Supplied `thinking-orbs` Package Name, Import & Prop Contract:**
   - The user referenced *"the exact thinking-orbs npm package/import/API they supplied"*, which was not pasted verbatim inside this chat thread (public npm has both `thinking-orbs` with `import { ThinkingOrb } from 'thinking-orbs'` and `@yogesharc/thinking-orbs` with `import { Orb } from '@yogesharc/thinking-orbs'`).
   - **Required Resolution:** Before running `npm install` in Phase 2, confirm the **exact** npm package name, import statement, and supported props/state values so zero APIs are guessed or invented, and verify React 18.3.1 + TypeScript `.d.ts` compatibility on install.
5. **Blocker #5 — Preferred Backup Mechanism for Existing Dirty / Untracked Git Changes:**
   - `feature/eyad-distilbert-integration` currently contains 6 modified files and 10+ untracked files.
   - **Required Resolution:** Confirm preferred Phase 2.0 backup method before any edits begin — e.g., (a) a local zip/folder snapshot outside git + untracked-inclusive `git stash` record, or (b) committing the current working tree to a separate local backup branch (e.g., `backup/pre-redesign-sentiment-studio`) while keeping `feature/eyad-distilbert-integration` intact.

### Non-Blocking Technical Risks & Mitigations

- **GSAP + React 18 `<StrictMode>` Double-Effect Execution:** Wrap all GSAP timelines and spotlight listeners in `gsap.context()` with deterministic cleanup on unmount to prevent duplicate event listeners or stuck animations.
- **Light Mode Visibility of Purple Spotlight & Border Sweep:** Dark-tuned radial glow alphas look faint on `#FFFFFF` cards; maintain separate `[data-theme='light']` CSS custom properties for glow opacity and border contrast.
- **LocalStorage Quota / Corrupted Storage Guard:** Wrap `useSessionHistory` `localStorage` reads/writes in `try/catch` with schema validation and a cap (e.g., 20 recent runs) so private browsing or stale entries never crash the app.
- **Offline Execution Guarantee:** Verify zero runtime external URLs in network DevTools after `npm run build`.

---

## 10. Acceptance Criteria

Phase 2 implementation will be considered complete only when **every** condition below is verified:

1. **Backup & Git Safety:** A verified local backup of all pre-existing dirty and untracked files on `feature/eyad-distilbert-integration` is created before any Phase 2 code modification; `PRODUCT.md`, `DISTILBERT_LOCAL_TRAINING_HANDOFF.md`, `backend/**`, and `config/models_registry.json` remain completely untouched.
2. **Strict CSS-Only & Library Preservation:** Zero Tailwind CSS dependencies or config exist; the original **JS-CSS** variants of `MagicBento` and `PromptBar` and the exact user-supplied `thinking-orbs` npm package/import/API are integrated using only verified props (no invented APIs).
3. **Dual Theme & Exact Color Partition:** Both **Dark** and **Light** themes render with WCAG AA contrast across pure neutral grayscale surfaces; **Green** is used exclusively for Positive verdicts, **Red** for Negative verdicts, and **Purple** for animations, charts, lighting, and interactive states — all rendered in offline Geist & Geist Mono fonts.
4. **True Ultra Minimal Initial State:** On initial load (`idle`), the main canvas shows **no welcome heading, no subtitle, and no sample review chips** — only discreet minimal chrome and the bottom-anchored `PromptBar`.
5. **Visual Effort (`Low` / `High` / `Extra Max`):** Selector offers exactly `Low`, `High`, and `Extra Max`, modulates frontend animations/effects only, and never alters the `POST /api/predict` payload or reported `inference_time_ms` / `model_load_time_ms`.
6. **End-to-End Inference Flow:** Model selector enables `DistilBERT` and marks the 6 pending registry models disabled; valid submission executes Liquid Squeeze → centered Thinking Orb → MagicBento 6-card results displaying authentic backend metrics (`label`, `confidence`, `probabilities`, `inference_time_ms`, `model_load_time_ms`, `device`, `token_count / max_length`, `truncated`).
7. **Real Local Sidebar Comparison:** Collapsible Sidebar stores session runs locally and provides a working side-by-side Comparison view with Purple comparison charts and Green/Red verdict badges over 2+ selected runs — with **zero new backend endpoints**.
8. **Resilience, Accessibility & Build Verification:** Empty/overlong input, missing checkpoint (`503`), and offline backend errors recover cleanly without losing user input; keyboard navigation, `:focus-visible` states, and `prefers-reduced-motion: reduce` work cleanly; `npm run build` (`tsc && vite build`) and `pytest backend/tests/test_predict_api.py` both pass with zero errors.
